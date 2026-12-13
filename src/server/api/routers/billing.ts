import { billingPlanCatalog } from "@/modules/billing/plans";
import {
  billingSubjectInput,
  grantEntitlementInput,
  listEntitlementsInput,
  revokeEntitlementInput
} from "@/modules/billing/schemas";
import {
  getBillingOverview,
  grantManualEntitlement,
  listManualEntitlements,
  revokeManualEntitlement
} from "@/modules/billing/server/billing.service";
import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure
} from "@/server/api/trpc";

export const billingRouter = createTRPCRouter({
  plans: protectedProcedure.query(() => Object.values(billingPlanCatalog)),
  overview: protectedProcedure
    .input(billingSubjectInput)
    .query(({ ctx, input }) =>
      getBillingOverview(ctx.session.user.id, input.organizationId)
    ),
  adminListEntitlements: adminProcedure
    .input(listEntitlementsInput)
    .query(({ input }) => listManualEntitlements(input)),
  adminGrantEntitlement: adminProcedure
    .input(grantEntitlementInput)
    .mutation(({ ctx, input }) =>
      grantManualEntitlement(ctx.session.user.id, input, ctx.requestId)
    ),
  adminRevokeEntitlement: adminProcedure
    .input(revokeEntitlementInput)
    .mutation(({ ctx, input }) =>
      revokeManualEntitlement(
        ctx.session.user.id,
        input.entitlementId,
        ctx.requestId
      )
    )
});
