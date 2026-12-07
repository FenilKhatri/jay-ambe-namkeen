/**
 * Controlled admin provisioning. There is no public admin sign-up route.
 *
 *   npm run admin:create -- --email owner@example.com --name "Owner Name"
 *
 * The password is read interactively (never from argv, so it does not land in shell history).
 * Set ADMIN_PASSWORD only for non-interactive provisioning in CI/containers.
 * The first account defaults to the Super Admin role; later accounts need --role <key>.
 * MFA is enrolled on first sign-in (required in production).
 */
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { parseArgs } from 'node:util';
import { emailSchema, passwordSchema, SYSTEM_ROLE_KEYS, type SystemRoleKey } from '@jan/shared';
import { configureDns } from '../src/config/dns';
import { connectDatabase, disconnectDatabase } from '../src/lib/db';
import { Role, User } from '../src/models/user';
import { hashPassword } from '../src/modules/auth/auth.service';
import { recordAudit } from '../src/modules/audit/audit.service';
import { ensureSystemRoles } from '../src/modules/admin/roles.service';

/** Reads a password without echoing it to the terminal. */
async function readPassword(): Promise<string> {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  if (!stdin.isTTY) {
    const rl = createInterface({ input: stdin });
    const line = await rl.question('');
    rl.close();
    return line;
  }
  stdout.write('Password (min 10 chars, letters + numbers): ');
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = '';
    const onData = (chunk: Buffer) => {
      for (const ch of chunk.toString('utf8')) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') {
          stdin.setRawMode(false);
          return reject(new Error('Cancelled'));
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { email: { type: 'string' }, name: { type: 'string' }, role: { type: 'string' } } });
  const ask = async (q: string): Promise<string> => {
    const rl = createInterface({ input: stdin, output: stdout });
    const answer = await rl.question(q);
    rl.close();
    return answer.trim();
  };
  const email = emailSchema.parse(values.email ?? (await ask('Admin email: ')));
  const name = (values.name ?? (await ask('Admin name: '))).trim();
  if (name.length < 2) throw new Error('--name is required');

  configureDns();
  await connectDatabase();
  await ensureSystemRoles();

  const existingAdmins = await User.countDocuments({ kind: 'admin' });
  const roleKey = (values.role ?? (existingAdmins === 0 ? 'super_admin' : '')) as SystemRoleKey;
  if (!SYSTEM_ROLE_KEYS.includes(roleKey)) throw new Error(`--role must be one of: ${SYSTEM_ROLE_KEYS.join(', ')}`);
  if (await User.exists({ email })) throw new Error('An account with this email already exists');

  const password = passwordSchema.parse(await readPassword());
  const role = await Role.findOne({ key: roleKey }).lean();
  if (!role) throw new Error('Role not found');

  const admin = await User.create({ kind: 'admin', name, email, emailVerified: true, passwordHash: await hashPassword(password), roleId: role._id });
  await recordAudit(null, { action: 'admin.provisioned_cli', targetType: 'user', targetId: admin._id.toString(), summary: `Provisioned ${email} as ${role.name} via CLI` });
  console.warn(`Created ${role.name} ${email}. Sign in at /admin/login — you will be asked to set up MFA.`);
  await disconnectDatabase();
}

main().catch(async (err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
