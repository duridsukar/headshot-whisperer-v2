# Security Implementation

## Overview

This document describes the security measures implemented for the Headshot Whisperer MVP to prevent API abuse and cost overruns.

## Implementation Summary

### 1. Backend API Proxy

**Location:** `/server/index.ts`

The Gemini API key is now **hidden from the frontend** and only accessible on the backend server.

**Before (INSECURE):**
- API key exposed in client-side code via Vite environment variables
- Anyone could extract the key from browser DevTools
- Direct calls from browser to Gemini API

**After (SECURE):**
- API key stored only in `.env.local` on server
- Frontend calls `/api/generate` endpoint on our server
- Server proxies requests to Gemini API
- API key never exposed to client

### 2. Rate Limiting

**Location:** `/server/rateLimit.ts`

Two-tier rate limiting system:

#### IP-based Rate Limit (Lenient)
- **Limit:** 10 requests per hour per IP address
- **Purpose:** Prevent mass abuse from single IP
- **Storage:** In-memory Map (no Redis needed for MVP)
- **Headers:** `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

#### Session-based Rate Limit (Strict)
- **Limit:** 3 requests per hour per session
- **Purpose:** Prevent individual users from excessive usage
- **Tracking:** Via `X-Session-Id` header (browser session storage)
- **Headers:** `X-Session-RateLimit-Limit`, `X-Session-RateLimit-Remaining`

#### Features:
- Automatic cleanup of expired entries (runs every 60 seconds)
- Graceful shutdown cleanup
- Returns 429 status when rate limited
- Clear error messages with retry information

### 3. Input Validation

**Location:** `/server/validation.ts`

All API inputs validated with Zod schemas before processing:

#### Image Validation:
- **Max size:** 10MB
- **Allowed types:** `image/jpeg`, `image/png`, `image/webp`
- **Validation:** MIME type checking + size estimation from base64

#### Prompt Validation:
- **Max length:** 500 characters
- **Sanitization:** Blocks script tags, JavaScript URLs, event handlers
- **Pattern:** `/(<script|javascript:|on\w+=)/i`

#### Error Handling:
- Returns 400 status for validation errors
- Clear error messages (no internal details leaked)
- Detailed server-side logging for debugging

### 4. Security Headers

**Location:** `/server/index.ts` (middleware)

All responses include security headers:

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
```

### 5. Error Handling

**Strategy:** Never leak internal details to client

**Generic client errors:**
```json
{
  "error": {
    "message": "An error occurred while processing your request",
    "code": "INTERNAL_ERROR"
  }
}
```

**Server-side logging:**
- Full error details logged to console
- Stack traces preserved for debugging
- Sensitive data never sent to client

### 6. Environment Variable Validation

**Location:** `/server/index.ts` (startup)

Server checks for required environment variables on startup:

```typescript
if (!process.env.GEMINI_API_KEY) {
  console.error('FATAL: GEMINI_API_KEY is not set');
  process.exit(1);
}
```

**Fail-fast approach:**
- Missing env vars = immediate shutdown
- No partial functionality with missing config
- Clear error messages for debugging

## Architecture

```
┌─────────────┐     HTTP      ┌─────────────┐    HTTPS     ┌─────────────┐
│   Browser   │ ────────────> │   Backend   │ ───────────> │   Gemini    │
│  (Vite App) │               │  (Express)  │              │     API     │
└─────────────┘               └─────────────┘              └─────────────┘
      │                              │
      │ X-Session-Id                 │ Rate Limiting
      │ Request Body                 │ Input Validation
      │                              │ API Key (hidden)
      │                              │
      └──────> No API Key <──────────┘
```

## Files Changed

### New Files:
- `/server/rateLimit.ts` - Rate limiting utility
- `/server/validation.ts` - Zod validation schemas
- `/server/test-rate-limit.ts` - Rate limit test script
- `/SECURITY.md` - This document

### Modified Files:
- `/server/index.ts` - Added generate endpoint, rate limiting, security headers
- `/services/geminiService.ts` - Changed to call backend API instead of Gemini directly
- `/vite.config.ts` - Removed exposed API key, added API proxy
- `/package.json` - Added scripts for running server

## Testing

### Manual Testing

1. **Start the server:**
   ```bash
   npm run server
   ```

2. **Start the frontend:**
   ```bash
   npm run dev:frontend
   ```

3. **Or start both together:**
   ```bash
   npm run dev
   ```

### Rate Limit Testing

Run the automated test:

```bash
npm run test:rate-limit
```

**Expected output:**
```
✅ PASS: Rate limiting working correctly!
   - First 3 requests allowed
   - Next 2 requests blocked with 429
```

### Manual API Testing

```bash
# Should succeed (1st request)
curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -H "X-Session-Id: test-123" \
  -d '{
    "base64Image": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "mimeType": "image/png",
    "prompt": "Test prompt"
  }'

# After 3 requests, should return 429
curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -H "X-Session-Id: test-123" \
  -d '{...}'
```

## Security Checklist

- ✅ API key hidden from frontend
- ✅ Rate limiting (3/hour per session, 10/hour per IP)
- ✅ Input validation (size, type, content)
- ✅ Security headers set
- ✅ Error messages don't leak internals
- ✅ Environment variables validated on startup
- ✅ CORS configured for development
- ✅ Request logging implemented
- ✅ Graceful shutdown handling

## Known Limitations (MVP)

1. **In-memory storage:**
   - Rate limits reset on server restart
   - Not suitable for multi-server deployments
   - **Fix for production:** Use Redis or similar

2. **No authentication:**
   - Users not required to log in for API calls
   - Session ID can be spoofed
   - **Fix for production:** Implement proper auth (JWT, OAuth)

3. **Basic CORS:**
   - Currently allows all origins in development
   - **Fix for production:** Whitelist specific domains

4. **No DDoS protection:**
   - Rate limiting is basic
   - No IP reputation checking
   - **Fix for production:** Use Cloudflare, AWS WAF, etc.

5. **No request signing:**
   - No HMAC or signature verification
   - **Fix for production:** Implement request signing

## Recommendations for Phase 2

### High Priority:
1. **Add Redis for rate limiting**
   - Persistent storage across restarts
   - Multi-server support
   - More granular limits

2. **Implement proper authentication**
   - Google OAuth (already have UI)
   - JWT tokens
   - User-specific rate limits

3. **Add monitoring**
   - Error tracking (Sentry, Rollbar)
   - Performance monitoring
   - Rate limit hit analytics

### Medium Priority:
4. **API versioning**
   - `/api/v1/generate`
   - Easier to maintain backward compatibility

5. **Request queuing**
   - Queue requests instead of rejecting
   - Better UX for rate-limited users

6. **Image optimization**
   - Compress images before sending
   - Reduce bandwidth costs

### Low Priority:
7. **Webhook support**
   - Long-running generations
   - Callback URLs for results

8. **Batch processing**
   - Multiple images in one request
   - Cost optimization

## Environment Variables

Required in `.env.local`:

```env
GEMINI_API_KEY=your_api_key_here
API_PORT=3001
```

Optional:

```env
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

## Production Deployment

**Before deploying to production:**

1. Set `NODE_ENV=production`
2. Update CORS whitelist
3. Use HTTPS (Let's Encrypt, Cloudflare)
4. Set up proper logging (Winston, Pino)
5. Add monitoring (Sentry, DataDog)
6. Configure Redis for rate limiting
7. Set up reverse proxy (nginx, Caddy)
8. Enable rate limiting at reverse proxy level
9. Implement API key rotation
10. Set up database backups

## Security Contacts

- **Critical vulnerabilities:** Report immediately to team lead
- **Non-critical issues:** Create GitHub issue with `security` label

## Changelog

- **2025-11-17:** Critical security fixes applied
  - Fixed CORS configuration (environment-aware allowed origins)
  - Added authentication middleware for admin endpoints
  - Reduced request size limit from 12MB to 5MB
  - Implemented Helmet for comprehensive security headers
  - Added ADMIN_API_KEY for admin endpoint protection
  - Created `.env.example` with security documentation
  - Added API key rotation instructions

- **2024-11-16:** Initial security implementation (MVP)
  - Backend API proxy
  - Rate limiting (in-memory)
  - Input validation
  - Security headers
  - Error handling
