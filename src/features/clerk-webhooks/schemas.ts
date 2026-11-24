import { z } from "zod";
import { InvalidClerkWebhookEventError } from "./errors";
import type { ClerkWebhookEventInput, CompanyFromClerkInput } from "./types";

const organizationSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(200),
});

const membershipSchema = z.object({
  organization: organizationSchema,
});

const ORGANIZATION_EVENTS = new Set(["organization.created", "organization.updated"]);
const MEMBERSHIP_EVENTS = new Set([
  "organizationMembership.created",
  "organizationMembership.updated",
  "organizationMembership.deleted",
]);

/**
 * Extract the Company fields carried by supported Clerk events. Organization
 * deletion is intentionally not destructive: no real data is deleted from a
 * webhook. Unknown event types are acknowledged without a database write.
 */
export function extractCompanyFromClerkEvent(
  event: ClerkWebhookEventInput,
): CompanyFromClerkInput | null {
  if (ORGANIZATION_EVENTS.has(event.type)) {
    const parsed = organizationSchema.safeParse(event.data);
    if (!parsed.success) {
      throw new InvalidClerkWebhookEventError("Malformed organization webhook payload");
    }
    return { clerkOrgId: parsed.data.id, name: parsed.data.name };
  }

  if (MEMBERSHIP_EVENTS.has(event.type)) {
    const parsed = membershipSchema.safeParse(event.data);
    if (!parsed.success) {
      throw new InvalidClerkWebhookEventError("Malformed organization membership webhook payload");
    }
    return {
      clerkOrgId: parsed.data.organization.id,
      name: parsed.data.organization.name,
    };
  }

  return null;
}
