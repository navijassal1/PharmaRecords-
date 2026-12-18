/** Mask an Aadhaar number for display: XXXX XXXX 1234 */
export function maskAadhaar(v: string): string {
  const d = v.replace(/\D/g, "");
  return d.length === 12 ? `XXXX XXXX ${d.slice(8)}` : v;
}

export function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 3600 * 1000);
}

export function formatDateTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().replace("T", " ").slice(0, 19);
}
