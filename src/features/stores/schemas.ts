import { z } from "zod";

export const createStoreSchema = z.object({
  name: z.string().trim().min(1, "Store name is required").max(80),
  city: z.string().trim().min(1).max(80).optional(),
});

export const updateStoreSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    city: z.string().trim().min(1).max(80).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const listStoresQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  // Scan-based sorts are served by the analytics leaderboard, not this store list.
  sort: z.enum(["recent", "name"]).default("recent"),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>;
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
export type ListStoresQuery = z.infer<typeof listStoresQuerySchema>;
