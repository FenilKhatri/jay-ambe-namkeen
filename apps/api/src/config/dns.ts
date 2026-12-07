import dns from 'node:dns';
import { isIP } from 'node:net';
import { logger } from '../lib/logger';
import { env } from './env';

/**
 * Configures Node's DNS resolution before any outbound connection is made.
 *
 * - `DNS_SERVERS` (comma separated IPs, e.g. "1.1.1.1,8.8.8.8") overrides the OS resolvers
 *   used by `dns.resolve*`. This is what fixes `querySrv ECONNREFUSED` errors when connecting
 *   to MongoDB Atlas with a `mongodb+srv://` URI on networks whose resolver blocks SRV lookups.
 * - `DNS_RESULT_ORDER` controls whether IPv4 or IPv6 addresses are tried first.
 */
export function configureDns(): void {
  dns.setDefaultResultOrder(env.DNS_RESULT_ORDER);
  if (!env.DNS_SERVERS) return;
  const servers = env.DNS_SERVERS.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const invalid = servers.filter((s) => isIP(s.replace(/^\[|\](:\d+)?$/g, '').replace(/:\d+$/, '')) === 0);
  if (invalid.length) throw new Error(`DNS_SERVERS contains invalid IP addresses: ${invalid.join(', ')}`);
  dns.setServers(servers);
  logger.info({ servers }, 'Using custom DNS resolvers');
}
