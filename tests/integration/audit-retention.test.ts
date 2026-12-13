import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import {
  purgeExpiredAuditLogs,
  writeAuditLogReliable
} from "@/modules/audit/server/audit.service";
import { db } from "@/server/db";

const runId = randomUUID();
const requestId = `audit-${runId}`;
let protectedLogId = "";

afterAll(async () => {
  await db.$disconnect();
});

describe("audit reliability and retention", () => {
  it("deduplicates retried writes with a request id", async () => {
    const event = {
      action: "test.reliable-write",
      resourceType: "test",
      resourceId: runId,
      requestId
    };
    const first = await writeAuditLogReliable(event);
    const second = await writeAuditLogReliable(event);
    protectedLogId = first.id;

    expect(second.id).toBe(first.id);
    await expect(db.auditLog.count({ where: { requestId } })).resolves.toBe(1);
  });

  it("rejects updates and ordinary deletes", async () => {
    await expect(
      db.auditLog.update({
        where: { id: protectedLogId },
        data: { action: "test.tampered" }
      })
    ).rejects.toThrow(/append-only/);
    await expect(
      db.auditLog.delete({ where: { id: protectedLogId } })
    ).rejects.toThrow(/append-only/);
  });

  it("allows controlled retention for expired logs only", async () => {
    const expired = await db.auditLog.create({
      data: {
        action: "test.expired",
        resourceType: "test",
        requestId: `expired-${runId}`,
        createdAt: new Date("2020-01-01T00:00:00.000Z")
      }
    });

    const result = await purgeExpiredAuditLogs({ retentionDays: 30 });
    expect(result.count).toBeGreaterThanOrEqual(1);
    await expect(
      db.auditLog.findUnique({ where: { id: expired.id } })
    ).resolves.toBeNull();
    await expect(
      db.auditLog.findUnique({ where: { id: protectedLogId } })
    ).resolves.not.toBeNull();
  });
});
