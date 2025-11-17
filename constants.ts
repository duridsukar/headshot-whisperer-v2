
export const INITIAL_STYLES = [
  { id: 'corporate_formal', name: 'Corporate Formal', description: 'a professional corporate headshot, formal business suit', prompt: 'professional corporate headshot, formal business suit, clean studio background, sharp lighting' },
  { id: 'corporate_casual', name: 'Corporate Casual', description: 'a professional corporate headshot, smart casual blazer', prompt: 'professional corporate headshot, smart casual blazer, modern office background, natural lighting' },
  { id: 'business_casual', name: 'Business Casual', description: 'a friendly business casual headshot, open-collar shirt', prompt: 'friendly business casual headshot, open-collar shirt, blurred outdoor background, warm lighting' },
  { id: 'creative_social', name: 'Creative Social', description: 'a creative headshot for social media, stylish outfit', prompt: 'creative headshot for social media, stylish outfit, interesting urban background, artistic lighting' }
];

export const EDIT_PRESETS = {
  outfit: {
    'Formal Suit': 'wearing a formal business suit',
    'Blazer': 'wearing a smart blazer',
    'Casual': 'wearing a casual yet stylish shirt'
  },
  background: {
    'Office': 'with a modern, blurred office background',
    'Outdoor': 'with a pleasant, blurred outdoor park background',
    'Studio': 'with a solid neutral color studio background'
  },
  enhancements: {
    'Upscale': 'upscale to high resolution, enhance details',
    'Retouch': 'retouch skin to look professional and clean',
    'Lighting': 'improve lighting to be more dramatic and professional'
  }
};


export const MAX_FREE_PROCESSES = 3;
export const MAX_EDITS_PER_PROCESS = 3;

export const PRICING_TIERS = [
    {
        name: 'Free',
        price: '$0',
        features: ['3 headshot processes', '3 edits per process', 'Access to all styles', 'Standard quality downloads'],
        cta: 'Your Current Plan',
        isCurrent: true,
    },
    {
        name: 'Pro',
        price: '$19',
        price_period: '/month',
        features: ['Unlimited headshot processes', 'Unlimited edits', 'Priority generation queue', 'High-resolution downloads', 'Save creations to account'],
        cta: 'Upgrade to Pro',
    },
    {
        name: 'Business',
        price: 'Contact Us',
        features: ['Everything in Pro', 'Team accounts & billing', 'Custom style models', 'Dedicated support'],
        cta: 'Contact Sales',
    }
];