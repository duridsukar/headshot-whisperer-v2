
import React, { useEffect, useState } from 'react';
import { SparklesIcon } from './icons';

interface LoaderProps {
  message: string;
}

const getEstimatedTime = (message: string): string => {
  if (message.includes('preview') || message.includes('style')) return '~15 seconds';
  if (message.includes('Generating...') || message.includes('variation')) return '~30 seconds';
  if (message.includes('custom edit') || message.includes('Applying')) return '~20 seconds';
  if (message.includes('Preparing') || message.includes('upload')) return '~5 seconds';
  return '~10 seconds';
};

const ProgressDots: React.FC = () => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => {
        if (prev.length >= 3) return '';
        return prev + '.';
      });
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return <span>{dots}</span>;
};

export const Loader: React.FC<LoaderProps> = ({ message }) => {
  const estimatedTime = getEstimatedTime(message);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex flex-col items-center justify-center z-50 p-4">
      <div className="bg-base-200 rounded-2xl p-8 max-w-sm w-full shadow-2xl border border-base-300">
        <div className="flex justify-center mb-6">
          <SparklesIcon className="w-16 h-16 text-brand-primary animate-pulse" />
        </div>

        <div className="text-center">
          <p className="text-lg font-semibold text-white mb-1">
            {message}
            <ProgressDots />
          </p>
          <p className="text-sm text-gray-400">
            Estimated time: {estimatedTime}
          </p>
        </div>

        {/* Progress bar */}
        <div className="mt-6 w-full bg-base-300 rounded-full h-1 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-brand-primary to-brand-secondary animate-pulse" />
        </div>

        <p className="text-xs text-gray-500 text-center mt-4">
          Please don't close this window
        </p>
      </div>
    </div>
  );
};
