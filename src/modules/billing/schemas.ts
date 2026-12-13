import { z } from "zod";

export const billingSubjectInput = z.object({
  organizationId: z.string().min(1).max(200).optional()
});

const entitlementValue = z.union([
  z.boolean(),
  z.number().finite(),
  z.string().trim().min(1).max(500)
]);

export const grantEntitlementInput = z
  .object({
    userId: z.string().min(1).max(200).optional(),
    organizationId: z.string().min(1).max(200).optional(),
    key: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .regex(/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/),
    value: entitlementValue,
    reason: z.string().trim().min(1).max(500).optional(),
    expiresAt: z.date().min(new Date())
  })
  .refine((value) => Boolean(value.userId) !== Boolean(value.organizationId), {
    message: "Un utilisateur ou une organisation est requis, exclusivement."
  });

export const revokeEntitlementInput = z.object({
  entitlementId: z.string().min(1).max(200)
});

export const listEntitlementsInput = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  activeOnly: z.boolean().default(true)
});
