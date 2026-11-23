const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Half-open `[from, to)` range of Asia/Kolkata business dates, both `YYYY-MM-DD`. */
export interface BusinessDateRange {
  from: string;
  to: string;
}

export type DateRangePreset = "today" | "7d" | "30d" | "custom";

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** The IST business date containing the given UTC instant. */
export function todayBusinessDate(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  return shifted.toISOString().slice(0, 10);
}

export function addBusinessDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00.000Z`);
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function businessDayCount(range: BusinessDateRange): number {
  const from = new Date(`${range.from}T00:00:00.000Z`).getTime();
  const to = new Date(`${range.to}T00:00:00.000Z`).getTime();
  return Math.round((to - from) / DAY_MS);
}

export function resolveBusinessRange(
  input: { range: DateRangePreset; from?: string; to?: string },
  now: Date = new Date(),
): BusinessDateRange {
  const today = todayBusinessDate(now);

  switch (input.range) {
    case "today":
      return { from: today, to: addBusinessDays(today, 1) };
    case "7d":
      return { from: addBusinessDays(today, -6), to: addBusinessDays(today, 1) };
    case "30d":
      return { from: addBusinessDays(today, -29), to: addBusinessDays(today, 1) };
    case "custom":
      if (!input.from || !input.to) {
        throw new Error("Custom ranges require from and to dates");
      }
      return { from: input.from, to: input.to };
  }
}

export function previousBusinessRange(range: BusinessDateRange): BusinessDateRange {
  const days = businessDayCount(range);
  return {
    from: addBusinessDays(range.from, -days),
    to: addBusinessDays(range.to, -days),
  };
}

/** Convert an IST business-date range into the matching half-open UTC instant range. */
export function rangeToUtcInstants(range: BusinessDateRange): { from: Date; to: Date } {
  return {
    from: new Date(new Date(`${range.from}T00:00:00.000Z`).getTime() - IST_OFFSET_MS),
    to: new Date(new Date(`${range.to}T00:00:00.000Z`).getTime() - IST_OFFSET_MS),
  };
}

/** UTC-midnight `Date` expected by Prisma's `@db.Date` fields. */
export function dateOnly(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}
