import { describe, expect, it } from "vitest";
import {
  addBusinessDays,
  businessDayCount,
  isIsoDate,
  previousBusinessRange,
  rangeToUtcInstants,
  resolveBusinessRange,
  todayBusinessDate,
} from "./date-range";

describe("Asia/Kolkata business-date ranges", () => {
  const now = new Date("2026-11-23T10:00:00.000Z");

  it("rolls the business date over at 18:30 UTC", () => {
    expect(todayBusinessDate(new Date("2026-11-23T18:29:59.999Z"))).toBe("2026-11-23");
    expect(todayBusinessDate(new Date("2026-11-23T18:30:00.000Z"))).toBe("2026-11-24");
  });

  it("resolves presets to half-open IST date ranges", () => {
    expect(resolveBusinessRange({ range: "today" }, now)).toEqual({
      from: "2026-11-23",
      to: "2026-11-24",
    });
    expect(resolveBusinessRange({ range: "7d" }, now)).toEqual({
      from: "2026-11-17",
      to: "2026-11-24",
    });
    expect(resolveBusinessRange({ range: "30d" }, now)).toEqual({
      from: "2026-10-25",
      to: "2026-11-24",
    });
    expect(businessDayCount(resolveBusinessRange({ range: "30d" }, now))).toBe(30);
  });

  it("uses custom dates verbatim and rejects invalid calendar dates", () => {
    expect(
      resolveBusinessRange({ range: "custom", from: "2026-11-01", to: "2026-11-08" }, now),
    ).toEqual({ from: "2026-11-01", to: "2026-11-08" });
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-2-03")).toBe(false);
  });

  it("maps IST dates to half-open UTC instants", () => {
    expect(rangeToUtcInstants({ from: "2026-11-23", to: "2026-11-24" })).toEqual({
      from: new Date("2026-11-22T18:30:00.000Z"),
      to: new Date("2026-11-23T18:30:00.000Z"),
    });
  });

  it("shifts the comparison window back by exactly the range length", () => {
    expect(previousBusinessRange({ from: "2026-11-17", to: "2026-11-24" })).toEqual({
      from: "2026-11-10",
      to: "2026-11-17",
    });
    expect(addBusinessDays("2026-01-01", -1)).toBe("2025-12-31");
  });
});
