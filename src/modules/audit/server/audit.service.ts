import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma";
import { db } from "@/server/db";
import { env } from "@/env";

type AuditClient = Pick<PrismaClient, "auditLog">;

export interface AuditEvent {
  actorId?: string;
  organizationId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Prisma.InputJsonValue;
  requestId?: string;
}

export function writeAuditLog(event: AuditEvent, client: AuditClient = db) {
  const data = {
    actorId: event.actorId,
    organizationId: event.organizationId,
    action: event.action,
    resourceType: event.resourceType,
    resourceId: event.resourceId,
    metadata: event.metadata,
    requestId: event.requestId
  };
  return event.requestId
    ? client.auditLog.upsert({
        where: { requestId: event.requestId },
        create: data,
        update: {},
        select: { id: true }
      })
    : client.auditLog.create({ data, select: { id: true } });
}

export async function writeAuditLogReliable(
  event: AuditEvent,
  client: AuditClient = db
) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await writeAuditLog(event, client);
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 25));
      }
    }
  }
  throw lastError;
}

export async function purgeExpiredAuditLogs({
  now = new Date(),
  retentionDays = env.AUDIT_RETENTION_DAYS
}: {
  now?: Date;
  retentionDays?: number;
} = {}) {
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);
  return db.$transaction(async (transaction) => {
    await transaction.$executeRaw`SELECT set_config('app.audit_retention', 'on', true)`;
    return transaction.auditLog.deleteMany({
      where: { createdAt: { lt: cutoff } }
    });
  });
}

export async function listAuditLogs(input: {
  page: number;
  pageSize: number;
  action?: string;
  resourceType?: string;
  search?: string;
  sort?: "createdAt" | "action" | "resourceType";
  order?: "asc" | "desc";
}) {
  const where = {
    ...(input.action ? { action: input.action } : {}),
    ...(input.resourceType ? { resourceType: input.resourceType } : {}),
    ...(input.search
      ? {
          OR: [
            {
              action: { contains: input.search, mode: "insensitive" as const }
            },
            {
              resourceType: {
                contains: input.search,
                mode: "insensitive" as const
              }
            },
            {
              resourceId: {
                contains: input.search,
                mode: "insensitive" as const
              }
            }
          ]
        }
      : {})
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
        requestId: true,
        actor: { select: { id: true, name: true } }
      },
      orderBy: [
        { [input.sort ?? "createdAt"]: input.order ?? "desc" },
        { id: "desc" }
      ],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize
    }),
    db.auditLog.count({ where })
  ]);
  return { items, total, page: input.page, pageSize: input.pageSize };
}
