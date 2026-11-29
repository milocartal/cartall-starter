import { z } from "zod";
export const articleInput = z.object({
  title: z.string().trim().min(1).max(100),
  bodyTxt: z.string().min(1).max(10000),
  bodyHtml: z.string().max(200000),
  bodyJson: z.string().max(200000),
  status: z.enum(["DRAFT", "PUBLISHED", "HIDDEN", "ARCHIVED"])
});
export type ArticleInput = z.infer<typeof articleInput>;
