import { useEffect, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminOrderDetail, InvoiceClassification, InvoiceInput, InvoicePreview, TaxInvoiceRecord, TaxInvoiceSnapshot } from '../types';
import { Card, errorMessage } from '../ui';
import { money, receiptDate, receiptPayment } from './orderReceipt';
import './OrderDocuments.css';

type ClassificationFields = { hsnCode: string; rate: string };
const empty = (): ClassificationFields => ({ hsnCode: '', rate: '' });
const parse = (field: ClassificationFields): InvoiceClassification => {
  if (!/^(?:\d{4}|\d{6}|\d{8})$/.test(field.hsnCode.trim()) ||
      !/^\d{1,3}(?:\.\d{1,2})?$/.test(field.rate) ||
      Number(field.rate) <= 0 || Number(field.rate) > 100)
    throw new Error('Enter an accountant-approved HSN/SAC (4, 6 or 8 digits) and positive GST percentage for each charged line.');
  return { hsnCode: field.hsnCode.trim(), gstRateBps: Math.round(Number(field.rate) * 100) };
};
const btn = 'rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50';
const primary = 'rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50';
const fieldStyle = 'w-full rounded border border-neutral-300 p-2 text-sm';
const rateText = (bps: number) => (bps / 100).toLocaleString('en-IN', { maximumFractionDigits: 3 }) + '%';

function Classification({ label, value, change, disabled }: { label: string; value: ClassificationFields; change: (v: ClassificationFields) => void; disabled: boolean }) {
  return <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,2fr)_1fr_1fr]">
    <strong className="text-sm">{label}</strong>
    <label className="text-xs">HSN / SAC<input className={fieldStyle} inputMode="numeric" maxLength={8} value={value.hsnCode} disabled={disabled} onChange={e => change({ ...value, hsnCode: e.target.value })}/></label>
    <label className="text-xs">GST (%)<input className={fieldStyle} type="number" min={0.01} max={100} step={0.01} value={value.rate} disabled={disabled} onChange={e => change({ ...value, rate: e.target.value })}/></label>
  </div>;
}
function Address({ buyer }: { buyer: TaxInvoiceSnapshot['buyer'] }) {
  return <><strong>{buyer.firstName} {buyer.lastName}</strong><div>{buyer.line1}</div>{buyer.line2 && <div>{buyer.line2}</div>}<div>{buyer.city}, {buyer.state} {buyer.pincode}</div><div>State code: {buyer.stateCode}</div>{buyer.phone && <div>Phone: {buyer.phone}</div>}</>;
}
function InvoiceDocument({ snapshot: s, invoice }: { snapshot: TaxInvoiceSnapshot; invoice?: TaxInvoiceRecord }) {
  const cod = s.payment.mode === 'COD';
  return <article className="kien-invoice">
    <header className="kien-invoice-header"><div><div className="kien-doc-wordmark">KIEN</div><strong>{s.seller.name}</strong></div><div className="kien-doc-right"><h1>{invoice ? 'TAX INVOICE' : 'DRAFT — NOT ISSUED'}</h1><div>{invoice ? 'Original for recipient' : 'Review tax and payment details'}</div></div></header>
    <div className="kien-doc-seller"><div><div className="kien-doc-preline">{s.seller.address}</div><div><strong>GSTIN:</strong> {s.seller.gstin} · {s.seller.state} ({s.seller.stateCode})</div><div>{[s.seller.supportPhone, s.seller.supportEmail, s.seller.website].filter(Boolean).join(' · ')}</div></div><div>
      <div><strong>Invoice no:</strong> {invoice?.invoiceNumber ?? 'Assigned on issue'}</div>
      <div><strong>Invoice date:</strong> {invoice ? receiptDate(invoice.issuedAt) : 'On issue'}</div>
      <div><strong>Order ID:</strong> {s.orderNumber}</div>
      <div><strong>Place of supply:</strong> {s.placeOfSupply.state} ({s.placeOfSupply.stateCode})</div>
      <div><strong>Reverse charge:</strong> No</div>
    </div></div>
    <div className="kien-doc-addresses"><section><h2>BILL TO</h2><div><Address buyer={s.buyer}/><div>Unregistered recipient (B2C)</div></div></section><section><h2>SHIP TO</h2><div><Address buyer={s.buyer}/></div></section></div>
    <div className="kien-doc-summary"><div><span>Order date</span><strong>{receiptDate(s.orderDate)}</strong></div><div><span>Payment method</span><strong>{cod ? 'Partial COD' : 'Prepaid'}</strong></div><div><span>Payment status at issue</span><strong>{s.payment.duePaise > 0 ? 'Advance received' : 'Paid'}</strong></div></div>
    <h2 className="kien-doc-section-title">PRODUCT &amp; CHARGE DETAILS</h2>
    <table className="kien-invoice-items"><thead><tr><th>Description / SKU / variant</th><th>HSN / SAC</th><th>Qty / UQC</th><th>Unit price incl. GST</th><th>Discount</th><th>Taxable value</th><th>GST rate / amount</th><th>Total incl. GST</th></tr></thead>
      <tbody>{s.lines.map((line, index) => <tr key={index}><td><strong>{line.name}</strong>{line.sku && <div>{line.sku}</div>}{line.variant && <div>{line.variant}</div>}</td><td>{line.hsnCode}</td><td>{line.quantity} {line.uqc === 'NOS' ? 'NOS' : ''}</td><td>{money(line.unitPricePaise)}</td><td>{money(line.discountPaise)}</td><td>{money(line.taxablePaise)}</td><td>{rateText(line.gstRateBps)}<div>{money(line.taxPaise)}</div>{s.seller.stateCode !== s.placeOfSupply.stateCode ? <small>IGST {rateText(line.gstRateBps)}: {money(line.igstPaise)}</small> : <small>CGST {rateText(line.gstRateBps / 2)}: {money(line.cgstPaise)}<br/>{['04','26','31','35','38'].includes(s.seller.stateCode) ? 'UTGST' : 'SGST'} {rateText(line.gstRateBps / 2)}: {money(line.sgstPaise + line.utgstPaise)}</small>}</td><td><strong>{money(line.grossPaise)}</strong></td></tr>)}</tbody>
    </table>
    <div className="kien-doc-money-block">
      <div><span>Merchandise subtotal (incl. GST)</span><span>{money(s.subtotalPaise)}</span></div>
      <div><span>Discount</span><span>−{money(s.discountPaise)}</span></div>
      <div><span>Shipping charges</span><span>{money(s.shippingPaise)}</span></div>
      {cod && <div><span>COD charges (incl. GST)</span><span>{money(s.codChargePaise)}</span></div>}
      <div className="kien-doc-tax-rule"><span>Total taxable value</span><span>{money(s.taxablePaise)}</span></div>
      {s.seller.stateCode === s.placeOfSupply.stateCode ? <><div><span>CGST included</span><span>{money(s.cgstPaise)}</span></div><div><span>{['04','26','31','35','38'].includes(s.seller.stateCode) ? 'UTGST' : 'SGST'} included</span><span>{money(s.sgstPaise + s.utgstPaise)}</span></div></> : <div><span>IGST included</span><span>{money(s.igstPaise)}</span></div>}
      <div><span>Total GST included in prices</span><span>{money(s.taxPaise)}</span></div>
      <div className="kien-doc-grand"><span>GRAND TOTAL</span><strong>{money(s.totalPaise)}</strong></div>
      <div><span>{cod ? 'Verified online advance received' : 'Verified online payment received'}</span><span>{money(s.payment.onlinePaise)}</span></div>
      {s.payment.collectedPaise > 0 && <div><span>COD collected</span><span>{money(s.payment.collectedPaise)}</span></div>}
      <div className="kien-doc-due"><span>{cod ? 'BALANCE DUE / COD TO COLLECT' : 'BALANCE DUE'}</span><strong>{money(s.payment.duePaise)}</strong></div>
    </div>
    <section className="kien-doc-policy"><h2>{cod ? 'COD PAYMENT & RETURNS' : 'PREPAID PAYMENT & RETURNS'}</h2>
      <p>{cod ? `The COD charge of ${money(s.codChargePaise)} is included in the total. The online advance of ${money(s.payment.onlinePaise)} is part of the payment, not an additional charge. ${s.payment.duePaise > 0 ? 'Pay only the outstanding balance at delivery.' : 'No balance remains outstanding at issue.'} Eligible refunds account for the amounts collected through each channel; contact support regarding COD refund processing.` : 'Payment was received online. No amount is due to the courier. Approved refunds are processed via the applicable payment channel.'}</p>
      <p>Request eligible returns within {s.returns.windowDays} days of delivery. {s.returns.eligibility || 'Keep the item unused, with original tags and packaging. Returns are subject to inspection.'}</p>
      {s.returns.cancellation && <p>{s.returns.cancellation}</p>}
      <p>Full policy: kiensports.com/returns · Support: {s.seller.supportEmail || s.seller.website}</p>
    </section>
    <div className="kien-doc-sign"><span>Thank you for shopping with KIEN.</span><div>For {s.seller.name}<br/><span className="kien-doc-signline">Authorised signatory</span></div></div>
    <footer>BUILT FOR PERFORMANCE</footer>
  </article>;
}

function CompanionSticker({ order }: { order: AdminOrderDetail }) {
  const s = order.shipments.find(x => x.provider === 'SHIPROCKET')!;
  const p = receiptPayment(order)!;
  const a = order.shippingAddress;
  const name = [a.firstName, a.lastName].filter(x => typeof x === 'string').join(' ');
  return <article className="kien-companion">
    <header><div className="kien-doc-wordmark">KIEN</div><strong>PACKAGE PAYMENT LABEL</strong></header>
    <div className="kien-companion-notice">AFFIX BESIDE ORIGINAL COURIER LABEL</div>
    <section className="kien-companion-payment"><div>{p.cod ? 'PARTIAL COD' : 'PREPAID'}</div><strong>{money(p.duePaise)}</strong><span>{p.cod ? 'AMOUNT TO COLLECT AT DELIVERY' : 'DO NOT COLLECT PAYMENT'}</span></section>
    <section><div className="kien-companion-label">ORDER NUMBER</div><strong>{order.orderNumber}</strong><div>{receiptDate(order.placedAt ?? order.createdAt)}</div></section>
    <section><div className="kien-companion-label">AWB / TRACKING</div><strong>{s.shiprocketAwbCode}</strong><div>{s.shiprocketCourierName || s.carrier}</div></section>
    <section><div className="kien-companion-label">DELIVER TO</div><strong>{name}</strong><div>{String(a.city ?? '')}, {String(a.state ?? '')} {String(a.pincode ?? '')}</div></section>
    {p.cod && <section className="kien-companion-breakdown"><div><span>Order total</span><strong>{money(order.totalPaise)}</strong></div><div><span>COD charges included</span><strong>{money(p.codChargePaise)}</strong></div><div><span>Advance paid online</span><strong>{money(p.onlinePaise)}</strong></div></section>}
    {s.packageVerifiedAt && <section><div className="kien-companion-label">VERIFIED PACKAGE</div><strong>{s.weightGrams == null ? 'Weight unavailable' : `${s.weightGrams / 1000} kg`}</strong>{s.lengthCm != null && s.widthCm != null && s.heightCm != null && <div>{s.lengthCm} × {s.widthCm} × {s.heightCm} cm</div>}</section>}
    <footer>KIEN SPORTS PRIVATE LIMITED · kiensports.com</footer>
  </article>;
}

export function OrderDocuments({ order, reload }: { order: AdminOrderDetail; reload: () => void }) {
  const [invoice, setInvoice] = useState<TaxInvoiceRecord | null>(order.taxInvoice ?? null);
  const [form, setForm] = useState<Record<string, ClassificationFields>>(() => Object.fromEntries(order.items.map(item => [item.id, { hsnCode: item.hsnCode ?? '', rate: item.gstRateBps == null ? '' : String(item.gstRateBps / 100) }])));
  const [shipping, setShipping] = useState(empty);
  const [codCharge, setCodCharge] = useState(empty);
  const [confirmed, setConfirmed] = useState(false);
  const [firstSequence, setFirstSequence] = useState('');
  const [preview, setPreview] = useState<InvoicePreview | null>(null);
  const [previewInput, setPreviewInput] = useState<InvoiceInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [printing, setPrinting] = useState<'invoice' | 'sticker' | null>(null);
  useEffect(() => { if (order.taxInvoice) setInvoice(order.taxInvoice); }, [order.taxInvoice]);
  useEffect(() => { const done = () => setPrinting(null); window.addEventListener('afterprint', done); return () => window.removeEventListener('afterprint', done); }, []);
  const print = (doc: 'invoice' | 'sticker') => { flushSync(() => setPrinting(doc)); window.print(); };
  const change = () => { setPreview(null); setPreviewInput(null); setErr(''); };
  const payment = receiptPayment(order);
  const shipment = order.shipments.find(s => s.provider === 'SHIPROCKET');
  const label = shipment?.shiprocketLabelUrl?.startsWith('https://') ? shipment.shiprocketLabelUrl : null;
  const canSticker = Boolean(label && shipment?.shiprocketAwbCode && payment && ['CONFIRMED','PROCESSING','SHIPPED'].includes(order.status) && (!payment.cod || order.paymentStatus === 'COD_PENDING'));
  const previewInvoice = async () => {
    if (busy) return;
    setErr(''); setBusy(true); setPreview(null); setPreviewInput(null);
    try {
      if (!confirmed) throw new Error('Confirm the invoice assumptions and tax classification first.');
      const input: InvoiceInput = { items: order.items.map(i => ({ itemId: i.id, ...parse(form[i.id] ?? empty()) })), confirmed: true };
      if (order.shippingPaise > 0) input.shipping = parse(shipping);
      if ((order.codChargePaise ?? 0) > 0) input.codCharge = parse(codCharge);
      if (firstSequence.trim()) {
        if (!/^\d{1,5}$/.test(firstSequence) || Number(firstSequence) < 1) throw new Error('First unused invoice sequence must be between 1 and 99999.');
        input.firstSequence = Number(firstSequence);
      }
      const draft = await adminApi.orders.previewInvoice(order.orderNumber, input);
      setPreview(draft); setPreviewInput(input);
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };
  const issue = async () => {
    if (busy || !preview || !previewInput) return;
    if (!window.confirm('Issue the permanent GST tax invoice? Verify the seller details, classification, payment and totals. An issued invoice cannot be edited here.')) return;
    setBusy(true); setErr('');
    try {
      const saved = await adminApi.orders.issueInvoice(order.orderNumber, { ...previewInput, previewHash: preview.previewHash });
      setInvoice(saved); setPreview(null); setPreviewInput(null); reload();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };
  return <Card className="print:hidden"><div className="space-y-4 p-4">
    <h2 className="font-semibold">Invoice & shipping documents</h2>
    {err && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{err}</p>}
    <div className="flex flex-wrap gap-2">
      {invoice && <button className={primary} onClick={() => print('invoice')}>Print tax invoice (A4)</button>}
      {label && <a href={label} target="_blank" rel="noreferrer" className={btn}>Open original Shiprocket label</a>}
      <button className={btn} disabled={!canSticker} onClick={() => print('sticker')}>Print KIEN sticker (4 × 6 in)</button>
    </div>
    {canSticker && payment?.cod && <p className="text-xs text-amber-800">Before dispatch, verify the original courier label and Shiprocket order both show {money(payment.duePaise)} collectible. Never use this sticker to override the courier’s amount.</p>}
    {!canSticker && <p className="text-xs text-neutral-500">The companion sticker becomes available when a courier AWB and original shipping label exist for a verified, dispatchable order. Always attach the original label too.</p>}
    {invoice ? <p className="text-sm text-neutral-600">Issued invoice <strong>{invoice.invoiceNumber}</strong> · {receiptDate(invoice.issuedAt)}. Reprints use the original saved tax and payment snapshot, not current order settings. Handle later refunds or corrections through accounting credit/debit notes.</p> : !payment ? <p className="text-sm text-neutral-600">Issuance requires a confirmed, reconciled payment and an active order. Refunded or cancelled orders cannot issue a new invoice.</p> :
      <div className="space-y-3 border-t pt-4"><h3 className="font-medium">Issue GST tax invoice</h3>
        <p className="text-xs text-neutral-600">Configure company name, registered address and GSTIN in <Link className="underline" to="/studio/settings">Settings → General</Link>. Product tax defaults are captured when the order is placed; verify the applicable rates below. No tax is added to the original amount paid.</p>
        {order.items.map(item => <Classification key={item.id} label={item.productName + ' · ' + item.sku} value={form[item.id] ?? empty()} disabled={busy} change={v => { change(); setForm(old => ({ ...old, [item.id]: v })); }}/>)}
        {order.shippingPaise > 0 && <Classification label="Shipping charges" value={shipping} disabled={busy} change={v => { change(); setShipping(v); }}/>}
        {(order.codChargePaise ?? 0) > 0 && <Classification label="COD charges" value={codCharge} disabled={busy} change={v => { change(); setCodCharge(v); }}/>}
        <label className="block text-xs">First unused sequence in the KIEN financial-year series (required for first invoice of the year)
          <input className={fieldStyle} type="number" min={1} max={99999} step={1} placeholder="Confirm with accounting" value={firstSequence} disabled={busy} onChange={e => { change(); setFirstSequence(e.target.value); }}/>
          <span className="text-neutral-500">The backend assigns later numbers automatically: KIEN/YYZZ/00001. Do not reuse an existing accounting series number.</span>
        </label>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e => { change(); setConfirmed(e.target.checked); }}/><span>I confirm this is a domestic taxable B2C sale with GST-inclusive pricing, matching billing/delivery details and no cess, reverse charge, or previously issued invoice. The HSN/SAC and rates (including any fees) are accountant-approved.</span></label>
        <button className={btn} disabled={busy || !confirmed} onClick={() => void previewInvoice()}>{busy ? 'Working…' : 'Preview tax invoice'}</button>
        {preview && <><div className="overflow-auto border bg-white p-3"><InvoiceDocument snapshot={preview.snapshot}/></div><button className={primary} disabled={busy} onClick={() => void issue()}>Issue permanent invoice</button></>}
      </div>}
    {printing && createPortal(<div className="kien-document-print">
      <style media="print">{printing === 'sticker' ? '@page { size: 4in 6in; margin: 4mm; }' : '@page { size: A4; margin: 12mm; }'}</style>
      {printing === 'invoice' && invoice && <InvoiceDocument snapshot={invoice.snapshot} invoice={invoice}/>}
      {printing === 'sticker' && canSticker && <CompanionSticker order={order}/>}
    </div>, document.body)}
  </div></Card>;
}
