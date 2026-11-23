export type CsvValue = string | number | null | undefined;

export interface CsvColumn {
  key: string;
  label: string;
}

/**
 * Spreadsheet-safe cell encoding. Numeric values stay numeric; text beginning with
 * a formula trigger is prefixed with an apostrophe before quoting (doc 13).
 */
export function csvCell(value: CsvValue): string {
  if (typeof value === "number") {
    const text = Number.isFinite(value) ? String(value) : "";
    return `"${text}"`;
  }

  const text = value ?? "";
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(
  rows: ReadonlyArray<Record<string, CsvValue>>,
  columns: ReadonlyArray<CsvColumn>,
): string {
  const lines = [columns.map((column) => csvCell(column.label)).join(",")];

  for (const row of rows) {
    lines.push(columns.map((column) => csvCell(row[column.key])).join(","));
  }

  return `${lines.join("\r\n")}\r\n`;
}
