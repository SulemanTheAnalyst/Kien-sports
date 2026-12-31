import {useEffect, useState} from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminReturnRecord } from '../types';
import { Badge, Card, EmptyBlock, ErrorBlock, LoadingBlock, StatusBadge, Table, Td, Th, cn, errorMessage, formatINR, formatDate, useConfirm } from '../ui';

const RETURN_FILTERS = ['ALL', 'REQUESTED', 'APPROVED', 'RECEIVED', 'INSPECTED', 'REFUND_PENDING', 'REJECTED', 'COMPLETED'] as const;

/** Permitted next states per the backend return workflow. */
const NEXT: Record<string, string[]> = {
  REQUESTED: ['APPROVED', 'REJECTED'],
  APPROVED: ['RECEIVED'],
  RECEIVED: ['INSPECTED'],
  INSPECTED: [],
  REFUND_PENDING: [],
  REJECTED: [],
  COMPLETED: [],
};

export function AdminReturnsPage() {
  const [items, setItems] = useState<AdminReturnRecord[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<(typeof RETURN_FILTERS)[number]>('REQUESTED');
  const [actionError, setActionError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [refundForm, setRefundForm] = useState<{ row: AdminReturnRecord; kind: 'manual' | 'attach' } | null>(null);
  const [reference, setReference] = useState('');
  const [method, setMethod] = useState<'UPI' | 'BANK_TRANSFER'>('UPI');
  type RefundAction = Parameters<typeof adminApi.returns.refund>[1];
  const refundAction = async (rr: AdminReturnRecord, action: RefundAction, body?: Parameters<typeof adminApi.returns.refund>[2]) => {
    if (busy) return;
    const messages: Record<RefundAction, string> = {
      prepare: 'Calculate and reserve the refund legs. No money will be moved.',
      'gateway/process': 'This requests a real online refund of ' + formatINR((rr.paymentRefund?.amountPaise ?? 0) / 100) + ' to the original payment method.',
      'gateway/reconcile': 'Check the existing refund with the payment provider. No new refund will be issued.',
      'gateway/attach-provider-id': 'Link an existing provider refund for reconciliation. Verify its payment and amount first.',
      'manual/confirm': 'Confirm only after you have already transferred ' + formatINR((rr.manualRefund?.amountPaise ?? 0) / 100) + ' to the customer. This does not transfer money.',
    };
    if (!await confirm({ title: 'Confirm refund action?', message: messages[action], confirmLabel: 'Confirm', danger: action === 'gateway/process' || action === 'manual/confirm' })) return;
    setBusy(true); setActionError(null); setNotice('');
    try {
      const result = await adminApi.returns.refund(rr.id, action, body);
      setNotice('Refund operation: ' + result.status.replaceAll('_', ' '));
      setRefundForm(null);
      load();
    } catch (err) { setActionError(errorMessage(err)); }
    finally { setBusy(false); }
  };
  const openRefundForm = (row: AdminReturnRecord, kind: 'manual' | 'attach') => {
    setReference(''); setMethod('UPI'); setRefundForm({ row, kind }); setActionError(null);
  };

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.returns
      .list({ status: statusFilter === 'ALL' ? undefined : statusFilter }, signal)
      .then(setItems)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [statusFilter]);

  const applyStatus = async (rr: AdminReturnRecord, next: string) => {
    const ok = await confirm({
      title: `Set return to ${next}?`,
      message:
        next === 'REJECTED'
            ? 'Rejecting this request closes it. The decision is recorded on the return.'
            : 'The return status will be updated and recorded.',
      confirmLabel: 'Update return',
      danger: next === 'REJECTED',
    });
    if (!ok) return;
    setActionError(null); setBusy(true);
    try {
      await adminApi.returns.update(rr.id, { status: next });
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Returns & Refunds</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Approve, receive and inspect the item, prepare the refund, then settle each refund leg. A return completes only after its required refunds settle.
        </p>
      </div>

      {notice && <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {refundForm && (
        <Card>
          <form className="p-4 space-y-3" onSubmit={e => { e.preventDefault(); const { row, kind } = refundForm; void refundAction(row, kind === 'manual' ? 'manual/confirm' : 'gateway/attach-provider-id', kind === 'manual' ? { method, transactionReference: reference.trim() } : { providerRefundId: reference.trim() }); }}>
            <h2 className="font-semibold">{refundForm.kind === 'manual' ? 'Confirm completed manual transfer' : 'Reconcile existing provider refund'}</h2>
            <p className="text-sm text-neutral-600">Order {refundForm.row.order.orderNumber}. Do not create a second refund.</p>
            {refundForm.kind === 'manual' && <label className="block text-sm">Payment method <select value={method} onChange={e => setMethod(e.target.value as typeof method)} className="ml-2 border p-2"><option>UPI</option><option>BANK_TRANSFER</option></select></label>}
            <label className="block text-sm">{refundForm.kind === 'manual' ? 'Completed transfer reference' : 'Existing provider refund ID'} <input required minLength={refundForm.kind === 'manual' ? 3 : 6} maxLength={128} value={reference} onChange={e => setReference(e.target.value)} className="block w-full border p-2" /></label>
            <div className="flex gap-2"><button disabled={busy} className="bg-neutral-900 text-white rounded px-3 py-2 text-sm">Continue</button><button disabled={busy} type="button" className="border rounded px-3 py-2 text-sm" onClick={() => setRefundForm(null)}>Cancel</button></div>
          </form>
        </Card>
      )}
      <Card>
        <div className="flex flex-wrap gap-1 border-b border-neutral-200 p-4">
          {RETURN_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium',
                statusFilter === s ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
              )}
            >
              {s === 'ALL' ? 'All' : s}
            </button>
          ))}
        </div>
        {actionError && <div className="mx-4 mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</div>}
        {loading && !items ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => load()} />
        ) : !items || items.length === 0 ? (
          <EmptyBlock title="No return requests" hint="Customers can request returns after delivery." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Return</Th>
                <Th>Order</Th>
                <Th>Item</Th>
                <Th>Reason</Th>
                <Th className="text-right">Refund</Th>
                <Th>Status</Th>
                <Th>Refund records</Th>
                <Th>Next step</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((rr) => {
                const item = rr.order.items.find((i) => i.id === rr.orderItemId);
                const next = NEXT[rr.status] ?? [];
                return (
                  <tr key={rr.id} className="hover:bg-neutral-50">
                    <Td>
                      <span className="text-xs text-neutral-500">Requested</span>
                      <div>{formatDate(rr.createdAt)}</div>
                    </Td>
                    <Td>
                      <Link to={`/studio/orders/${encodeURIComponent(rr.order.orderNumber)}`} className="font-medium text-neutral-900 hover:underline">
                        {rr.order.orderNumber}
                      </Link>
                    </Td>
                    <Td>
                      {item ? (
                        <>
                          {item.productName}
                          <div className="text-xs text-neutral-500">{item.sku} · {item.colorName} · return qty {rr.quantity} of {item.quantity}</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td className="max-w-xs"><span className="line-clamp-2">{rr.reason}</span></Td>
                    <Td className="text-right font-medium">{formatINR(rr.refundAmountPaise / 100)}</Td>
                    <Td><StatusBadge status={rr.status} /></Td>
                    <Td>
                      {rr.paymentRefund && <div className="text-xs">Online · {formatINR(rr.paymentRefund.amountPaise / 100)} · <Badge tone={rr.paymentRefund.status === 'PROCESSED' ? 'success' : 'warning'}>{rr.paymentRefund.status}</Badge>{rr.paymentRefund.providerRefundId && <div>{rr.paymentRefund.providerRefundId}</div>}{rr.paymentRefund.errorMessage && <div className="text-red-700">{rr.paymentRefund.errorMessage}</div>}</div>}
                      {rr.manualRefund && <div className="text-xs">Manual · {formatINR(rr.manualRefund.amountPaise / 100)} · <Badge tone={rr.manualRefund.status === 'PROCESSED' ? 'success' : 'warning'}>{rr.manualRefund.status}</Badge>{rr.manualRefund.transactionReference && <div>{rr.manualRefund.transactionReference}</div>}</div>}
                      {!rr.paymentRefund && !rr.manualRefund && (rr.refunds.length ? rr.refunds.map(r => <div key={r.id} className="text-xs">{formatINR(r.amountPaise / 100)} · {r.status}</div>) : <span className="text-xs text-neutral-500">None yet</span>)}
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {next.map(n => <button key={n} disabled={busy} type="button" onClick={() => void applyStatus(rr, n)} className={cn('rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50', n === 'REJECTED' ? 'border border-red-200 text-red-700' : 'bg-neutral-900 text-white')}>{n}</button>)}
                        {rr.status === 'INSPECTED' && <button disabled={busy} onClick={() => void refundAction(rr, 'prepare')} className="bg-neutral-900 text-white rounded px-3 py-1.5 text-xs">Prepare refund</button>}
                        {rr.status === 'REFUND_PENDING' && <>
                          {rr.paymentRefund?.status === 'INITIATED' && <button disabled={busy} onClick={() => void refundAction(rr, 'gateway/process')} className="bg-neutral-900 text-white rounded px-3 py-1.5 text-xs">Issue online refund</button>}
                          {rr.paymentRefund && ['PROCESSING', 'PENDING', 'UNKNOWN'].includes(rr.paymentRefund.status) && (rr.paymentRefund.providerRefundId ? <button disabled={busy} onClick={() => void refundAction(rr, 'gateway/reconcile')} className="border rounded px-3 py-1.5 text-xs">Reconcile</button> : <button disabled={busy} onClick={() => openRefundForm(rr, 'attach')} className="border rounded px-3 py-1.5 text-xs">Attach existing refund ID</button>)}
                          {rr.paymentRefund?.status === 'FAILED' && <span className="text-xs text-red-700">Provider failure — review before retry</span>}
                          {rr.manualRefund?.status === 'INITIATED' && <button disabled={busy} onClick={() => openRefundForm(rr, 'manual')} className="border rounded px-3 py-1.5 text-xs">Record manual transfer</button>}
                        </>}
                        {['COMPLETED', 'REJECTED'].includes(rr.status) && <span className="text-xs text-neutral-400">Closed</span>}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
