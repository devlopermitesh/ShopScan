import { z } from "zod";
import { businessDayCount, isIsoDate } from "./date-range";

const isoDateSchema = z.string().refine(isIsoDate, "Use a valid YYYY-MM-DD date");

const normalizeChannel = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase().replace(/-/g, "_") : value;

const normalizeLower = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

const channelKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[a-z][a-z0-9_]*$/, "Use lowercase letters, numbers and underscores");

export const channelTokenSchema = z.preprocess(normalizeChannel, channelKeySchema.default("all"));

export const singleChannelTokenSchema = z.preprocess(
  normalizeChannel,
  channelKeySchema.refine((value) => value !== "all", "Select a channel"),
);

const dateRangePresetSchema = z.preprocess(
  normalizeLower,
  z.enum(["today", "7d", "30d", "custom"]).default("30d"),
);

const baseAnalyticsQuery = z.object({
  range: dateRangePresetSchema,
  channel: channelTokenSchema,
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
});

interface RangedQuery {
  range: "today" | "7d" | "30d" | "custom";
  from?: string;
  to?: string;
}

function hasOrderedCustomDates(value: RangedQuery): boolean {
  if (value.range !== "custom") return true;
  if (!value.from || !value.to) return false;
  return value.from < value.to;
}

function hasValidSpan(value: RangedQuery): boolean {
  if (value.range !== "custom" || !value.from || !value.to) return true;
  const days = businessDayCount({ from: value.from, to: value.to });
  return days >= 1 && days <= 366;
}

export const analyticsQuerySchema = baseAnalyticsQuery
  .refine(hasOrderedCustomDates, "Custom ranges require from < to")
  .refine(hasValidSpan, "Custom ranges may not exceed 366 days");

export const leaderboardQuerySchema = baseAnalyticsQuery
  .extend({
    search: z.string().trim().max(80).optional(),
    sort: z.enum(["most", "least", "fastest"]).default("most"),
    cursor: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .refine(hasOrderedCustomDates, "Custom ranges require from < to")
  .refine(hasValidSpan, "Custom ranges may not exceed 366 days");

export const exportQuerySchema = baseAnalyticsQuery
  .extend({
    search: z.string().trim().max(80).optional(),
    sort: z.enum(["most", "least", "fastest"]).default("most"),
  })
  .refine(hasOrderedCustomDates, "Custom ranges require from < to")
  .refine(hasValidSpan, "Custom ranges may not exceed 366 days");

export const compareQuerySchema = baseAnalyticsQuery
  .extend({
    left: z.string().min(1, "Select the first store"),
    right: z.string().min(1, "Select the second store"),
  })
  .refine(hasOrderedCustomDates, "Custom ranges require from < to")
  .refine(hasValidSpan, "Custom ranges may not exceed 366 days")
  .refine((value) => value.left !== value.right, "Choose two different stores");

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;
export type ExportQuery = z.infer<typeof exportQuerySchema>;
export type CompareQuery = z.infer<typeof compareQuerySchema>;
export type ChannelToken = z.infer<typeof channelTokenSchema>;
