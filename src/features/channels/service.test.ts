import { describe, expect, it, vi } from "vitest";
import type { Permission } from "@/features/auth/permissions";
import type { CompanyWithSubscription } from "@/features/companies/types";
import type { TenantContext } from "@/lib/auth/context";
import { createChannelSchema, updateChannelSchema } from "./schemas";
import { createChannel, listChannels, updateChannel } from "./service";
import type { ChannelRepository, ChannelView } from "./types";

const channel: ChannelView = {
  id: "channel_pinterest",
  companyId: "company-a",
  key: "pinterest",
  name: "Pinterest",
  icon: "generic",
  accent: "#7C3AED",
  defaultDestinationUrl: null,
  archivedAt: null,
};

function company(customChannels: boolean): CompanyWithSubscription {
  return {
    id: "company-a",
    clerkOrgId: "org-a",
    name: "Company A",
    reportEmail: null,
    timezone: "Asia/Kolkata",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    subscription: {
      status: "ACTIVE",
      source: "RAZORPAY",
      trialEnd: null,
      pastDueSince: null,
      currentPeriodEnd: null,
      planId: "plan-test",
      plan: {
        capabilities: { limits: { stores: 5 }, features: { customChannels } },
      },
    },
  };
}

function context(
  customChannels: boolean,
  permissions: readonly Permission[] = ["links:read", "channels:manage"],
): TenantContext & { company: CompanyWithSubscription } {
  return {
    userId: "user-1",
    orgId: "org-a",
    orgRole: "org:admin",
    orgSlug: null,
    companyId: "company-a",
    company: company(customChannels),
    permissions,
  };
}

function fakeRepository() {
  const repository: ChannelRepository = {
    list: vi.fn(async () => [channel]),
    findById: vi.fn(async () => channel),
    findByKey: vi.fn(async () => channel),
    create: vi.fn(async () => channel),
    update: vi.fn(async () => channel),
    ensureDefaults: vi.fn(async () => undefined),
  };
  return repository;
}

describe("channel service", () => {
  it("requires read permission to list channels", async () => {
    const repository = fakeRepository();
    await expect(
      listChannels(context(true, []), false, { channels: repository }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 403 });
    expect(await listChannels(context(true), true, { channels: repository })).toEqual([channel]);
    expect(repository.list).toHaveBeenCalledWith({ companyId: "company-a", includeArchived: true });
  });

  it("requires both the plan feature and role permission to customize", async () => {
    const repository = fakeRepository();
    const input = createChannelSchema.parse({ key: "pinterest", name: "Pinterest" });

    await expect(
      createChannel(context(false), input, { channels: repository }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 403 });
    await expect(
      createChannel(context(true, ["links:read"]), input, { channels: repository }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 403 });
    await expect(createChannel(context(true), input, { channels: repository })).resolves.toEqual(
      channel,
    );
  });

  it("rejects unsafe default destinations before writing", async () => {
    const repository = fakeRepository();
    const input = createChannelSchema.parse({
      key: "pinterest",
      name: "Pinterest",
      defaultDestinationUrl: "javascript:alert(1)",
    });

    await expect(
      createChannel(context(true), input, { channels: repository }),
    ).rejects.toMatchObject({ code: "INVALID_DESTINATION", status: 422 });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("updates presentation fields and archive state", async () => {
    const repository = fakeRepository();
    const input = updateChannelSchema.parse({ name: "New Pinterest", archived: true });

    await expect(
      updateChannel(context(true), channel.id, input, { channels: repository }),
    ).resolves.toEqual(channel);
    expect(repository.update).toHaveBeenCalledWith({
      companyId: "company-a",
      channelId: channel.id,
      name: "New Pinterest",
      archived: true,
    });
  });
});
