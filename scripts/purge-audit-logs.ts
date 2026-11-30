import { purgeExpiredAuditLogs } from "@/modules/audit/server/audit.service";
import { db } from "@/server/db";

try {
  const result = await purgeExpiredAuditLogs();
  console.log(`Purged ${result.count} expired audit log(s).`);
} finally {
  await db.$disconnect();
}
