import React, { useState } from 'react';
import { XMarkIcon } from './icons';

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  source: 'post-generation' | 'pricing-page' | 'waitlist-button';
}

export const EmailModal: React.FC<EmailModalProps> = ({ isOpen, onClose, source }) => {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [wantsUpdates, setWantsUpdates] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate email
    if (!email || !validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.toLowerCase(),
          name: name || undefined,
          source,
          wantsUpdates,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to submit email');
      }

      // Track in analytics
      console.log('[Analytics] Email submitted', { source, email: email.toLowerCase(), wantsUpdates });

      setSubmitted(true);
      setTimeout(() => {
        onClose();
        setEmail('');
        setName('');
        setWantsUpdates(true);
        setSubmitted(false);
      }, 2000);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      setError(message);
      console.error('[Error] Email submission failed:', message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-base-200 rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-8 transform transition-all" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-base-content">
            {submitted ? 'Thank You!' : 'Join Our Beta Community'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-gray-400 hover:bg-base-300 hover:text-white transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {submitted ? (
          <div className="text-center py-6">
            <div className="mb-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-900 bg-opacity-30 mb-4">
                <svg className="w-8 h-8 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <p className="text-gray-300 text-lg mb-2">
              We'll notify you when Pro launches! 🚀
            </p>
            <p className="text-gray-400 text-sm">
              Watch your email for exclusive early-access offers.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-gray-300 mb-6">
              Be the first to know when we launch Pro features. Sign up for our beta community.
            </p>

            {error && (
              <div className="bg-red-900 bg-opacity-30 border border-red-500 text-red-300 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                Email Address *
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-base-300 border border-base-300 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary focus:ring-opacity-50 transition-colors"
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
                Full Name (optional)
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full px-4 py-3 bg-base-300 border border-base-300 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary focus:ring-opacity-50 transition-colors"
                disabled={isLoading}
              />
            </div>

            <div className="flex items-center space-x-3 py-2">
              <input
                id="updates"
                type="checkbox"
                checked={wantsUpdates}
                onChange={(e) => setWantsUpdates(e.target.checked)}
                className="w-4 h-4 rounded border-base-300 text-brand-primary focus:ring-2 focus:ring-brand-primary cursor-pointer"
                disabled={isLoading}
              />
              <label htmlFor="updates" className="text-sm text-gray-300 cursor-pointer">
                Send me updates about Pro features and early-access offers
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email}
              className="w-full bg-brand-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Join Beta Community</span>
              )}
            </button>

            <p className="text-xs text-gray-500 text-center">
              We respect your privacy. No spam, ever.
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
