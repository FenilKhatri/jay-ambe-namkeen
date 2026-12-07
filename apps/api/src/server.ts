import { createServer } from 'node:http';
import { env } from './config/env';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './lib/db';
import { logger } from './lib/logger';
import { createSocketServer } from './modules/realtime/socket';
import dns from 'node:dns';

// Use Google DNS so mongodb+srv:// (Atlas) SRV lookups work on networks whose resolver refuses them.
dns.setServers(['8.8.8.8', '8.8.4.4']);

async function main(): Promise<void> {
  await connectDatabase();
  const app = createApp();
  const server = createServer(app);
  const io = createSocketServer(server);

  server.listen(env.PORT, () => logger.info(`API listening on http://localhost:${env.PORT}`));

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down');
    await io.close();
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Failed to start API');
  process.exit(1);
});
