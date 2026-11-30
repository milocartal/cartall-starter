import { z } from "zod";
import { organizationIdInput } from "@/modules/organizations/schemas";
import {
  adminProcedure,
  createTRPCRouter,
  organizationProcedure
} from "@/server/api/trpc";
import { getOrganizationWorkspace } from "@/modules/organizations/server/organization.service";

export const organizationRouter = createTRPCRouter({
  workspace: organizationProcedure
    .input(organizationIdInput)
    .query(({ ctx, input }) =>
      getOrganizationWorkspace(input.organizationId, ctx.member, ctx.db)
    ),

  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1),
        pageSize: z.number().int().min(1).max(100),
        search: z.string().trim().max(100).optional(),
        sort: z.enum(["name", "slug", "createdAt"]).default("createdAt"),
        order: z.enum(["asc", "desc"]).default("desc")
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? {
            OR: [
              {
                name: { contains: input.search, mode: "insensitive" as const }
              },
              { slug: { contains: input.search, mode: "insensitive" as const } }
            ]
          }
        : {};
      const [items, total] = await ctx.db.$transaction([
        ctx.db.organization.findMany({
          where,
          include: { _count: { select: { members: true, teams: true } } },
          orderBy: [{ [input.sort]: input.order }, { id: "desc" }],
          skip: (input.page - 1) * input.pageSize,
          take: input.pageSize
        }),
        ctx.db.organization.count({ where })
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
