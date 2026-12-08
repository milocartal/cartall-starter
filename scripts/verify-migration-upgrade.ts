import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const databaseUrl = process.env.MIGRATION_TEST_DATABASE_URL;
if (!databaseUrl || process.env.MIGRATION_TEST_ALLOW !== "true") {
  throw new Error(
    "Set MIGRATION_TEST_DATABASE_URL and MIGRATION_TEST_ALLOW=true for an isolated PostgreSQL database."
  );
}
const target = new URL(databaseUrl);
if (!new Set(["localhost", "127.0.0.1", "::1"]).has(target.hostname)) {
  throw new Error(
    "Migration upgrade verification only accepts a loopback database."
  );
}

const schema = `migration_upgrade_${randomUUID().replaceAll("-", "")}`;
const migrationsRoot = path.resolve("prisma/migrations");
const previousVersion = "20261207131000_add_billing_webhook_claims";
const client = new pg.Client({ connectionString: databaseUrl });

async function applyMigration(name: string) {
  const sql = await readFile(
    path.join(migrationsRoot, name, "migration.sql"),
    "utf8"
  );
  await client.query(sql);
}

await client.connect();
try {
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);
  const migrations = (await readdir(migrationsRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const cutoff = migrations.indexOf(previousVersion);
  if (cutoff < 0)
    throw new Error("Previous-version migration cutoff not found.");

  for (const migration of migrations.slice(0, cutoff + 1)) {
    await applyMigration(migration);
  }

  const now = new Date();
  await client.query(
    `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
     VALUES ('upgrade-user', 'Upgrade sentinel', 'upgrade@example.test', true, $1, $1)`,
    [now]
  );
  await client.query(
    `INSERT INTO "article" ("id", "title", "slug", "authorId", "createdAt", "updatedAt")
     VALUES ('upgrade-article', 'Upgrade sentinel', 'upgrade-sentinel', 'upgrade-user', $1, $1)`,
    [now]
  );
  await client.query(
    `INSERT INTO "file" ("id", "key", "name", "mimeType", "size", "ownerId", "createdAt", "updatedAt")
     VALUES ('upgrade-file', 'upgrade/file', 'upgrade.txt', 'text/plain', 1, 'upgrade-user', $1, $1)`,
    [now]
  );

  for (const migration of migrations.slice(cutoff + 1)) {
    await applyMigration(migration);
  }

  const result = await client.query<{
    user_count: string;
    article_count: string;
    file_count: string;
    two_factor_enabled: boolean;
    article_id: string | null;
  }>(
    `SELECT
       (SELECT count(*) FROM "user" WHERE "id" = 'upgrade-user') AS user_count,
       (SELECT count(*) FROM "article" WHERE "id" = 'upgrade-article') AS article_count,
       (SELECT count(*) FROM "file" WHERE "id" = 'upgrade-file') AS file_count,
       (SELECT "twoFactorEnabled" FROM "user" WHERE "id" = 'upgrade-user') AS two_factor_enabled,
       (SELECT "articleId" FROM "file" WHERE "id" = 'upgrade-file') AS article_id`
  );
  const sentinel = result.rows[0];
  if (
    !sentinel ||
    sentinel.user_count !== "1" ||
    sentinel.article_count !== "1" ||
    sentinel.file_count !== "1" ||
    sentinel.two_factor_enabled !== false ||
    sentinel.article_id !== null
  ) {
    throw new Error(
      "Additive migration verification did not preserve sentinel data."
    );
  }

  const enumValue = await client.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM pg_enum e
       JOIN pg_type t ON t.oid = e.enumtypid
       JOIN pg_namespace n ON n.oid = t.typnamespace
       WHERE n.nspname = $1 AND t.typname = 'FilePurpose' AND e.enumlabel = 'ARTICLE_IMAGE'
     ) AS exists`,
    [schema]
  );
  if (!enumValue.rows[0]?.exists) {
    throw new Error("ARTICLE_IMAGE enum value was not installed.");
  }

  console.info(
    `Verified ${migrations.length} additive migrations from ${previousVersion} in temporary schema ${schema}.`
  );
} finally {
  await client.query("SET search_path TO public");
  await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await client.end();
}
