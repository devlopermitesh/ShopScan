export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Next.js can repeat query keys; analytics screens use the first value. */
export function flattenSearchParams(raw: RawSearchParams): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
}
