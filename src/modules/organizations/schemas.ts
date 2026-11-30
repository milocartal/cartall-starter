import { z } from "zod";

export const organizationIdInput = z.object({
  organizationId: z.string().min(1).max(200)
});

export const organizationFormSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
});

export const invitationFormSchema = z.object({
  email: z.string().trim().email().max(320),
  role: z.enum(["member", "admin"])
});

export const teamFormSchema = z.object({
  name: z.string().trim().min(2).max(100)
});
