import { cleanupStorage } from "@/modules/storage/server/storage.service";
import { db } from "@/server/db";

try {
  const result = await cleanupStorage();
  console.log(`Removed ${result.count} stale storage object(s).`);
} finally {
  await db.$disconnect();
}
