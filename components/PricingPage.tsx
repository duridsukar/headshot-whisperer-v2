import React, { useState } from 'react';
import { XMarkIcon, CheckIcon } from './icons';

interface PricingPageProps {
  onClose: () => void;
  onJoinWaitlist: () => void;
  currentTier?: 'free' | 'pro' | 'business';
}

const PricingTier = ({
  name,
  price,
  pricePeriod,
  description,
  features,
  cta,
  isCurrent,
  isPrimary,
  onCtaClick,
  isWaitlist,
}: {
  name: string;
  price: string;
  pricePeriod?: string;
  description?: string;
  features: string[];
  cta: string;
  isCurrent?: boolean;
  isPrimary?: boolean;
  onCtaClick: () => void;
  isWaitlist?: boolean;
}) => (
  <div
    className={`rounded-2xl p-8 transition-all transform hover:scale-105 ${
      isPrimary
        ? 'bg-gradient-to-b from-brand-primary to-indigo-900 border-2 border-brand-primary shadow-2xl relative'
        : 'bg-base-300 border border-base-300 hover:border-brand-primary'
    }`}
  >
    {isPrimary && (
      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
        <span className="bg-brand-secondary text-white px-4 py-1 rounded-full text-sm font-bold">
          COMING WEEK 2
        </span>
      </div>
    )}

    <h3 className="text-2xl font-bold text-white mb-2">{name}</h3>
    {description && <p className="text-gray-300 text-sm mb-4">{description}</p>}

    <div className="mb-6">
      <span className="text-4xl font-bold text-white">{price}</span>
      {pricePeriod && <span className="text-gray-300 ml-2">{pricePeriod}</span>}
    </div>

    <button
      onClick={onCtaClick}
      disabled={isCurrent}
      className={`w-full font-bold py-3 px-4 rounded-lg transition-colors mb-6 ${
        isCurrent
          ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
          : isPrimary
            ? 'bg-white text-indigo-600 hover:bg-gray-200'
            : 'bg-brand-primary text-white hover:bg-indigo-700'
      }`}
    >
      {isCurrent ? 'Your Current Plan' : isWaitlist ? 'Join Waitlist for Pro' : cta}
    </button>

    <div className="space-y-3">
      {features.map((feature, idx) => (
        <div key={idx} className="flex items-start space-x-3">
          <CheckIcon className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
          <span className="text-gray-300 text-sm">{feature}</span>
        </div>
      ))}
    </div>

    {name === 'Pro' && (
      <div className="mt-6 pt-6 border-t border-base-200">
        <p className="text-xs text-gray-400 text-center">
          Beta pricing. Existing members locked in at launch.
        </p>
      </div>
    )}
  </div>
);

export const PricingPage: React.FC<PricingPageProps> = ({
  onClose,
  onJoinWaitlist,
  currentTier = 'free',
}) => {
  const [hoveredTier, setHoveredTier] = useState<string | null>(null);

  const tiers = [
    {
      name: 'Free',
      price: '$0',
      features: [
        '3 headshot processes',
        '3 edits per process',
        'Access to all styles',
        'Standard quality downloads',
        'Perfect for testing',
      ],
      cta: 'Your Current Plan',
      isCurrent: currentTier === 'free',
      isPrimary: false,
    },
    {
      name: 'Pro',
      price: '$19',
      pricePeriod: '/month',
      description: 'Most popular',
      features: [
        'Unlimited headshot processes',
        'Unlimited edits per photo',
        'Priority generation queue',
        'High-resolution downloads (4K)',
        'Save creations to cloud',
        'Batch processing (5+ photos)',
        'HD video export (coming soon)',
        'Early access to new features',
      ],
      cta: 'Upgrade to Pro',
      isCurrent: currentTier === 'pro',
      isPrimary: true,
    },
    {
      name: 'Business',
      price: 'Contact',
      features: [
        'Everything in Pro',
        'Team accounts & billing',
        'Custom style models',
        'White-label options',
        'Dedicated support (1hr response)',
        'API access',
        'Volume discounts',
        'SLA guarantee',
      ],
      cta: 'Contact Sales',
      isCurrent: currentTier === 'business',
      isPrimary: false,
    },
  ];

  return (
    <div className="min-h-screen bg-base-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
              Simple, Transparent Pricing
            </h1>
            <p className="text-xl text-gray-400">
              Start free. Upgrade when you're ready to go pro.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-gray-400 hover:bg-base-300 hover:text-white transition-colors"
          >
            <XMarkIcon className="w-8 h-8" />
          </button>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              onMouseEnter={() => setHoveredTier(tier.name)}
              onMouseLeave={() => setHoveredTier(null)}
            >
              <PricingTier
                name={tier.name}
                price={tier.price}
                pricePeriod={tier.pricePeriod}
                description={tier.description}
                features={tier.features}
                cta={tier.cta}
                isCurrent={tier.isCurrent}
                isPrimary={tier.isPrimary}
                isWaitlist={tier.name === 'Pro'}
                onCtaClick={() => {
                  if (tier.name === 'Pro') {
                    onJoinWaitlist();
                  } else if (tier.name === 'Business') {
                    window.open('mailto:sales@headshotwhisperer.com', '_blank');
                  }
                }}
              />
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto mt-16 pt-8 border-t border-base-300">
          <h2 className="text-2xl font-bold text-white mb-8 text-center">
            Frequently Asked Questions
          </h2>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                Can I cancel my subscription anytime?
              </h3>
              <p className="text-gray-400">
                Yes! Cancel anytime from your account settings. No commitments, no hidden fees.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                Is there a free trial for Pro?
              </h3>
              <p className="text-gray-400">
                We offer 3 free processes to start. Try the Free tier first to see if you love it,
                then upgrade to Pro when you're ready for unlimited power.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                What happens to my photos if I downgrade?
              </h3>
              <p className="text-gray-400">
                All your creations stay saved to your account. You'll just have limited new
                generations. Upgrade anytime to continue.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                Do you offer refunds?
              </h3>
              <p className="text-gray-400">
                We offer a 30-day money-back guarantee. Not happy? We'll refund your subscription
                with no questions asked.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-white mb-2">
                When will Pro launch?
              </h3>
              <p className="text-gray-400">
                Pro launches in week 2 of our beta. Join the waitlist now to get early-access
                pricing and exclusive launch bonuses.
              </p>
            </div>
          </div>
        </div>

        {/* CTA Banner */}
        <div className="max-w-2xl mx-auto mt-16 bg-gradient-to-r from-brand-primary to-brand-secondary rounded-2xl p-8 text-center">
          <h3 className="text-2xl font-bold text-white mb-4">Ready to upgrade?</h3>
          <p className="text-gray-100 mb-6">
            Join our beta community and get early access to Pro features.
          </p>
          <button
            onClick={onJoinWaitlist}
            className="bg-white text-indigo-600 font-bold py-3 px-8 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Join Waitlist for Pro
          </button>
        </div>
      </div>
    </div>
  );
};
