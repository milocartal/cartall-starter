import { z } from "zod";
import { lexicalJsonSchema } from "@/modules/editor/schema";
export const articleInput = z.object({
  title: z.string().trim().min(1).max(100),
  // JSON is canonical. These two derivatives remain accepted for backwards
  // compatible clients but are rebuilt by the server before persistence.
  bodyTxt: z.string().max(10000),
  bodyHtml: z.string().max(200000),
  bodyJson: lexicalJsonSchema,
  status: z.enum(["DRAFT", "PUBLISHED", "HIDDEN", "ARCHIVED"])
});
export type ArticleInput = z.infer<typeof articleInput>;

export const articleListInput = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(12),
  search: z.string().trim().max(100).optional()
});

export const articleMineListInput = articleListInput.extend({
  pageSize: z.number().int().min(1).max(100).default(20),
  status: z.enum(["DRAFT", "PUBLISHED", "HIDDEN", "ARCHIVED"]).optional(),
  sort: z
    .enum(["title", "status", "publishedAt", "createdAt"])
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc")
});
