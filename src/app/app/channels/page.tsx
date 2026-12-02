import { connection } from "next/server";
import { ChannelManager } from "@/components/channels/channel-manager";
import { WorkspaceHeading, WorkspaceNotice } from "@/components/analytics/workspace-ui";
import { listChannels } from "@/features/channels/service";
import { getWorkspaceEntitlements } from "@/features/entitlements/service";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";

export default async function ChannelsPage() {
  await connection();
  const auth = await authorizeWorkspacePage("links:read");
  if (!auth.ok)
    return (
      <WorkspaceNotice error>Channel settings are unavailable for this account.</WorkspaceNotice>
    );

  const [items, entitlements] = await Promise.all([
    listChannels(auth.context, true).catch(() => []),
    Promise.resolve(getWorkspaceEntitlements(auth.context)),
  ]);

  return (
    <section className="workspace-stack">
      <WorkspaceHeading
        title="Channels"
        icon="channel"
        description="Define the QR channels available across this workspace."
      />
      <ChannelManager initialItems={items} canManage={entitlements.canCustomizeChannels} />
    </section>
  );
}
