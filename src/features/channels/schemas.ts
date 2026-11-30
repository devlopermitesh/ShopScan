import { z } from "zod";
import { CHANNEL_ICONS } from "./meta";

export const channelKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z0-9_]{1,39}$/, "Use lowercase letters, numbers and underscores")
  .refine((key) => key !== "all", "The key 'all' is reserved for analytics");

export const createChannelSchema = z.strictObject({
  key: channelKeySchema,
  name: z.string().trim().min(1).max(40),
  icon: z.enum(CHANNEL_ICONS).default("generic"),
  defaultDestinationUrl: z.string().trim().max(2048).optional(),
});

export const updateChannelSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(40).optional(),
    icon: z.enum(CHANNEL_ICONS).optional(),
    defaultDestinationUrl: z.string().trim().max(2048).nullable().optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");

export type CreateChannelInput = z.infer<typeof createChannelSchema>;
export type UpdateChannelInput = z.infer<typeof updateChannelSchema>;
