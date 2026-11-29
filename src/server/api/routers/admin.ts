import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auth } from "@/auth";
import { writeAuditLog } from "@/modules/audit/server/audit.service";
import { adminProcedure, createTRPCRouter } from "@/server/api/trpc";

const userIdInput = z.object({ userId: z.string().min(1).max(200) });

export const adminRouter = createTRPCRouter({
  banUser: adminProcedure
    .input(
      userIdInput.extend({
        reason: z.string().trim().min(1).max(500),
        expiresInSeconds: z.number().int().min(60).max(31_536_000).optional()
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.session.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Vous ne pouvez pas vous bannir."
        });
      }
      await auth.api.banUser({
        body: {
          userId: input.userId,
          banReason: input.reason,
          banExpiresIn: input.expiresInSeconds
        },
        headers: ctx.headers
      });
      await writeAuditLog({
        actorId: ctx.session.user.id,
        action: "user.ban",
        resourceType: "user",
        resourceId: input.userId,
        metadata: { expiresInSeconds: input.expiresInSeconds ?? null }
      });
      return { success: true };
    }),
  unbanUser: adminProcedure
    .input(userIdInput)
    .mutation(async ({ ctx, input }) => {
      await auth.api.unbanUser({ body: input, headers: ctx.headers });
      await writeAuditLog({
        actorId: ctx.session.user.id,
        action: "user.unban",
        resourceType: "user",
        resourceId: input.userId
      });
      return { success: true };
    }),
  setRole: adminProcedure
    .input(userIdInput.extend({ role: z.enum(["user", "admin"]) }))
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.session.user.id && input.role !== "admin") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Vous ne pouvez pas retirer votre propre rôle administrateur."
        });
      }
      await auth.api.setRole({ body: input, headers: ctx.headers });
      await writeAuditLog({
        actorId: ctx.session.user.id,
        action: "user.role.update",
        resourceType: "user",
        resourceId: input.userId,
        metadata: { role: input.role }
      });
      return { success: true };
    }),
  revokeSessions: adminProcedure
    .input(userIdInput)
    .mutation(async ({ ctx, input }) => {
      await auth.api.revokeUserSessions({ body: input, headers: ctx.headers });
      await writeAuditLog({
        actorId: ctx.session.user.id,
        action: "user.sessions.revoke",
        resourceType: "user",
        resourceId: input.userId
      });
      return { success: true };
    })
});
