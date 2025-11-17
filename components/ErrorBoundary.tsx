import React, { ReactNode } from 'react';
import { AlertIcon } from './icons';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-base-100 flex flex-col items-center justify-center p-4">
          <div className="max-w-md w-full bg-base-200 rounded-2xl p-8 border border-base-300 shadow-xl">
            <div className="flex justify-center mb-4">
              <AlertIcon className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-base-content text-center mb-2">
              Something went wrong
            </h1>
            <p className="text-gray-400 text-center mb-4">
              We encountered an unexpected error. Please try again or reload the page.
            </p>

            {this.state.error && process.env.NODE_ENV === 'development' && (
              <details className="mb-6 p-3 bg-base-300 rounded text-sm text-gray-400 overflow-auto max-h-40">
                <summary className="cursor-pointer font-semibold text-gray-300 mb-2">
                  Error details (development only)
                </summary>
                <pre className="whitespace-pre-wrap break-words">
                  {this.state.error.toString()}
                  {'\n\n'}
                  {this.state.error.stack}
                </pre>
              </details>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={this.handleRetry}
                className="px-4 py-3 bg-base-300 text-white font-semibold rounded-lg hover:bg-base-100 transition-colors touch-button"
                aria-label="Try again"
              >
                Try Again
              </button>
              <button
                onClick={this.handleReload}
                className="px-4 py-3 bg-brand-primary text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors touch-button"
                aria-label="Reload page"
              >
                Reload
              </button>
            </div>

            <p className="text-xs text-gray-500 text-center mt-4">
              If the problem persists, please refresh your browser or clear your cache.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
