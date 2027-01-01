import React, { useCallback, useRef, useState } from 'react';
import { ApiError } from '../services/api';

/** Shared UI primitives for the admin panel (KIEN: premium, minimal, athletic). */

export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

export const formatINR = (rupees: number | null | undefined): string => {
  if (rupees === null || rupees === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(rupees);
};

export const paiseToINR = (paise: number | null | undefined): number => (paise ?? 0) / 100;

export const formatDate = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

// ---- Status badges ----

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'dark';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-neutral-100 text-neutral-700 border-neutral-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
  dark: 'bg-neutral-900 text-white border-neutral-900',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', toneClasses[tone])}>
      {children}
    </span>
  );
}

const statusTones: Record<string, Tone> = {
  // orders
  PENDING_PAYMENT: 'warning', CONFIRMED: 'info', PROCESSING: 'info', SHIPPED: 'info',
  DELIVERED: 'success', CANCELLED: 'neutral', RETURNED: 'neutral',
  // payment
  PAID: 'success', PENDING: 'warning', FAILED: 'danger', REFUNDED: 'neutral',
  PARTIALLY_REFUNDED: 'warning', COD_PENDING: 'warning',
  CAPTURED: 'success', AUTHORIZED: 'info', CREATED: 'neutral',
  // shipments (PENDING is already mapped under payment statuses)
  IN_TRANSIT: 'info', OUT_FOR_DELIVERY: 'info', EXCEPTION: 'danger',
  // products
  DRAFT: 'neutral', ACTIVE: 'success', ARCHIVED: 'neutral',
  // returns / reviews / contact / newsletter
  REQUESTED: 'warning', APPROVED: 'info', RECEIVED: 'info', INSPECTED: 'info',
  REJECTED: 'danger', COMPLETED: 'success',
  NEW: 'warning', IN_PROGRESS: 'info', RESOLVED: 'success',
  CONFIRMED_SUB: 'success',
  INITIATED: 'warning', PROCESSED: 'success',
};

export const toneForStatus = (status: string): Tone => statusTones[status] ?? 'neutral';

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={toneForStatus(status)}>{status.replaceAll('_', ' ')}</Badge>;
}

// ---- Layout blocks ----

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('rounded-xl border border-neutral-200 bg-white shadow-sm', className)}>{children}</div>;
}

export function CardHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-900">{title}</h2>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'dark',
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <Card className="p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">{label}</div>
      <div className={cn('mt-2 text-2xl font-semibold', tone === 'danger' ? 'text-red-600' : tone === 'warning' ? 'text-amber-600' : 'text-neutral-900')}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-neutral-500">{hint}</div>}
    </Card>
  );
}

// ---- States ----

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('animate-spin h-5 w-5 text-neutral-500', className)} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-neutral-500">
      <Spinner />
      {label}
    </div>
  );
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong.';
}

export function ErrorBlock({ err, onRetry }: { err: unknown; onRetry?: () => void }) {
  const api = err instanceof ApiError;
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-sm text-neutral-600">
      <span className="text-red-600">{errorMessage(err)}</span>
      {api && (err as ApiError).status === 403 && (
        <span className="text-xs text-neutral-500">This account does not have administrator access.</span>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyBlock({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1 py-12 text-center">
      <span className="text-sm font-medium text-neutral-700">{title}</span>
      {hint && <span className="text-xs text-neutral-500">{hint}</span>}
    </div>
  );
}

// ---- Table ----

export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th className={cn('border-b border-neutral-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-neutral-500', className)}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn('border-b border-neutral-100 px-4 py-3 text-neutral-800', className)}>{children}</td>;
}

// ---- Pagination ----

export function Pagination({
  page,
  limit,
  total,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (total === 0) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 text-xs text-neutral-600">
      <span>
        Page {page} of {pages} · {total} record{total === 1 ? '' : 's'}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="rounded-md border border-neutral-300 px-3 py-1.5 font-medium disabled:opacity-40 hover:bg-neutral-50"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
          className="rounded-md border border-neutral-300 px-3 py-1.5 font-medium disabled:opacity-40 hover:bg-neutral-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}

// ---- Search input (debounced) ----

export function SearchInput({
  placeholder,
  onSearch,
  className,
}: {
  placeholder: string;
  onSearch: (value: string) => void;
  className?: string;
}) {
  const [value, setValue] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChange = useCallback(
    (v: string) => {
      setValue(v);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => onSearch(v.trim()), 350);
    },
    [onSearch],
  );
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        'w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900',
        className,
      )}
    />
  );
}

// ---- Confirm dialog (used before consequential actions) ----

export function useConfirm() {
  const [state, setState] = useState<{ options: { title: string; message: string; confirmLabel?: string; danger?: boolean }; resolve: (v: boolean) => void } | null>(null);

  const confirm = useCallback(
    (options: { title: string; message: string; confirmLabel?: string; danger?: boolean }) =>
      new Promise<boolean>((resolve) => setState({ options, resolve })),
    [],
  );

  const settle = (result: boolean) => {
    state?.resolve(result);
    setState(null);
  };

  const element = state ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-base font-semibold text-neutral-900">{state.options.title}</h3>
        <p className="mt-2 text-sm text-neutral-600">{state.options.message}</p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => settle(false)} className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => settle(true)}
            className={cn(
              'rounded-md px-4 py-2 text-sm font-medium text-white',
              state.options.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-neutral-900 hover:bg-neutral-800',
            )}
          >
            {state.options.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return { confirm, confirmDialog: element };
}

/**
 * Recovery path for unexpected RENDERING errors: instead of React unmounting
 * the whole tree to a blank white screen, the boundary catches the error,
 * shows what went wrong and offers a retry that remounts the subtree.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; label?: string },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode; label?: string }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="m-4 rounded-lg border border-red-200 bg-red-50 p-6">
          <h3 className="text-sm font-semibold text-red-800">
            {this.props.label ?? 'This section'} could not be displayed
          </h3>
          <p className="mt-1 break-words text-xs text-red-700">
            {this.state.error.message || 'An unexpected error occurred while rendering.'}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="mt-4 rounded-md bg-red-700 px-4 py-2 text-xs font-medium text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
