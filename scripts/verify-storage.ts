import { verifyStorageCors } from "@/modules/storage/server/storage.service";
import { db } from "@/server/db";

try {
  const result = await verifyStorageCors();
  console.log(`Storage CORS is valid for ${result.origin}.`);
} finally {
  await db.$disconnect();
}
