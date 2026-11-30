import { z } from "zod";

export const createQrCodeSchema = z
  .strictObject({
    storeId: z.string().min(1),
    channelId: z.string().min(1),
    destinationUrl: z.string().trim().min(1).max(2048).optional(),
    reuseQrId: z.string().min(1).optional(),
  })
  .refine((value) => Boolean(value.destinationUrl) !== Boolean(value.reuseQrId), {
    message: "Provide either a destination URL or a QR code to copy",
  });

export const updateQrCodeSchema = z
  .strictObject({
    destinationUrl: z.string().trim().min(1, "Destination URL is required").max(2048).optional(),
    status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const listQrCodesQuerySchema = z.object({
  storeId: z.string().min(1).optional(),
  channelId: z.string().min(1).optional(),
  search: z.string().trim().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(200),
});

export const qrDownloadQuerySchema = z.object({
  format: z.enum(["svg", "png"]).default("svg"),
  preview: z.literal("1").optional(),
});

export type CreateQrCodeInput = z.infer<typeof createQrCodeSchema>;
export type UpdateQrCodeInput = z.infer<typeof updateQrCodeSchema>;
export type ListQrCodesQuery = z.infer<typeof listQrCodesQuerySchema>;
export type QrDownloadFormat = z.infer<typeof qrDownloadQuerySchema>["format"];
