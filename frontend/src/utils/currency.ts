/**
 * Formats numeric amounts in Indian Rupees (INR) using the en-IN grouping convention (e.g. ₹1,24,999).
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
