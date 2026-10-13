import React from 'react';
import { AlertCircle, Package } from 'lucide-react';
import { Button } from './Button';

/**
 * Shared loading / error / empty states in the existing KIEN visual language.
 * Used by every API-driven view so failures are never masked with mock data.
 */

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="kien-section bg-white">
      <div className="kien-container text-center py-20">
        <div className="inline-block w-8 h-8 border-2 border-kien-light-grey border-t-kien-black rounded-full animate-spin" aria-label="Loading" />
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-kien-grey">{label}</p>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="kien-section bg-white">
      <div className="kien-container text-center py-20">
        <AlertCircle className="w-8 h-8 mx-auto mb-4 text-kien-grey" />
        <h2 className="text-sm font-bold uppercase tracking-wider mb-2">Something went wrong</h2>
        <p className="text-sm text-kien-grey max-w-md mx-auto">{message}</p>
        {onRetry && (
          <div className="mt-6">
            <Button variant="secondary" onClick={onRetry}>Try Again</Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="text-center py-16 border border-kien-light-grey">
      <Package className="w-8 h-8 mx-auto mb-4 text-kien-grey" />
      <h2 className="text-sm font-bold uppercase tracking-wider mb-2">{title}</h2>
      {message && <p className="text-sm text-kien-grey max-w-sm mx-auto">{message}</p>}
      {action && (
        <div className="mt-6">
          <Button variant="secondary" onClick={action.onClick}>{action.label}</Button>
        </div>
      )}
    </div>
  );
}

export function isNil(value: unknown): boolean {
  return value === null || value === undefined;
}
