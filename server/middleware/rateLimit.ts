import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

/**
 * Rate limiter for API endpoints
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Stricter rate limiter for workflow execution
 */
export const workflowLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 workflow executions per hour
  message: 'Too many workflow executions, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for AI agent calls
 */
export const agentLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // Limit each IP to 20 agent calls per minute
  message: 'Too many agent calls, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Custom rate limiter that considers user authentication
 */
export const createAuthAwareLimiter = (
  windowMs: number,
  authenticatedMax: number,
  unauthenticatedMax: number
) => {
  const authenticatedLimiter = rateLimit({
    windowMs,
    max: authenticatedMax,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const unauthenticatedLimiter = rateLimit({
    windowMs,
    max: unauthenticatedMax,
    standardHeaders: true,
    legacyHeaders: false,
  });

  return (req: Request, res: Response, next: () => void) => {
    // Check if user is authenticated (you can customize this)
    const isAuthenticated = req.headers.authorization?.startsWith('Bearer ');

    if (isAuthenticated) {
      authenticatedLimiter(req, res, next);
    } else {
      unauthenticatedLimiter(req, res, next);
    }
  };
};
