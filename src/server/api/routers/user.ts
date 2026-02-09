import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { db } from "@/server/db";
import { ensurePermission } from "@/utils/accesscontrol";

export const userRouter = createTRPCRouter({
  //Permet de recuperer l'utilisateur actuel
  getActual: protectedProcedure.query(async ({ ctx }) => {
    return await db.user.findUniqueOrThrow({
      where: { id: ctx.session.user.id }
    });
  }),

  getMe: protectedProcedure.query(({ ctx }) => {
    ensurePermission(ctx.session, "read", "userProfile");
    return ctx.db.user.findUnique({
      where: { id: ctx.session.user.id }
    });
  }),

  list: protectedProcedure.query(({ ctx }) => {
    ensurePermission(ctx.session, "read", "user");
    return ctx.db.user.findMany({
      orderBy: { createdAt: "desc" }
    });
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(({ ctx, input }) => {
      ensurePermission(ctx.session, "read", "user");
      return ctx.db.user.findUnique({
        where: { id: input.id }
      });
    })
});
