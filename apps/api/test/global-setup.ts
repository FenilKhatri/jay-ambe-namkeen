import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUri: string;
  }
}

function localMongod(): string | undefined {
  if (process.env.MONGOMS_SYSTEM_BINARY) return process.env.MONGOMS_SYSTEM_BINARY;
  const base = 'C:\\Program Files\\MongoDB\\Server';
  if (process.platform !== 'win32' || !existsSync(base)) return undefined;
  const v = readdirSync(base).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0];
  const bin = v ? path.join(base, v, 'bin', 'mongod.exe') : undefined;
  return bin && existsSync(bin) ? bin : undefined;
}

let replSet: MongoMemoryReplSet | undefined;

export async function setup(project: TestProject): Promise<void> {
  const systemBinary = localMongod();
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
    ...(systemBinary ? { binary: { systemBinary } } : {}),
  });
  project.provide('mongoUri', replSet.getUri());
}

export async function teardown(): Promise<void> {
  await replSet?.stop();
}
