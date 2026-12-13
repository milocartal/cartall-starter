import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma";

const databaseUrl = process.env.DATABASE_URL;
const adminEmail = process.env.SEED_ADMIN_EMAIL;

if (!databaseUrl) throw new Error("DATABASE_URL is required.");
if (!adminEmail) {
  throw new Error(
    "SEED_ADMIN_EMAIL is required. Create and verify the account first; the seed only promotes an existing account."
  );
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl })
});

async function main() {
  const result = await db.user.updateMany({
    where: { email: adminEmail, emailVerified: true },
    data: { role: "admin" }
  });
  if (result.count !== 1) {
    throw new Error(
      "No verified user matched SEED_ADMIN_EMAIL. No administrator was created."
    );
  }
  console.info("Existing verified user promoted to platform administrator.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Seed failed.");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
