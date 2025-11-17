# Analytics Integration Guide
## For Developers

Quick reference for integrating analytics tracking into React components.

---

## Quick Start

The analytics tracking system is already loaded in `index.html`. Access it anywhere in your app via:

```javascript
window.headshotAnalytics
```

---

## Examples by Component

### In App.tsx - Generation Handler

```typescript
const handleGenerate = async () => {
  try {
    const startTime = performance.now();

    // Track start
    (window as any).headshotAnalytics?.trackGenerationStarted(
      selectedStyle,
      editCount
    );

    // Make API call
    const result = await generateImageWithGemini(uploadedImage, selectedStyle);

    const processingTime = (performance.now() - startTime) / 1000;

    // Track success
    (window as any).headshotAnalytics?.trackGenerationCompleted(
      selectedStyle,
      Math.round(processingTime * 10) / 10, // Round to 1 decimal
      'high'
    );

    setGeneratedImage(result);

  } catch (error) {
    // Track error
    (window as any).headshotAnalytics?.trackGenerationError(
      error.name || 'UNKNOWN_ERROR',
      error.message
    );

    setErrorMessage(error.message);
  }
};
```

### In Upload Handler

```typescript
const handleImageUpload = async (file: File) => {
  // Track upload
  (window as any).headshotAnalytics?.trackImageUpload(
    file.size,
    file.type
  );

  // Process file
  const base64 = await fileToBase64(file);
  setUploadedImage(base64);
};
```

### In Download Handler

```typescript
const handleDownload = (format: string) => {
  (window as any).headshotAnalytics?.trackImageDownload(
    format.toUpperCase(),
    `headshot-${Date.now()}.${format}`
  );

  // Perform download
  downloadImage(src, filename);
};
```

### In EmailModal Component

```typescript
const handleEmailSubmit = async (email: string) => {
  // Track email submission
  (window as any).headshotAnalytics?.trackEmailSubmission('email-modal');

  // Submit email
  const response = await submitEmail(email);

  if (response.success) {
    setShowEmailModal(false);
  }
};
```

### In PricingPage Component

```typescript
const PricingPage: React.FC = () => {

  useEffect(() => {
    // Track when pricing is viewed
    (window as any).headshotAnalytics?.trackPricingViewed();
  }, []);

  const handleSelectPlan = (planName: string, price: number) => {
    // Track plan selection
    (window as any).headshotAnalytics?.trackPlanSelected(planName, price);

    // Handle checkout
    redirectToCheckout(planName);
  };

  return (
    // ... pricing UI
  );
};
```

### In Auth Handler

```typescript
const handleGoogleLogin = async () => {
  try {
    const result = await signInWithGoogle();

    // Track signup/login
    (window as any).headshotAnalytics?.trackUserSignup('google');

    setUser(result.user);

  } catch (error) {
    console.error('Login failed:', error);
  }
};
```

### Tracking Feature Usage

```typescript
const handleEditStyle = (featureName: string) => {
  // Track which features are being used
  (window as any).headshotAnalytics?.trackFeatureUsed('style-editor');

  // Update style
  setEditedStyle(featureName);
};
```

---

## Event Mapping to Conversion Funnel

```
User Journey:
  ↓
1. Page View
  ↓
2. Image Upload (trackImageUpload)
  ↓
3. Style Selection (trackFeatureUsed)
  ↓
4. Generation Started (trackGenerationStarted)
  ↓
5. Generation Completed (trackGenerationCompleted) ← CONVERSION
  ↓
6. Download (trackImageDownload)
  ↓
7. Email Signup (trackEmailSubmission) ← CONVERSION
  ↓
8. Pricing View (trackPricingViewed)
  ↓
9. Plan Selection (trackPlanSelected) ← CONVERSION
```

---

## Testing Events

### Option 1: Console Commands

Open browser DevTools and run:

```javascript
// Test image upload
window.headshotAnalytics.trackImageUpload(2048000, 'image/jpeg');

// Test generation start
window.headshotAnalytics.trackGenerationStarted('professional', 2);

// Test generation complete
window.headshotAnalytics.trackGenerationCompleted('professional', 12.5, 'high');

// Test download
window.headshotAnalytics.trackImageDownload('PNG', 'headshot-1.png');

// Test email
window.headshotAnalytics.trackEmailSubmission('email-modal');

// Test pricing
window.headshotAnalytics.trackPricingViewed();
window.headshotAnalytics.trackPlanSelected('Pro', 29);
```

### Option 2: Monitor Network Requests

1. Open Chrome DevTools
2. Go to Network tab
3. Filter by "google-analytics.com" or "plausible.io"
4. Trigger events
5. Verify requests appear

### Option 3: Google Analytics Real-time Report

1. Go to Google Analytics 4 dashboard
2. Click "Real-time"
3. Trigger events on your site
4. Events should appear in real-time (within 5-10 seconds)

---

## Error Handling

```typescript
try {
  // Your code
} catch (error) {
  // Track the error
  (window as any).headshotAnalytics?.trackGenerationError(
    'API_ERROR',
    error.message
  );

  // Also log to console for debugging
  console.error('Generation error:', error);

  // Show user-friendly message
  setErrorMessage(getUserFriendlyError(error));
}
```

---

## Common Patterns

### Pattern 1: Track Feature with Parameters

```typescript
// Usage of specific editing tool
(window as any).headshotAnalytics?.trackFeatureUsed('brightness-adjustment');
(window as any).headshotAnalytics?.trackFeatureUsed('background-blur');
(window as any).headshotAnalytics?.trackFeatureUsed('color-correction');
```

### Pattern 2: Time-based Events

```typescript
const startTime = performance.now();
await doSomethingAsync();
const duration = (performance.now() - startTime) / 1000;

(window as any).headshotAnalytics?.trackGenerationCompleted(
  style,
  duration,
  'high'
);
```

### Pattern 3: Conditional Tracking

```typescript
if (isPremiumUser) {
  (window as any).headshotAnalytics?.setUserProperty('user_tier', 'premium');
}

(window as any).headshotAnalytics?.trackPlanSelected(planName, price);
```

---

## Data Fields Reference

### trackImageUpload(fileSize, fileType)
- **fileSize** (number): Size in bytes
- **fileType** (string): MIME type (e.g., 'image/jpeg')

### trackGenerationStarted(styleSelected, editCount)
- **styleSelected** (string): Name of chosen style
- **editCount** (number): Number of edits applied

### trackGenerationCompleted(style, processingTime, quality)
- **style** (string): Style name
- **processingTime** (number): Seconds to generate
- **quality** (string): 'low' | 'standard' | 'high'

### trackGenerationError(errorType, errorMessage)
- **errorType** (string): 'API_ERROR', 'RATE_LIMIT', 'INVALID_IMAGE', etc.
- **errorMessage** (string): Error description

### trackImageDownload(format, fileName)
- **format** (string): 'PNG', 'JPG', 'WEBP', etc.
- **fileName** (string): Downloaded filename

### trackEmailSubmission(source)
- **source** (string): 'email-modal', 'footer', 'pricing', etc.

### trackPricingViewed()
No parameters

### trackPlanSelected(planName, price)
- **planName** (string): 'Free', 'Pro', 'Enterprise'
- **price** (number): Dollar amount

### trackUserSignup(signupMethod)
- **signupMethod** (string): 'google', 'email', 'github', etc.

### trackFeatureUsed(featureName)
- **featureName** (string): Feature identifier

### setUserProperty(propertyName, propertyValue)
- **propertyName** (string): Property key
- **propertyValue** (string | number): Property value

---

## Best Practices

### ✅ DO:
- Track at logical completion points
- Use consistent naming conventions
- Include relevant context in parameters
- Test events in development
- Monitor analytics dashboard regularly
- Use meaningful event names

### ❌ DON'T:
- Track every single click (causes noise)
- Use PII (Personal Identifiable Information)
- Track redundant events
- Forget error tracking
- Change event names after launch (breaks historical data)

---

## TypeScript Support

For better TypeScript integration, create a types file:

```typescript
// types/analytics.ts
declare global {
  interface Window {
    headshotAnalytics: {
      trackImageUpload(fileSize: number, fileType: string): void;
      trackGenerationStarted(style: string, editCount: number): void;
      trackGenerationCompleted(style: string, time: number, quality: string): void;
      trackGenerationError(type: string, message: string): void;
      trackImageDownload(format: string, fileName: string): void;
      trackEmailSubmission(source: string): void;
      trackPricingViewed(): void;
      trackPlanSelected(plan: string, price: number): void;
      trackUserSignup(method: string): void;
      trackFeatureUsed(feature: string): void;
      setUserProperty(name: string, value: string | number): void;
    };
  }
}

export {};
```

Then use in components:

```typescript
const analytics = window.headshotAnalytics;
analytics.trackGenerationCompleted('professional', 5.2, 'high');
```

---

## Troubleshooting

### Events not appearing in GA4

1. Check GA4 property ID is correct (replace `G-XXXXXXXXXX`)
2. Verify analytics-tracking.js is loaded (check Network tab)
3. Check browser console for errors
4. Wait 24-48 hours for data to process
5. Use Real-time report (not standard reports)

### Events showing in GA4 but wrong data

1. Verify event parameter names match GA4 custom events setup
2. Check data types match (string vs number)
3. Verify user isn't using Privacy Badger/uBlock blocking analytics
4. Check GA4 filters aren't excluding your data

### Custom events not tracked

1. Ensure analytics-tracking.js is loaded: `window.headshotAnalytics` should exist
2. Check for JavaScript errors in console
3. Verify gtag() function is available
4. Check browser DevTools Network tab for failed requests

---

## Resources

- Google Analytics Event Setup: https://support.google.com/analytics/answer/9267744
- Plausible Events: https://plausible.io/docs/events-api
- Performance API: https://developer.mozilla.org/en-US/docs/Web/API/Performance
- Analytics Best Practices: https://support.google.com/analytics/answer/9355949

---

**Last Updated:** November 16, 2025
**For Questions:** Contact development team
