import { z } from "zod";

export const filePurpose = z.enum([
  "GENERIC",
  "USER_AVATAR",
  "ORGANIZATION_LOGO",
  "ARTICLE_IMAGE"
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

export const listFilesInput = z.object({
  organizationId: z.string().min(1).max(200).optional(),
  purpose: filePurpose.optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20)
});
