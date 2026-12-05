import rateLimit from 'express-rate-limit';

const isTest = process.env.NODE_ENV === 'test';

export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 5000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP. Please try again shortly.',
    },
  },
});

export function createAuthRateLimiter(maxAttempts = 10, windowMs = 15 * 60 * 1000) {
  return rateLimit({
    windowMs,
    max: maxAttempts,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please wait before trying again.',
      },
    },
  });
}

export const authRateLimiter = createAuthRateLimiter(isTest ? 500 : 15, 15 * 60 * 1000);
export const pinOperationRateLimiter = createAuthRateLimiter(isTest ? 500 : 10, 15 * 60 * 1000);
