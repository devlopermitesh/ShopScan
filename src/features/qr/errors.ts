import { apiError } from "@/lib/api/response";
import { QrServiceError } from "./service";

export function qrErrorResponse(error: unknown): Response {
  if (error instanceof QrServiceError) {
    return apiError(error.code, error.message, error.status);
  }
  return apiError("INTERNAL", "Internal error", 500);
}
