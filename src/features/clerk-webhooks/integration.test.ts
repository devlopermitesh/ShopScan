import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrisma } from "@/lib/db/client";
import { buildProviderEventKey } from "./idempotency";
import { processClerkWebhook } from "./service";

const enabled = process.env.RUN_DB_TESTS === "1";
const suffix = `${Date.now()}`;
const clerkOrgId = `org_webhook_test_${suffix}`;
const firstDeliveryId = `test-webhook-${suffix}`;
const replayDeliveryId = `${firstDeliveryId}-resend`;
const event = {
  type: "organization.created",
  data: { id: clerkOrgId, name: "Webhook Org" },
  timestamp: 1700000000,
  instanceId: "ins_webhook_test",
};
const storedEventId = buildProviderEventKey(event);

async function cleanup(prisma: ReturnType<typeof getPrisma>) {
  await prisma.paymentEvent.deleteMany({ where: { providerEventId: storedEventId } });
  const companies = await prisma.company.findMany({
    where: { clerkOrgId },
    select: { id: true },
  });
  const companyIds = companies.map((company) => company.id);
  await prisma.qRCode.deleteMany({ where: { companyId: { in: companyIds } } });
  await prisma.channel.deleteMany({ where: { companyId: { in: companyIds } } });
  await prisma.store.deleteMany({ where: { companyId: { in: companyIds } } });
  await prisma.company.deleteMany({ where: { clerkOrgId } });
}

describe.skipIf(!enabled)("Clerk webhook event inbox (database integration)", () => {
  beforeAll(async () => {
    await cleanup(getPrisma());
  });

  afterAll(async () => {
    await cleanup(getPrisma());
  });

  it("mirrors the organization once when a replay arrives with a new svix-id", async () => {
    const first = await processClerkWebhook({ event, providerEventId: firstDeliveryId });
    expect(first.status).toBe("processed");

    const replay = await processClerkWebhook({ event, providerEventId: replayDeliveryId });
    expect(replay.status).toBe("duplicate");

    const prisma = getPrisma();
    const company = await prisma.company.findUnique({ where: { clerkOrgId } });
    expect(company?.name).toBe("Webhook Org");

    const events = await prisma.paymentEvent.count({ where: { providerEventId: storedEventId } });
    expect(events).toBe(1);

    const inboxRow = await prisma.paymentEvent.findUnique({
      where: { providerEventId: storedEventId },
    });
    expect(inboxRow?.provider).toBe("clerk");
    expect(inboxRow?.providerSubId).toBe(firstDeliveryId);
    expect(inboxRow?.state).toBe("PROCESSED");
    expect(inboxRow?.payload).toMatchObject({
      type: event.type,
      orgId: clerkOrgId,
      deliveryId: firstDeliveryId,
    });
  });
});
