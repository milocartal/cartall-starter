import { z } from "zod";
import { listAuditLogs } from "@/modules/audit/server/audit.service";
import { adminProcedure, createTRPCRouter } from "@/server/api/trpc";

export const auditRouter = createTRPCRouter({
  list: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(1).max(100).default(50),
        action: z.string().trim().min(1).max(100).optional(),
        resourceType: z.string().trim().min(1).max(100).optional(),
        search: z.string().trim().max(100).optional(),
        sort: z
          .enum(["createdAt", "action", "resourceType"])
          .default("createdAt"),
        order: z.enum(["asc", "desc"]).default("desc")
      })
    )
    .query(({ input }) => listAuditLogs(input))
});
