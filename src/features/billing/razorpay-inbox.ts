import { getPrisma } from "@/lib/db/client";
import { lockCompany } from "./company-lock";
import { parseRazorpayEvent, projectSubscriptionEvent, subscriptionEvent } from "./razorpay-event";

const provider = "razorpay";

export async function storeRazorpayEvent(
  externalId: string,
  event: ReturnType<typeof parseRazorpayEvent>,
): Promise<string | null> {
  const providerEventId = `razorpay:${externalId}`;
  const inbox = getPrisma().paymentEvent;
  await inbox.createMany({
    skipDuplicates: true,
    data: {
      providerEventId,
      provider,
      providerSubId: event.subscription?.payload.subscription.entity.id,
      eventType: event.envelope.event,
      ...(event.subscription ? { payload: event.subscription } : {}),
    },
  });
  const row = await inbox.findUniqueOrThrow({
    where: { providerEventId },
    select: { id: true, processedAt: true },
  });
  return row.processedAt ? null : row.id;
}

export async function processRazorpayEvent(id: string) {
  await getPrisma().$transaction(async (tx) => {
    // Work and completion are atomic. The committed inbox row survives a rollback.
    await tx.$queryRaw`SELECT id FROM "PaymentEvent" WHERE id = ${id} FOR UPDATE`;
    const row = await tx.paymentEvent.findFirst({ where: { id, provider } });
    if (!row || row.processedAt) return;

    if (row.payload) {
      const event = subscriptionEvent.parse(row.payload);
      const remote = event.payload.subscription.entity;
      const existing = await tx.subscription.findUnique({
        where: { providerSubId: remote.id },
        select: { companyId: true },
      });
      const companyId = existing?.companyId ?? remote.notes?.companyId;

      if (companyId) {
        await lockCompany(tx, companyId);
        const current = await tx.subscription.findUnique({
          where: { companyId },
          include: { plan: { select: { razorpayPlanId: true } } },
        });
        const matchesAttempt =
          current?.status === "PENDING" &&
          !current.providerSubId &&
          current.checkoutAttemptId &&
          current.checkoutAttemptId === remote.notes?.checkoutAttemptId;
        if (
          current?.source === "RAZORPAY" &&
          (current.providerSubId === remote.id || matchesAttempt)
        ) {
          const next = projectSubscriptionEvent(current, event);
          // Accept a changed plan only when the signed snapshot refers to a known local plan.
          const plan =
            current.plan.razorpayPlanId === remote.plan_id
              ? { id: current.planId }
              : await tx.plan.findUnique({
                  where: { razorpayPlanId: remote.plan_id },
                  select: { id: true },
                });
          if (next) {
            if (!plan) throw new Error("No local plan for the Razorpay subscription event");
            await tx.subscription.update({
              where: { companyId },
              data: { ...next, planId: plan.id, providerSubId: remote.id },
            });
          }
        }
      }
    }

    await tx.paymentEvent.update({
      where: { id },
      data: { state: "PROCESSED", processedAt: new Date(), errorMessage: null },
    });
  });
}

export async function drainRazorpayInbox() {
  const rows = await getPrisma().paymentEvent.findMany({
    where: { provider, processedAt: null },
    orderBy: [{ receivedAt: "asc" }, { id: "asc" }],
    take: 20,
    select: { id: true },
  });

  let failed = 0;
  for (const { id } of rows) {
    try {
      await processRazorpayEvent(id);
    } catch {
      failed += 1;
    }
  }
  return { checked: rows.length, failed };
}
