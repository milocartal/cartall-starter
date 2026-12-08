import { cleanupStorage } from "@/modules/storage/server/storage.service";
import { db } from "@/server/db";

try {
  const result = await cleanupStorage();
  console.log(
    `Removed ${result.deleted} stale file(s) and ${result.temporaryObjects} temporary object(s); ${result.pending} deletion(s) remain pending.`
  );
} finally {
  await db.$disconnect();
}
