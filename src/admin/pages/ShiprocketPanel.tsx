import { useState } from 'react';
import { adminApi } from '../../services/adminApi';
import type { AdminOrderDetail } from '../types';
import { Card, errorMessage, formatINR, useConfirm } from '../ui';

type Quote = { id: number; name: string; rate: number | null; etd: string | null };
const actionStyle = 'rounded-md bg-neutral-900 px-3 py-2 text-xs font-medium text-white disabled:opacity-50';
export function ShiprocketPanel({ order, reload }: { order: AdminOrderDetail; reload: () => void }) {
  const shipment = order.shipments.find(s => s.provider === 'SHIPROCKET');
  const [pack, setPack] = useState({ packagingWeightGrams: String(shipment?.packagingWeightGrams ?? ''), lengthCm: String(shipment?.lengthCm ?? ''), widthCm: String(shipment?.widthCm ?? ''), heightCm: String(shipment?.heightCm ?? '') });
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { confirm, confirmDialog } = useConfirm();
  const eligible = ['CONFIRMED', 'PROCESSING'].includes(order.status) && ['PAID', 'COD_PENDING'].includes(order.paymentStatus);
  const locked = ['IN_PROGRESS', 'UNKNOWN'].includes(shipment?.shiprocketActionStatus ?? '') || ['IN_PROGRESS','UNKNOWN','FAILED'].includes(shipment?.shiprocketCreateStatus ?? '');
  const created = shipment?.shiprocketCreateStatus === 'CREATED';
  const pickupBooked = Boolean(shipment?.shiprocketPickupRequestedAt || shipment?.shiprocketPickupScheduledAt);
  const act = async (task: () => Promise<unknown>, message?: string, title = 'Confirm shipment action?') => {
    if (busy) return;
    if (message && !await confirm({ title, message, confirmLabel: 'Continue' })) return;
    setBusy(true); setError('');
    try { await task(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); reload(); }
  };
  const fetchQuotes = async () => {
    if (!shipment || busy) return;
    setBusy(true); setError(''); setQuotes(null); setSelected('');
    try { setQuotes(await adminApi.shipments.quotes(shipment.id)); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  };
  const selectedQuote = quotes?.find(q => String(q.id) === selected);
  if (!eligible && !shipment) return null;
  return (
    <Card>
      {confirmDialog}
      <div className="p-4 space-y-4">
        <h2 className="font-semibold">Shiprocket fulfilment</h2>
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {!shipment && eligible && <button className={actionStyle} disabled={busy || order.shipments.some(s => s.provider || s.carrier || s.trackingNumber)} onClick={() => void act(() => adminApi.shipments.prepare(order.orderNumber))}>Prepare shipment</button>}
        {shipment && <>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            <div><dt className="text-neutral-500">External order</dt><dd>{shipment.shiprocketOrderId ?? 'Not created'}</dd></div>
            <div><dt className="text-neutral-500">AWB</dt><dd>{shipment.shiprocketAwbCode ?? 'Not assigned'}</dd></div>
            <div><dt className="text-neutral-500">Carrier</dt><dd>{shipment.shiprocketCourierName ?? 'Not assigned'}</dd></div>
            <div><dt className="text-neutral-500">Product weight</dt><dd>{shipment.productWeightGrams ?? '—'} g</dd></div>
            <div><dt className="text-neutral-500">Packed weight</dt><dd>{shipment.weightGrams ?? '—'} g</dd></div>
            <div><dt className="text-neutral-500">Pickup</dt><dd>{pickupBooked ? 'Confirmed' : 'Not booked'}</dd></div>
          </dl>
          {locked && <p role="alert" className="text-sm bg-amber-50 p-3 text-amber-900">Provider outcome requires reconciliation. Do not repeat the operation. Review shipment {shipment.shiprocketReference ?? shipment.shiprocketOrderId ?? shipment.id} in Shiprocket. {shipment.shiprocketActionError}</p>}
          {!created && !locked && eligible && (
            <form className="space-y-3" onSubmit={e => {
              e.preventDefault(); setQuotes(null); setSelected('');
              void act(() => adminApi.shipments.pack(shipment.id, { packagingWeightGrams: Number(pack.packagingWeightGrams), lengthCm: Number(pack.lengthCm), widthCm: Number(pack.widthCm), heightCm: Number(pack.heightCm) }));
            }}>
              <p className="text-sm text-neutral-600">Enter the actual package measurements, including packaging weight.</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {([['packagingWeightGrams','Packaging (g)'],['lengthCm','Length (cm)'],['widthCm','Width (cm)'],['heightCm','Height (cm)']] as const).map(([key,label]) => <label key={key} className="text-xs">{label}<input className="mt-1 border rounded w-full p-2" type="number" step={key === 'packagingWeightGrams' ? 1 : 0.01} min={key === 'packagingWeightGrams' ? 0 : 0.01} max={key === 'packagingWeightGrams' ? 100000 : 1000} required value={pack[key]} onChange={e => setPack(p => ({ ...p, [key]: e.target.value }))} /></label>)}
              </div>
              <button type="submit" className={actionStyle} disabled={busy}>{shipment.packageVerifiedAt ? 'Update packed measurements' : 'Verify packed measurements'}</button>
            </form>
          )}
          {eligible && !locked && shipment.packageVerifiedAt && !shipment.shiprocketAwbCode && <>
            <button className="border rounded px-3 py-2 text-xs" disabled={busy} onClick={() => void fetchQuotes()}>Check courier rates</button>
            {quotes && (quotes.length ? <label className="block text-sm">Courier quote <select value={selected} onChange={e => setSelected(e.target.value)} className="ml-2 border p-2 rounded max-w-full"><option value="">Select courier</option>{quotes.map(q => <option key={q.id} value={String(q.id)} disabled={q.rate === null}>{q.name} — {formatINR(q.rate)} {q.etd ? ' · ' + q.etd : ''}</option>)}</select></label> : <p className="text-sm text-red-700">No serviceable couriers for this package.</p>)}
            {!created && <button className={actionStyle} disabled={busy || !selectedQuote} onClick={() => void act(() => adminApi.shipments.create(order.orderNumber), 'Create the external order in Shiprocket. This does not assign an AWB or book pickup.')}>Create Shiprocket order</button>}
            {created && <button className={actionStyle} disabled={busy || !selectedQuote || selectedQuote.rate === null} onClick={() => selectedQuote && void act(() => adminApi.shipments.action(shipment.id, { action: 'AWB', courierId: selectedQuote.id }), `Assign ${selectedQuote.name} at the quoted rate ${formatINR(selectedQuote.rate)}. Shiprocket may charge your wallet; final rate is determined by the provider.`)}>Assign AWB</button>}
          </>}
          {eligible && !locked && created && shipment.shiprocketAwbCode && <div className="flex flex-wrap gap-2">
            {!pickupBooked && <button disabled={busy} className={actionStyle} onClick={() => void act(() => adminApi.shipments.action(shipment.id, { action: 'PICKUP' }), 'Book a real courier pickup at the configured Shiprocket pickup address.')}>Request pickup</button>}
            {!shipment.shiprocketLabelUrl && <button disabled={busy} className={actionStyle} onClick={() => void act(() => adminApi.shipments.action(shipment.id, { action: 'LABEL' }))}>Generate original shipping label</button>}
            {pickupBooked && !shipment.shiprocketManifestUrl && <button disabled={busy} className={actionStyle} onClick={() => void act(() => adminApi.shipments.action(shipment.id, { action: 'MANIFEST' }))}>Generate manifest</button>}
          </div>}
          <div className="flex gap-4 text-sm">
            {shipment.shiprocketLabelUrl?.startsWith('https://') && <a className="underline" href={shipment.shiprocketLabelUrl} target="_blank" rel="noreferrer">Open original shipping label</a>}
            {shipment.shiprocketManifestUrl?.startsWith('https://') && <a className="underline" href={shipment.shiprocketManifestUrl} target="_blank" rel="noreferrer">Manifest</a>}
          </div>
          {order.paymentMode === 'COD' && <p className="text-xs text-neutral-600">COD deposit: {formatINR((order.codDepositPaise ?? 0) / 100)} · Remaining collectible: {formatINR((order.codBalancePaise ?? 0) / 100)}. Verify the same collectible amount in Shiprocket before dispatch; partial COD is disabled by default.</p>}
        </>}
      </div>
    </Card>
  );
}
