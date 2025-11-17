import type { Request, Response, NextFunction } from 'express';

/**
 * Authentication middleware for admin endpoints
 * Validates API key from request headers
 */
export const authenticateAdmin = (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'];

  // Check if API key is provided
  if (!apiKey) {
    return res.status(401).json({
      error: 'Unauthorized - API key required',
      code: 'MISSING_API_KEY'
    });
  }

  // Validate API key against environment variable
  if (apiKey !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({
      error: 'Unauthorized - Invalid API key',
      code: 'INVALID_API_KEY'
    });
  }

  // API key is valid, proceed
  next();
};
