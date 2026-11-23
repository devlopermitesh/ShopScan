import { apiError } from "@/lib/api/response";
import { InvalidCursorError } from "./types";
import { StoreServiceError } from "./service";

export function storeErrorResponse(error: unknown): Response {
  if (error instanceof StoreServiceError) {
    return apiError(error.code, error.message, error.status);
  }
  if (error instanceof InvalidCursorError) {
    return apiError("BAD_REQUEST", error.message, 400);
  }
  return apiError("INTERNAL", "Internal error", 500);
}
