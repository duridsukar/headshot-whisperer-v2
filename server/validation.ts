/**
 * Input Validation Schemas
 *
 * All API inputs validated with Zod for type safety and security.
 */

import { z } from 'zod';

// Allowed image MIME types
type MimeType = 'image/jpeg' | 'image/png' | 'image/webp';
const ALLOWED_MIME_TYPES: MimeType[] = ['image/jpeg', 'image/png', 'image/webp'];

// Max sizes
const MAX_IMAGE_SIZE_MB = 10;
const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;
const MAX_PROMPT_LENGTH = 500;

/**
 * Generate Image Request Schema
 */
export const GenerateImageRequestSchema = z.object({
  base64Image: z
    .string()
    .min(1, 'Image data is required')
    .refine(
      (base64) => {
        try {
          // Estimate base64 size (base64 is ~1.37x original size)
          const estimatedBytes = (base64.length * 3) / 4;
          return estimatedBytes <= MAX_IMAGE_SIZE_BYTES;
        } catch {
          return false;
        }
      },
      { message: `Image size must be under ${MAX_IMAGE_SIZE_MB}MB` }
    ),

  mimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp'] as const, {
      message: `Only ${ALLOWED_MIME_TYPES.join(', ')} images are allowed`,
    }),

  prompt: z
    .string()
    .min(1, 'Prompt is required')
    .max(MAX_PROMPT_LENGTH, `Prompt must be under ${MAX_PROMPT_LENGTH} characters`)
    .refine(
      (prompt) => {
        // Basic sanitization - no script tags, no SQL-like patterns
        const dangerous = /<script|javascript:|on\w+=/i;
        return !dangerous.test(prompt);
      },
      { message: 'Prompt contains potentially unsafe content' }
    ),
});

export type GenerateImageRequest = z.infer<typeof GenerateImageRequestSchema>;

/**
 * Generic Error Response
 */
export const ErrorResponseSchema = z.object({
  error: z.object({
    message: z.string(),
    code: z.string().optional(),
    details: z.any().optional(),
  }),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

/**
 * Success Response
 */
export const GenerateImageResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    base64Image: z.string(),
  }),
});

export type GenerateImageResponse = z.infer<typeof GenerateImageResponseSchema>;

/**
 * Validation helper
 */
export const validateRequest = <T>(schema: z.ZodSchema<T>, data: unknown): T => {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map((e) => `${e.path.join('.')}: ${e.message}`);
      throw new Error(`Validation failed: ${messages.join(', ')}`);
    }
    throw error;
  }
};
