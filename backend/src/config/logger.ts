import pino from 'pino';

const isTest = process.env.NODE_ENV === 'test';
const isDev = process.env.NODE_ENV === 'development';

export const logger = pino({
  level: isTest ? 'silent' : process.env.LOG_LEVEL || 'info',
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'req.body.pin',
      'req.body.currentPin',
      'req.body.newPin',
      'req.body.password',
      'req.body.cardNumber',
      'password',
      'pin',
      'pinHash',
      'passwordHash',
      'token',
      'tokenHash',
    ],
    censor: '[REDACTED]',
  },
  ...(isDev
    ? {
        formatters: {
          level(label) {
            return { level: label };
          },
        },
      }
    : {}),
});
