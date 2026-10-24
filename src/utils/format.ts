/** Whole-rupee INR formatting used across the storefront.
 *  Prices always come from the API; this only formats them. */
export function formatINR(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}
