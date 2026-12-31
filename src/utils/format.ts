/** Precise INR formatting used across the storefront.
 *  Prices always come from the API; this only formats them. */
export function formatINR(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(price);
}
