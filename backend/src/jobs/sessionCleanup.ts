import { logger } from '../config/logger.js';
import { sessionRepository } from '../repositories/sessionRepository.js';

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

export function startSessionCleanupJob() {
  const timer = setInterval(async () => {
    try {
      const result = await sessionRepository.deleteExpired();
      if (result.count > 0) {
        logger.info({ purgedSessions: result.count }, 'Cleaned up expired sessions');
      }
    } catch (error) {
      logger.error({ error }, 'Failed to clean up expired sessions');
    }
  }, CLEANUP_INTERVAL_MS);

  timer.unref();
  return timer;
}
