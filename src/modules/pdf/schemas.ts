import { z } from "zod";

export const pdfOptionsSchema = z.object({
  format: z.enum(["A4", "A3", "Letter"]).default("A4"),
  landscape: z.boolean().default(false),
  marginTopMm: z.number().min(0).max(100).default(16),
  marginRightMm: z.number().min(0).max(100).default(14),
  marginBottomMm: z.number().min(0).max(100).default(18),
  marginLeftMm: z.number().min(0).max(100).default(14),
  headerText: z.string().trim().max(120).optional(),
  footerText: z.string().trim().max(120).optional()
});

export const examplePdfDataSchema = z.object({
  title: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(2000),
  logoDataUrl: z
    .string()
    .max(750_000)
    .regex(/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  rows: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(200),
        value: z.string().trim().min(1).max(500)
      })
    )
    .max(100)
});

export type PdfOptions = z.infer<typeof pdfOptionsSchema>;
export type ExamplePdfData = z.infer<typeof examplePdfDataSchema>;
