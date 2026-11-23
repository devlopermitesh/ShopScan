import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("CSV export encoding", () => {
  it("keeps numbers numeric and escapes spreadsheet formula triggers in text", () => {
    expect(csvCell(-2)).toBe('"-2"');
    expect(csvCell(12)).toBe('"12"');
    expect(csvCell("=SUM(A1:A2)")).toBe('"\'=SUM(A1:A2)"');
    expect(csvCell("+cmd")).toBe(`"'+cmd"`);
    expect(csvCell("@SUM(A1)")).toBe('"\'@SUM(A1)"');
    expect(csvCell(" leading")).toBe('" leading"');
  });

  it("doubles embedded quotes and writes CRLF rows", () => {
    const output = toCsv(
      [
        { store: 'DEMO "North"', scans: 3 },
        { store: "=HYPERLINK(1)", scans: 0 },
      ],
      [
        { key: "store", label: "Store" },
        { key: "scans", label: "Human scans" },
      ],
    );

    expect(output).toBe(
      '"Store","Human scans"\r\n"DEMO ""North""","3"\r\n"\'=HYPERLINK(1)","0"\r\n',
    );
  });
});
