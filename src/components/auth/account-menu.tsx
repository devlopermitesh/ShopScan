"use client";

import { UserButton } from "@clerk/nextjs";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";

export function AccountMenu() {
  return (
    <UserButton>
      <UserButton.MenuItems>
        <UserButton.Link
          href="/app"
          label="Dashboard"
          labelIcon={<WorkspaceIcon name="overview" />}
        />
      </UserButton.MenuItems>
    </UserButton>
  );
}
