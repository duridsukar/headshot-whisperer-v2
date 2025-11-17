import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import { GoogleGenAI } from '@google/genai';
import type { GenerateContentResponse } from '@google/genai';
import { addToWaitlist, getAllEmails, getWaitlistStats } from './waitlist';
import { createRateLimiter } from './rateLimit';
import { authenticateAdmin } from './auth';
import {
  GenerateImageRequestSchema,
  validateRequest,
  type ErrorResponse,
  type GenerateImageResponse,
} from './validation';

// Load environment variables
dotenv.config({ path: '.env.local' });

// Validate required environment variables
const validateEnv = () => {
  if (!process.env.GEMINI_API_KEY) {
    console.error('FATAL: GEMINI_API_KEY is not set in environment variables');
    process.exit(1);
  }
  if (!process.env.ADMIN_API_KEY) {
    console.error('WARNING: ADMIN_API_KEY is not set - admin endpoints will be inaccessible');
  }
};

validateEnv();

const app = express();
const PORT = process.env.API_PORT || 3001;

// Rate limiters
const ipRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 10,
});

const sessionRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 3,
});

// Middleware
app.use(express.json({ limit: '5mb' })); // Reduced from 12mb for security

// CORS Configuration - Environment-aware allowed origins
const allowedOrigins = process.env.NODE_ENV === 'production'
  ? (process.env.ALLOWED_ORIGINS?.split(',') || ['https://your-domain.com']) // Replace with actual production domain
  : ['http://localhost:3000', 'http://localhost:5173'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Id', 'X-API-Key']
}));

// Security headers with Helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // Adjust as needed for your frontend
      styleSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: process.env.NODE_ENV === 'production'
        ? ["'self'"]
        : ["'self'", "http://localhost:3000", "http://localhost:3001"] // Allow API calls in development
    }
  },
  crossOriginEmbedderPolicy: false // Needed for some image handling
}));

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(
      `${new Date().toISOString()} ${req.method} ${req.path} ${res.statusCode} ${duration}ms`
    );
  });
  next();
});

// Helper functions
const getClientIP = (req: Request): string => {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
};

const getSessionID = (req: Request): string => {
  const sessionId = req.headers['x-session-id'];
  return typeof sessionId === 'string' ? sessionId : getClientIP(req);
};

// Rate limiting middleware
const rateLimitMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const ip = getClientIP(req);
  const sessionId = getSessionID(req);

  // Skip rate limiting in development
  if (process.env.NODE_ENV !== 'production') {
    console.log('[Dev Mode] Rate limiting disabled for testing');
    return next();
  }

  // Check IP rate limit (more lenient)
  const ipLimit = ipRateLimiter.check(ip);
  res.setHeader('X-RateLimit-Limit', '10');
  res.setHeader('X-RateLimit-Remaining', ipLimit.remaining.toString());
  res.setHeader('X-RateLimit-Reset', new Date(ipLimit.resetAt).toISOString());

  if (!ipLimit.allowed) {
    const error: ErrorResponse = {
      error: {
        message: `Rate limit exceeded. Please try again in ${ipLimit.retryAfter} seconds.`,
        code: 'RATE_LIMIT_EXCEEDED',
        details: {
          retryAfter: ipLimit.retryAfter,
          resetAt: new Date(ipLimit.resetAt).toISOString(),
        },
      },
    };
    return res.status(429).json(error);
  }

  // Check session rate limit (stricter)
  const sessionLimit = sessionRateLimiter.check(sessionId);
  res.setHeader('X-Session-RateLimit-Limit', '3');
  res.setHeader('X-Session-RateLimit-Remaining', sessionLimit.remaining.toString());

  if (!sessionLimit.allowed) {
    const error: ErrorResponse = {
      error: {
        message: `Session rate limit exceeded. You can make 3 requests per hour. Try again in ${sessionLimit.retryAfter} seconds.`,
        code: 'SESSION_RATE_LIMIT_EXCEEDED',
        details: {
          retryAfter: sessionLimit.retryAfter,
          resetAt: new Date(sessionLimit.resetAt).toISOString(),
        },
      },
    };
    return res.status(429).json(error);
  }

  next();
};

// Routes

/**
 * POST /api/generate
 * Generate headshot image with Gemini API (rate limited)
 */
app.post(
  '/api/generate',
  rateLimitMiddleware,
  async (req: Request, res: Response) => {
    try {
      // Validate input
      const validatedData = validateRequest(GenerateImageRequestSchema, req.body);

      // Initialize Gemini
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

      const imagePart = {
        inlineData: {
          data: validatedData.base64Image,
          mimeType: validatedData.mimeType,
        },
      };

      const textPart = { text: validatedData.prompt };

      // Call Gemini API
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{
          role: 'user',
          parts: [imagePart, textPart],
        }],
        config: {
          responseModalities: ['IMAGE'],
        },
      });

      // Extract image from response
      if (response.candidates && response.candidates.length > 0) {
        const candidate = response.candidates[0];
        if (candidate.content && candidate.content.parts) {
          for (const part of candidate.content.parts) {
            if (part.inlineData?.data) {
              const successResponse: GenerateImageResponse = {
                success: true,
                data: {
                  base64Image: part.inlineData.data,
                },
              };
              return res.json(successResponse);
            }
          }
        }
      }

      // Check for safety blocks
      if (response.promptFeedback?.blockReason) {
        const error: ErrorResponse = {
          error: {
            message: 'Image generation blocked due to content policy',
            code: 'CONTENT_BLOCKED',
            details: {
              blockReason: response.promptFeedback.blockReason,
            },
          },
        };
        return res.status(400).json(error);
      }

      // No image found
      const error: ErrorResponse = {
        error: {
          message: 'No image data returned from AI service',
          code: 'NO_IMAGE_DATA',
        },
      };
      return res.status(500).json(error);
    } catch (error: any) {
      console.error('Error in /api/generate:', error);

      // Handle validation errors
      if (error.message?.includes('Validation failed')) {
        const validationError: ErrorResponse = {
          error: {
            message: error.message,
            code: 'VALIDATION_ERROR',
          },
        };
        return res.status(400).json(validationError);
      }

      // Handle Gemini API errors
      if (error?.error?.status === 'RESOURCE_EXHAUSTED' || error?.error?.code === 429) {
        const rateLimitError: ErrorResponse = {
          error: {
            message: 'AI service rate limit exceeded. Please try again later.',
            code: 'AI_RATE_LIMIT',
          },
        };
        return res.status(429).json(rateLimitError);
      }

      // Generic error (don't leak details)
      const genericError: ErrorResponse = {
        error: {
          message: 'An error occurred while processing your request',
          code: 'INTERNAL_ERROR',
        },
      };
      return res.status(500).json(genericError);
    }
  }
);

/**
 * POST /api/waitlist
 * Add email to waitlist
 */
app.post('/api/waitlist', (req: Request, res: Response) => {
  try {
    const { email, name, source, wantsUpdates } = req.body;

    // Validate required fields
    if (!email) {
      return res.status(400).json({
        error: 'Email is required',
      });
    }

    if (!source || !['post-generation', 'pricing-page', 'waitlist-button'].includes(source)) {
      return res.status(400).json({
        error: 'Valid source is required',
      });
    }

    // Add to waitlist
    const result = addToWaitlist(
      email,
      name,
      source,
      wantsUpdates !== false
    );

    if (!result.success) {
      return res.status(400).json({
        error: result.error || result.message,
      });
    }

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error('[API Error] POST /api/waitlist:', errorMessage);

    res.status(500).json({
      error: 'Failed to process request',
    });
  }
});

/**
 * GET /api/waitlist/stats
 * Get waitlist statistics (admin only - requires API key)
 */
app.get('/api/waitlist/stats', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const stats = getWaitlistStats();
    res.json(stats);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error('[API Error] GET /api/waitlist/stats:', errorMessage);

    res.status(500).json({
      error: 'Failed to fetch statistics',
    });
  }
});

/**
 * GET /api/waitlist/emails
 * Get all emails (admin only - requires API key)
 */
app.get('/api/waitlist/emails', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const emails = getAllEmails();
    res.json({
      total: emails.length,
      emails: emails.map(e => ({
        email: e.email,
        name: e.name || 'N/A',
        source: e.source,
        wantsUpdates: e.wantsUpdates,
        timestamp: e.timestamp,
      })),
    });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error('[API Error] GET /api/waitlist/emails:', errorMessage);

    res.status(500).json({
      error: 'Failed to fetch emails',
    });
  }
});

/**
 * Health check
 */
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Error handling
app.use((err: any, req: Request, res: Response, next: Function) => {
  console.error('[Server Error]', err);
  res.status(500).json({
    error: 'Internal server error',
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`[Server] API running on port ${PORT}`);
  console.log(`[Server] POST /api/generate - Generate headshot (rate limited)`);
  console.log(`[Server] POST /api/waitlist - Add email to waitlist`);
  console.log(`[Server] GET /api/waitlist/stats - Get statistics`);
  console.log(`[Server] GET /api/waitlist/emails - Get all emails`);
  console.log(`[Server] GET /api/health - Health check`);
});

// Graceful shutdown
const shutdown = () => {
  console.log('\n[Server] Shutting down gracefully...');
  ipRateLimiter.destroy();
  sessionRateLimiter.destroy();
  server.close(() => {
    console.log('[Server] Closed successfully');
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('[Server] Forced shutdown');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export default app;
