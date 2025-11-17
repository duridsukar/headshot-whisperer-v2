/**
 * Convert technical error messages into user-friendly messages
 */
export const getUserFriendlyError = (error: unknown): string => {
  const message = error instanceof Error ? error.message : String(error);

  // File size errors
  if (message.includes('size')) {
    return 'Image file is too large. Please try a smaller image (max 10MB).';
  }

  // File type errors
  if (message.includes('type') || message.includes('format')) {
    return 'Image format not supported. Please use PNG, JPG, or WEBP.';
  }

  // Network/API errors
  if (message.includes('network') || message.includes('fetch')) {
    return 'Connection error. Please check your internet and try again.';
  }

  if (message.includes('API') || message.includes('key')) {
    return 'Generation service temporarily unavailable. Please try again in a moment.';
  }

  if (message.includes('timeout') || message.includes('Timeout')) {
    return 'Request took too long. Please try again.';
  }

  // Parse/processing errors
  if (message.includes('parse')) {
    return 'Failed to process image. Please try a different file.';
  }

  // Generic errors based on context
  if (message.includes('generation') || message.includes('generate')) {
    return 'Failed to generate image. Please try again.';
  }

  if (message.includes('edit')) {
    return 'Failed to apply edits. Please try again.';
  }

  // Fallback
  return 'Something went wrong. Please try again or refresh the page.';
};
