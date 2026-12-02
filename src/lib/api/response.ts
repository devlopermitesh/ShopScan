export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "SUBSCRIPTION_REQUIRED"
  | "STORE_LIMIT_REACHED"
  | "INVALID_DESTINATION"
  | "RATE_LIMITED"
  | "NOT_CONFIGURED"
  | "INTERNAL";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    requestId: string;
  };
}

export function newRequestId(): string {
  return crypto.randomUUID();
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number,
  requestId: string = newRequestId(),
): Response {
  const body: ApiErrorBody = { error: { code, message, requestId } };
  return Response.json(body, { status, headers: { "x-request-id": requestId } });
}
