import { z } from "zod";

export const planCapabilitiesSchema = z.strictObject({
  limits: z.strictObject({
    stores: z.number().int().min(0),
  }),
  features: z.strictObject({
    customChannels: z.boolean(),
  }),
});

export type PlanCapabilities = z.infer<typeof planCapabilitiesSchema>;

export const NO_PLAN_CAPABILITIES: PlanCapabilities = {
  limits: { stores: 0 },
  features: { customChannels: false },
};

export function parsePlanCapabilities(value: unknown): PlanCapabilities {
  const parsed = planCapabilitiesSchema.safeParse(value);
  if (!parsed.success) throw new Error("Invalid plan capabilities");
  return parsed.data;
}
