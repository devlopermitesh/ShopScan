import { apiError } from "@/lib/api/response";
import { AnalyticsServiceError } from "./service";

export function analyticsErrorResponse(error: unknown): Response {
  if (error instanceof AnalyticsServiceError) {
    return apiError(error.code, error.message, error.status);
  }

  // Never expose database errors or query values to the caller.
  console.error("Analytics request failed", error instanceof Error ? error.name : "UnknownError");
  return apiError("INTERNAL", "Analytics could not be loaded", 500);
}
