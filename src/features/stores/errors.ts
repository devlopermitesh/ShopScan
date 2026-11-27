import { apiError, type ApiErrorCode } from "@/lib/api/response";
import { InvalidCursorError } from "./types";

export class StoreServiceError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "StoreServiceError";
  }
}

export function storeErrorResponse(error: unknown): Response {
  if (error instanceof StoreServiceError) {
    return apiError(error.code, error.message, error.status);
  }
  if (error instanceof InvalidCursorError) {
    return apiError("BAD_REQUEST", error.message, 400);
  }
  return apiError("INTERNAL", "Internal error", 500);
}
