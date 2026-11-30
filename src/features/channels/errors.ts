import { apiError } from "@/lib/api/response";
import { ChannelServiceError } from "./service";

export function channelErrorResponse(error: unknown): Response {
  if (error instanceof ChannelServiceError) {
    return apiError(error.code, error.message, error.status);
  }
  return apiError("INTERNAL", "Internal error", 500);
}
