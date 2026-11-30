import { z } from "zod";
import { organizationIdInput } from "@/modules/organizations/schemas";
import {
  adminProcedure,
  createTRPCRouter,
  organizationProcedure
} from "@/server/api/trpc";

export const organizationRouter = createTRPCRouter({
  workspace: organizationProcedure
    .input(organizationIdInput)
    .query(async ({ ctx, input }) => {
      const organization = await ctx.db.organization.findUniqueOrThrow({
        where: { id: input.organizationId },
        include: {
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true, image: true }
              }
            },
            orderBy: { createdAt: "asc" }
          },
          invitations: {
            where: { status: "pending" },
            orderBy: { createdAt: "desc" }
          },
          teams: {
            include: {
              teamMembers: {
                include: {
                  user: { select: { id: true, name: true, email: true } }
                }
              }
            },
            orderBy: { createdAt: "asc" }
          }
        }
      });
      return { organization, currentMember: ctx.member };
    }),

  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1),
        pageSize: z.number().int().min(1).max(100)
      })
    )
    .query(async ({ ctx, input }) => {
      const [items, total] = await ctx.db.$transaction([
        ctx.db.organization.findMany({
          include: { _count: { select: { members: true, teams: true } } },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (input.page - 1) * input.pageSize,
          take: input.pageSize
        }),
        ctx.db.organization.count()
      ]);
      return { items, total, page: input.page, pageSize: input.pageSize };
    }),

  adminDetail: adminProcedure
    .input(organizationIdInput)
    .query(({ ctx, input }) =>
      ctx.db.organization.findUnique({
        where: { id: input.organizationId },
        include: {
          members: {
            include: {
              user: { select: { id: true, name: true, email: true } }
            },
            orderBy: { createdAt: "asc" }
          },
          teams: { orderBy: { createdAt: "asc" } },
          invitations: { orderBy: { createdAt: "desc" }, take: 50 }
        }
      })
    )
});
