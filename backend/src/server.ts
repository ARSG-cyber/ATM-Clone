import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { startSessionCleanupJob } from './jobs/sessionCleanup.js';

async function bootstrap() {
  const env = getEnv();
  await prisma.$connect();

  const app = createApp();
  const cleanupTimer = startSessionCleanupJob();

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'ATM Simulator backend server started');
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down ATM Simulator backend');
    clearInterval(cleanupTimer);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  logger.error({ error }, 'Failed to start server');
  process.exit(1);
});
