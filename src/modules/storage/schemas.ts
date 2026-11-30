import { z } from "zod";

export const filePurpose = z.enum([
  "GENERIC",
  "USER_AVATAR",
  "ORGANIZATION_LOGO"
]);

export const createUploadInput = z.object({
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(100),
  size: z.number().int().positive(),
  purpose: filePurpose.default("GENERIC"),
  organizationId: z.string().min(1).max(200).optional()
});

export const fileIdInput = z.object({
  fileId: z.string().min(1).max(200)
});
