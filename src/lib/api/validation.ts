import type { ZodType } from "zod";
import { apiError } from "./response";

type ParseResult<T> = { ok: true; data: T } | { ok: false; response: Response };

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<ParseResult<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: apiError("BAD_REQUEST", "Invalid JSON body", 400) };
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    return { ok: false, response: apiError("BAD_REQUEST", "Request validation failed", 400) };
  }
  return { ok: true, data: result.data };
}

export function parseQuery<T>(request: Request, schema: ZodType<T>): ParseResult<T> {
  const url = new URL(request.url);
  const result = schema.safeParse(Object.fromEntries(url.searchParams.entries()));
  if (!result.success) {
    return { ok: false, response: apiError("BAD_REQUEST", "Invalid query parameters", 400) };
  }
  return { ok: true, data: result.data };
}
