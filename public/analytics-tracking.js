/**
 * Headshot Whisperer - Custom Analytics Tracking
 * Tracks key conversion events and user interactions
 * Works with Google Analytics 4 and Plausible Analytics
 */

(function () {
  'use strict';

  // Initialize analytics object
  window.headshotAnalytics = {
    // Track page views (auto-handled by GA4/Plausible)
    trackPageView: function(pageName) {
      if (window.gtag) {
        gtag('event', 'page_view', {
          'page_title': pageName,
          'page_path': window.location.pathname
        });
      }
      if (window.plausible) {
        plausible('pageview');
      }
    },

    // Track image upload
    trackImageUpload: function(fileSize, fileType) {
      if (window.gtag) {
        gtag('event', 'file_upload', {
          'file_size': fileSize,
          'file_type': fileType,
          'event_category': 'engagement'
        });
      }
      if (window.plausible) {
        plausible('Image Upload', {
          props: { file_type: fileType, size_kb: Math.round(fileSize / 1024) }
        });
      }
    },

    // Track generation started
    trackGenerationStarted: function(styleSelected, editCount) {
      if (window.gtag) {
        gtag('event', 'generation_started', {
          'style': styleSelected,
          'edits_applied': editCount || 0,
          'event_category': 'engagement'
        });
      }
      if (window.plausible) {
        plausible('Generation Started', {
          props: { style: styleSelected, edits: editCount || 0 }
        });
      }
    },

    // Track generation completed
    trackGenerationCompleted: function(styleSelected, processingTime, quality) {
      if (window.gtag) {
        gtag('event', 'generation_completed', {
          'style': styleSelected,
          'processing_time_seconds': processingTime,
          'quality_rating': quality || 'standard',
          'event_category': 'conversion'
        });
      }
      if (window.plausible) {
        plausible('Generation Completed', {
          props: {
            style: styleSelected,
            time_seconds: processingTime,
            quality: quality || 'standard'
          }
        });
      }
    },

    // Track generation error
    trackGenerationError: function(errorType, errorMessage) {
      if (window.gtag) {
        gtag('event', 'generation_error', {
          'error_type': errorType,
          'error_message': errorMessage,
          'event_category': 'error'
        });
      }
      if (window.plausible) {
        plausible('Generation Error', {
          props: { error: errorType }
        });
      }
    },

    // Track image download
    trackImageDownload: function(format, fileName) {
      if (window.gtag) {
        gtag('event', 'file_download', {
          'file_format': format,
          'file_name': fileName,
          'event_category': 'engagement'
        });
      }
      if (window.plausible) {
        plausible('Image Download', {
          props: { format: format }
        });
      }
    },

    // Track email submission
    trackEmailSubmission: function(source) {
      if (window.gtag) {
        gtag('event', 'email_signup', {
          'signup_source': source,
          'event_category': 'conversion'
        });
      }
      if (window.plausible) {
        plausible('Email Signup', {
          props: { source: source }
        });
      }
    },

    // Track pricing page view
    trackPricingViewed: function() {
      if (window.gtag) {
        gtag('event', 'pricing_viewed', {
          'event_category': 'engagement'
        });
      }
      if (window.plausible) {
        plausible('Pricing Viewed');
      }
    },

    // Track plan selected
    trackPlanSelected: function(planName, price) {
      if (window.gtag) {
        gtag('event', 'select_item', {
          'item_id': planName.toLowerCase().replace(' ', '-'),
          'item_name': planName,
          'price': price,
          'currency': 'USD',
          'event_category': 'engagement'
        });
      }
      if (window.plausible) {
        plausible('Plan Selected', {
          props: { plan: planName, price: price }
        });
      }
    },

    // Track signup/login
    trackUserSignup: function(signupMethod) {
      if (window.gtag) {
        gtag('event', 'sign_up', {
          'method': signupMethod,
          'event_category': 'conversion'
        });
      }
      if (window.plausible) {
        plausible('User Signup', {
          props: { method: signupMethod }
        });
      }
    },

    // Track feature usage
    trackFeatureUsed: function(featureName) {
      if (window.gtag) {
        gtag('event', 'feature_used', {
          'feature_name': featureName,
          'event_category': 'engagement'
        });
      }
      if (window.plausible) {
        plausible('Feature Used', {
          props: { feature: featureName }
        });
      }
    },

    // Track API errors
    trackAPIError: function(endpoint, statusCode, errorType) {
      if (window.gtag) {
        gtag('event', 'api_error', {
          'endpoint': endpoint,
          'status_code': statusCode,
          'error_type': errorType,
          'event_category': 'error'
        });
      }
      if (window.plausible) {
        plausible('API Error', {
          props: { endpoint: endpoint, status: statusCode }
        });
      }
    },

    // Track user session
    trackSessionStart: function() {
      if (window.gtag) {
        gtag('event', 'session_start', {
          'engagement_time_msec': 1000
        });
      }
    },

    // Set user properties
    setUserProperty: function(propertyName, propertyValue) {
      if (window.gtag) {
        gtag('set', {'user_properties': {[propertyName]: propertyValue}});
      }
    },

    // Track scroll depth
    trackScrollDepth: function(percentage) {
      if (window.gtag) {
        gtag('event', 'scroll', {
          'scroll_depth': percentage,
          'event_category': 'engagement'
        });
      }
    },

    // Track time on page
    trackTimeOnPage: function(pageName, timeSeconds) {
      if (window.gtag) {
        gtag('event', 'time_on_page', {
          'page_title': pageName,
          'time_seconds': timeSeconds,
          'event_category': 'engagement'
        });
      }
    }
  };

  // Auto-track session start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      window.headshotAnalytics.trackSessionStart();
    });
  } else {
    window.headshotAnalytics.trackSessionStart();
  }

  // Auto-track scroll depth
  var scrollDepthTracked = false;
  window.addEventListener('scroll', function() {
    if (!scrollDepthTracked) {
      var scrollPercentage = Math.round((window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100);
      if (scrollPercentage > 50) {
        window.headshotAnalytics.trackScrollDepth(scrollPercentage);
        scrollDepthTracked = true;
      }
    }
  });

})();
