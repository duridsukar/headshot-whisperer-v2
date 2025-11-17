/**
 * Gemini Service - Secure API Proxy
 *
 * Calls backend API instead of Gemini directly to:
 * - Hide API keys from client
 * - Enforce rate limiting
 * - Validate inputs server-side
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Generate session ID once per browser session
const getOrCreateSessionId = (): string => {
  let sessionId = sessionStorage.getItem('headshot-session-id');
  if (!sessionId) {
    sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('headshot-session-id', sessionId);
  }
  return sessionId;
};

export const generateImageWithGemini = async (
  base64Image: string,
  mimeType: string,
  prompt: string
): Promise<string> => {
  // Client-side validation (server validates too, but fail fast)
  if (!base64Image || !mimeType || !prompt) {
    throw new Error('Missing required parameters');
  }

  if (prompt.length > 500) {
    throw new Error('Prompt is too long (max 500 characters)');
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(mimeType)) {
    throw new Error(`Invalid image type. Allowed: ${allowedTypes.join(', ')}`);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': getOrCreateSessionId(),
      },
      body: JSON.stringify({
        base64Image,
        mimeType,
        prompt,
      }),
    });

    // Parse response
    const data = await response.json();

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = data.error?.details?.retryAfter || 60;
      throw new Error(
        `Rate limit exceeded. Please try again in ${retryAfter} seconds.`
      );
    }

    // Handle validation errors
    if (response.status === 400) {
      throw new Error(data.error?.message || 'Invalid request');
    }

    // Handle server errors
    if (!response.ok) {
      throw new Error(data.error?.message || 'Failed to generate image');
    }

    // Extract image data
    if (!data.success || !data.data?.base64Image) {
      throw new Error('Invalid response from server');
    }

    return data.data.base64Image;
  } catch (error) {
    // Network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(
        'Cannot connect to server. Please check your connection and try again.'
      );
    }

    // Re-throw known errors
    if (error instanceof Error) {
      throw error;
    }

    // Unknown errors
    throw new Error('An unexpected error occurred during image generation.');
  }
};