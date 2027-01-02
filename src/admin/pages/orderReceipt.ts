import type { AdminOrderRecord } from '../types';

export type ReceiptPayment = {
  cod: boolean;
  codChargePaise: number;
  onlinePaise: number;
  collectedPaise: number;
  duePaise: number;
};

// The amounts are immutable order totals, not current checkout settings.
// Refuse to issue a payment receipt for unpaid, refunded, cancelled or
// inconsistent records. "Deposit planned" is not equivalent to "paid".
export function receiptPayment(order: AdminOrderRecord): ReceiptPayment | null {
  if (!['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status)) return null;
  if (!order.items.length || order.totalPaise <= 0) return null;
  const cod = order.paymentMode === 'COD';
  const codChargePaise = order.codChargePaise ?? (cod ? NaN : 0);
  const values = [order.subtotalPaise, order.discountPaise, order.shippingPaise, order.taxPaise, order.totalPaise, codChargePaise];
  if (values.some(n => !Number.isSafeInteger(n) || n < 0)) return null;
  if (order.subtotalPaise - order.discountPaise + order.shippingPaise + order.taxPaise + codChargePaise !== order.totalPaise) return null;
  if ((!cod && codChargePaise !== 0) || (order.paymentMode !== 'COD' && order.paymentMode !== 'PREPAID')) return null;
  if (order.items.reduce((sum, item) => sum + item.lineTotalPaise, 0) !== order.subtotalPaise) return null;

  const captured = order.payments.filter(p => p.status === 'CAPTURED' && Boolean(p.webhookVerifiedAt));
  const onlinePaise = captured
    .filter(p => p.purpose === (cod ? 'COD_DEPOSIT' : 'ORDER_PAYMENT'))
    .reduce((sum, p) => sum + p.amountPaise, 0);
  if (!cod) {
    return order.paymentStatus === 'PAID' && onlinePaise === order.totalPaise
      ? { cod, codChargePaise, onlinePaise, collectedPaise: 0, duePaise: 0 }
      : null;
  }
  const deposit = order.codDepositPaise;
  const balance = order.codBalancePaise;
  if (typeof deposit !== 'number' || typeof balance !== 'number' ||
      !Number.isSafeInteger(deposit) || !Number.isSafeInteger(balance) ||
      deposit <= 0 || balance < 0 || deposit + balance !== order.totalPaise ||
      onlinePaise !== deposit) return null;
  if (order.paymentStatus === 'COD_PENDING') {
    return { cod, codChargePaise, onlinePaise, collectedPaise: 0, duePaise: balance };
  }
  // PAID is set by the verified COD collection workflow, not by the UI.
  if (order.paymentStatus === 'PAID') {
    return { cod, codChargePaise, onlinePaise, collectedPaise: balance, duePaise: 0 };
  }
  return null;
}

export function money(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function receiptDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));
}
