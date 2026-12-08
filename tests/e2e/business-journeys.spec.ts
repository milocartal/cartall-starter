import { expect, test, type BrowserContext } from "@playwright/test";
import { Client, type Client as PgClient } from "pg";

const password = "Business-browser-test-123!";

async function signIn(
  context: BrowserContext,
  origin: string,
  email: string,
  clientIp: string
) {
  const response = await context.request.post(
    `${origin}/api/auth/sign-in/email`,
    {
      headers: { origin, "x-forwarded-for": clientIp },
      data: { email, password }
    }
  );
  expect(response.ok()).toBe(true);
}

async function registerAndSignIn(
  context: BrowserContext,
  origin: string,
  user: { name: string; email: string },
  clientIp: string
) {
  const headers = { origin, "x-forwarded-for": clientIp };
  const registration = await context.request.post(
    `${origin}/api/auth/sign-up/email`,
    {
      headers,
      data: { ...user, password }
    }
  );
  expect(registration.ok()).toBe(true);

  await signIn(context, origin, user.email, clientIp);
}

async function withDatabase<T>(callback: (client: PgClient) => Promise<T>) {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl)
    throw new Error("DATABASE_URL is required for browser tests.");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    return await callback(client);
  } finally {
    await client.end();
  }
}

async function cleanupTestUsers(emails: string[]) {
  await withDatabase(async (client) => {
    const users = await client.query<{ id: string }>(
      `SELECT "id" FROM "user" WHERE "email" = ANY($1::text[])`,
      [emails]
    );
    const userIds = users.rows.map((user) => user.id);
    if (!userIds.length) return;

    await client.query("BEGIN");
    try {
      await client.query(
        `DELETE FROM "article" WHERE "authorId" = ANY($1::text[])`,
        [userIds]
      );
      await client.query(
        `DELETE FROM "organization"
         WHERE "id" IN (
           SELECT "organizationId" FROM "member"
           WHERE "userId" = ANY($1::text[]) AND "role" LIKE '%owner%'
         )`,
        [userIds]
      );
      await client.query(`DELETE FROM "user" WHERE "id" = ANY($1::text[])`, [
        userIds
      ]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  });
}

test("organizations, articles and admin remain isolated end to end", async ({
  browser,
  context,
  page
}) => {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const ownerEmail = `owner-${suffix}@example.test`;
  const outsiderEmail = `outsider-${suffix}@example.test`;
  const organizationName = `Organisation E2E ${suffix}`;
  const organizationSlug = `organisation-${suffix}`.toLowerCase();
  const articleTitle = `Article E2E ${suffix}`;
  const teamName = `Équipe E2E ${suffix}`;
  let outsiderContext: BrowserContext | undefined;

  await page.goto("/login");
  const origin = new URL(page.url()).origin;

  try {
    await registerAndSignIn(
      context,
      origin,
      {
        name: "Owner browser test",
        email: ownerEmail
      },
      "192.0.2.20"
    );

    await page.goto("/app/organizations");
    await page.getByLabel("Nom", { exact: true }).fill(organizationName);
    await page.getByLabel("Slug").fill(organizationSlug);
    await page.getByRole("button", { name: "Créer", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/organizations\/[^/]+\/settings$/);
    await expect(
      page.getByRole("heading", { name: organizationName }).first()
    ).toBeVisible();
    const organizationId = page.url().match(/organizations\/([^/]+)\//)?.[1];
    expect(organizationId).toBeTruthy();

    await page.getByPlaceholder("Nom de l'équipe").fill(teamName);
    await page.getByRole("button", { name: "Créer", exact: true }).click();
    await expect(page.getByRole("heading", { name: teamName })).toBeVisible();

    await page.goto("/app/articles/new");
    await page.getByLabel("Titre").fill(articleTitle);
    await page.getByLabel("Visibilité").click();
    await page.getByRole("option", { name: "Publié" }).click();
    const editor = page.locator('[contenteditable="true"]');
    await editor.click();
    await editor.pressSequentially("Contenu E2E publié.");
    await editor.press("Tab");
    await page
      .getByRole("button", { name: "Créer l'article", exact: true })
      .click();
    await expect(page).toHaveURL(/\/app\/articles$/);
    await expect(page.getByText(articleTitle, { exact: true })).toBeVisible();

    const article = await withDatabase(async (client) => {
      const result = await client.query<{ slug: string }>(
        `SELECT "slug" FROM "article" WHERE "title" = $1`,
        [articleTitle]
      );
      return result.rows[0];
    });
    expect(article?.slug).toBeTruthy();

    outsiderContext = await browser.newContext();
    await registerAndSignIn(
      outsiderContext,
      origin,
      {
        name: "Outsider browser test",
        email: outsiderEmail
      },
      "192.0.2.21"
    );
    const outsiderPage = await outsiderContext.newPage();
    const organizationResponse = await outsiderPage.goto(
      `${origin}/app/organizations/${organizationId}/settings`
    );
    expect(organizationResponse?.status()).toBe(404);
    const articleResponse = await outsiderPage.goto(
      `${origin}/app/articles/${article!.slug}/edit`
    );
    expect(articleResponse?.status()).toBe(404);
    await outsiderPage.goto(`${origin}/articles/${article!.slug}`);
    await expect(
      outsiderPage.getByRole("heading", { name: articleTitle })
    ).toBeVisible();
    await outsiderContext.close();
    outsiderContext = undefined;

    await withDatabase(async (client) => {
      await client.query(
        `UPDATE "user" SET "role" = 'admin', "updatedAt" = NOW()
         WHERE "email" = $1`,
        [ownerEmail]
      );
    });
    await context.clearCookies();
    await signIn(context, origin, ownerEmail, "192.0.2.20");

    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "Administration" }).first()
    ).toBeVisible();
    await page.goto(`/admin/users?search=${encodeURIComponent(ownerEmail)}`);
    await expect(page.getByText(ownerEmail, { exact: true })).toBeVisible();
    await page.goto(
      `/admin/organizations?search=${encodeURIComponent(organizationName)}`
    );
    await expect(
      page.getByText(organizationName, { exact: true })
    ).toBeVisible();
    await page.goto("/admin/audit-logs");
    await expect(
      page.getByRole("heading", { name: "Journal d’activité" }).first()
    ).toBeVisible();

    await page.goto("/app/articles");
    await page
      .getByRole("button", { name: `Supprimer ${articleTitle}` })
      .click();
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await expect(page.getByText(articleTitle, { exact: true })).toHaveCount(0);

    await page.goto(`/app/organizations/${organizationId}/settings`);
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByRole("button", { name: "Supprimer l'organisation" })
      .click();
    await expect(page).toHaveURL(/\/app\/organizations$/);
  } finally {
    await outsiderContext?.close();
    await cleanupTestUsers([ownerEmail, outsiderEmail]);
  }
});
