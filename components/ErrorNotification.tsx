import React, { useEffect, useState } from 'react';
import { XMarkIcon } from './icons';

interface ErrorNotificationProps {
  message: string;
  onDismiss: () => void;
  autoClose?: boolean;
  duration?: number;
}

export const ErrorNotification: React.FC<ErrorNotificationProps> = ({
  message,
  onDismiss,
  autoClose = true,
  duration = 6000,
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (!autoClose) return;

    const timer = setTimeout(() => {
      setIsVisible(false);
      onDismiss();
    }, duration);

    return () => clearTimeout(timer);
  }, [autoClose, duration, onDismiss]);

  if (!isVisible) return null;

  return (
    <div
      className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm bg-red-900 text-red-50 p-4 rounded-lg shadow-lg border border-red-700 animate-slide-in-top z-40 flex items-start gap-3"
      role="alert"
    >
      <div className="flex-1 pt-0.5">
        <p className="font-semibold text-sm mb-1">Error</p>
        <p className="text-sm text-red-100">{message}</p>
      </div>
      <button
        onClick={() => {
          setIsVisible(false);
          onDismiss();
        }}
        className="text-red-300 hover:text-red-50 transition-colors flex-shrink-0 p-1 touch-button focus-visible-ring"
        aria-label="Dismiss error"
      >
        <XMarkIcon className="w-5 h-5" />
      </button>
    </div>
  );
};
