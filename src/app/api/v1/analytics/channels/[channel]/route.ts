import { connection } from "next/server";
import { analyticsErrorResponse } from "@/features/analytics/errors";
import { analyticsQuerySchema, singleChannelTokenSchema } from "@/features/analytics/schemas";
import { channelFromToken, getChannelDetail } from "@/features/analytics/service";
import { apiError } from "@/lib/api/response";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

type RouteContext = { params: Promise<{ channel: string }> };

export async function GET(request: Request, context: RouteContext) {
  await connection();

  const auth = await authorizeWorkspace("reports:read");
  if (!auth.ok) return auth.response;

  const { channel: rawChannel } = await context.params;
  const channelToken = singleChannelTokenSchema.safeParse(rawChannel);
  if (!channelToken.success) return apiError("BAD_REQUEST", "Unknown channel", 400);

  const query = parseQuery(request, analyticsQuerySchema);
  if (!query.ok) return query.response;

  const channel = channelFromToken(channelToken.data);
  if (!channel) return apiError("BAD_REQUEST", "Unknown channel", 400);

  try {
    return Response.json(await getChannelDetail(auth.context, channel, query.data));
  } catch (error) {
    return analyticsErrorResponse(error);
  }
}
