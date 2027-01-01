export function formatCurrency(amount: number, decimals = 0): string {
  if (decimals > 0) {
    return `₹${amount.toFixed(decimals)}`;
  }
  if (Math.abs(amount) >= 1000) {
    return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: decimals })}`;
  }
  return `₹${amount.toFixed(decimals)}`;
}

export function formatDate(date: Date): string {
  const d = date.getDate().toString().padStart(2, "0");
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function formatDateShort(date: Date): string {
  const d = date.getDate().toString().padStart(2, "0");
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  return `${d}/${m}`;
}
