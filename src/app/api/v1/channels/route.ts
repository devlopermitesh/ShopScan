import { connection } from "next/server";
import { channelErrorResponse } from "@/features/channels/errors";
import { createChannelSchema } from "@/features/channels/schemas";
import { createChannel, listChannels } from "@/features/channels/service";
import { parseJsonBody, parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";
import { z } from "zod";

const listQuerySchema = z.object({ includeArchived: z.literal("1").optional() });

export async function GET(request: Request) {
  await connection();
  const auth = await authorizeWorkspace("links:read");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, listQuerySchema);
  if (!query.ok) return query.response;

  try {
    const items = await listChannels(auth.context, query.data.includeArchived === "1");
    return Response.json({ items });
  } catch (error) {
    return channelErrorResponse(error);
  }
}

export async function POST(request: Request) {
  await connection();
  const auth = await authorizeWorkspace("channels:manage");
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, createChannelSchema);
  if (!body.ok) return body.response;

  try {
    return Response.json(await createChannel(auth.context, body.data), { status: 201 });
  } catch (error) {
    return channelErrorResponse(error);
  }
}
