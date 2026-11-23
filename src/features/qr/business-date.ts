const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

/**
 * Store `Scan.scannedAt` in UTC but roll up by Asia/Kolkata business day.
 * Returned Date is a UTC-midnight date-only value suitable for `@db.Date`.
 */
export function istBusinessDate(scannedAt: Date): Date {
  const shifted = new Date(scannedAt.getTime() + IST_OFFSET_MS);
  return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
}
