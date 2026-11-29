import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma";
import { db } from "@/server/db";

type AuditClient = Pick<PrismaClient, "auditLog">;

export interface AuditEvent {
  actorId?: string;
  organizationId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Prisma.InputJsonValue;
}

export function writeAuditLog(event: AuditEvent, client: AuditClient = db) {
  return client.auditLog.create({
    data: {
      actorId: event.actorId,
      organizationId: event.organizationId,
      action: event.action,
      resourceType: event.resourceType,
      resourceId: event.resourceId,
      metadata: event.metadata
    },
    select: { id: true }
  });
}

export async function listAuditLogs(input: {
  page: number;
  pageSize: number;
  action?: string;
  resourceType?: string;
}) {
  const where = {
    ...(input.action ? { action: input.action } : {}),
    ...(input.resourceType ? { resourceType: input.resourceType } : {})
  };
  const [items, total] = await db.$transaction([
    db.auditLog.findMany({
      where,
      select: {
        id: true,
        action: true,
        resourceType: true,
        resourceId: true,
        organizationId: true,
        metadata: true,
        createdAt: true,
        actor: { select: { id: true, name: true } }
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize
    }),
    db.auditLog.count({ where })
  ]);
  return { items, total, page: input.page, pageSize: input.pageSize };
}
