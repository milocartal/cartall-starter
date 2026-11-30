import { z } from "zod";
import {
  adminProcedure,
  createTRPCRouter,
  protectedProcedure
} from "@/server/api/trpc";

const safeUserFields = {
  id: true,
  name: true,
  email: true,
  emailVerified: true,
  image: true,
  role: true,
  theme: true,
  locale: true,
  banned: true,
  banReason: true,
  banExpires: true,
  createdAt: true,
  updatedAt: true
} as const;

export const userRouter = createTRPCRouter({
  getActual: protectedProcedure.query(({ ctx }) =>
    ctx.db.user.findUniqueOrThrow({
      where: { id: ctx.session.user.id },
      select: safeUserFields
    })
  ),
  getMe: protectedProcedure.query(({ ctx }) =>
    ctx.db.user.findUnique({
      where: { id: ctx.session.user.id },
      select: safeUserFields
    })
  ),
  list: adminProcedure
    .input(
      z
        .object({
          page: z.number().int().min(1).default(1),
          pageSize: z.number().int().min(1).max(100).default(20),
          search: z.string().trim().max(100).optional(),
          sort: z
            .enum(["name", "email", "role", "createdAt"])
            .default("createdAt"),
          order: z.enum(["asc", "desc"]).default("desc")
        })
        .default({
          page: 1,
          pageSize: 20,
          sort: "createdAt",
          order: "desc"
        })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? {
            OR: [
              {
                name: { contains: input.search, mode: "insensitive" as const }
              },
              {
                email: { contains: input.search, mode: "insensitive" as const }
              }
            ]
          }
        : {};
      const [items, total] = await ctx.db.$transaction([
        ctx.db.user.findMany({
          where,
          select: safeUserFields,
          orderBy: [{ [input.sort]: input.order }, { id: "desc" }],
          skip: (input.page - 1) * input.pageSize,
          take: input.pageSize
        }),
        ctx.db.user.count({ where })
      ]);
      return { items, total, page: input.page, pageSize: input.pageSize };
    }),
  getById: adminProcedure
    .input(z.object({ id: z.string().min(1).max(200) }))
    .query(({ ctx, input }) =>
      ctx.db.user.findUnique({
        where: { id: input.id },
        select: safeUserFields
      })
    )
});
