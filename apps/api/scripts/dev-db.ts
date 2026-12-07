/**
 * Starts a persistent single-node MongoDB replica set for local development.
 * Transactions (used for checkout, cancellations and returns) require a replica set.
 *
 *   npm run db:dev            -> mongodb://127.0.0.1:27018/jay-ambe-namkeen?replicaSet=rs0
 *
 * Uses MONGOD_PATH, an installed MongoDB Server (Windows default location), or `mongod`
 * on PATH. Falls back to a downloaded binary via mongodb-memory-server if none is found.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

const PORT = Number(process.env.DEV_DB_PORT ?? 27018);
const ROOT = path.resolve(import.meta.dirname, '../../..');
const DB_PATH = path.join(ROOT, '.data', 'db');

function findMongod(): string | null {
  if (process.env.MONGOD_PATH && existsSync(process.env.MONGOD_PATH)) return process.env.MONGOD_PATH;
  const base = 'C:\\Program Files\\MongoDB\\Server';
  if (process.platform === 'win32' && existsSync(base)) {
    const versions = readdirSync(base).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const v of versions) {
      const candidate = path.join(base, v, 'bin', 'mongod.exe');
      if (existsSync(candidate)) return candidate;
    }
  }
  return process.platform === 'win32' ? null : 'mongod';
}

async function initiateReplicaSet(): Promise<void> {
  const client = new mongoose.mongo.MongoClient(`mongodb://127.0.0.1:${PORT}/?directConnection=true`, { serverSelectionTimeoutMS: 2000 });
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      await client.connect();
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  const admin = client.db('admin');
  try {
    await admin.command({ replSetGetStatus: 1 });
  } catch {
    await admin.command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${PORT}` }] } });
    console.warn('Initialised replica set rs0');
  }
  await client.close();
}

async function main(): Promise<void> {
  mkdirSync(DB_PATH, { recursive: true });
  const binary = findMongod();
  if (!binary) {
    console.warn('No local mongod found; starting a downloaded MongoDB via mongodb-memory-server…');
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    const rs = await MongoMemoryReplSet.create({
      replSet: { name: 'rs0', count: 1, storageEngine: 'wiredTiger' },
      instanceOpts: [{ port: PORT, dbPath: DB_PATH }],
    });
    console.warn(`MongoDB replica set ready: ${rs.getUri('jay-ambe-namkeen')}`);
    process.on('SIGINT', () => void rs.stop().then(() => process.exit(0)));
    return;
  }

  const child = spawn(binary, ['--replSet', 'rs0', '--port', String(PORT), '--dbpath', DB_PATH, '--bind_ip', '127.0.0.1', '--quiet'], { stdio: ['ignore', 'ignore', 'inherit'] });
  child.on('exit', (code) => process.exit(code ?? 0));
  process.on('SIGINT', () => child.kill('SIGINT'));
  process.on('SIGTERM', () => child.kill('SIGTERM'));
  await initiateReplicaSet();
  console.warn(`MongoDB replica set ready: mongodb://127.0.0.1:${PORT}/jay-ambe-namkeen?replicaSet=rs0  (data: ${DB_PATH})`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
