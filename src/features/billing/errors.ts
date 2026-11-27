import { apiError, type ApiErrorCode } from "@/lib/api/response";

export class BillingError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function billingErrorResponse(error: unknown): Response {
  if (error instanceof BillingError) return apiError(error.code, error.message, error.status);
  return apiError("INTERNAL", "Billing is temporarily unavailable. Please try again.", 500);
}
