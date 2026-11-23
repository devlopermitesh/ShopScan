import { describe, expect, it } from "vitest";
import { istBusinessDate } from "./business-date";

describe("Asia/Kolkata business date", () => {
  it("keeps the same IST calendar day before 5:30 UTC", () => {
    expect(istBusinessDate(new Date("2026-01-01T18:29:59.000Z"))).toEqual(
      new Date(Date.UTC(2026, 0, 1)),
    );
  });

  it("rolls to the next IST day at 5:30 UTC", () => {
    expect(istBusinessDate(new Date("2026-01-01T18:30:00.000Z"))).toEqual(
      new Date(Date.UTC(2026, 0, 2)),
    );
  });

  it("rolls back for scans just after IST midnight", () => {
    expect(istBusinessDate(new Date("2025-12-31T19:00:00.000Z"))).toEqual(
      new Date(Date.UTC(2026, 0, 1)),
    );
  });
});
