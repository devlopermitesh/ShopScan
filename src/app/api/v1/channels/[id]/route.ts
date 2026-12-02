import { connection } from "next/server";
import { channelErrorResponse } from "@/features/channels/errors";
import { updateChannelSchema } from "@/features/channels/schemas";
import { updateChannel } from "@/features/channels/service";
import { parseJsonBody } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const auth = await authorizeWorkspace("channels:manage");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const body = await parseJsonBody(request, updateChannelSchema);
  if (!body.ok) return body.response;

  try {
    return Response.json(await updateChannel(auth.context, id, body.data));
  } catch (error) {
    return channelErrorResponse(error);
  }
}
