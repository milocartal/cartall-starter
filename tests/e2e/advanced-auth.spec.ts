import { expect, test } from "@playwright/test";

test.skip(
  process.env.AUTH_PASSKEY_ENABLED !== "true",
  "Passkeys are disabled for this test run."
);

test("a user can register a passkey and use it to sign in", async ({
  context,
  page
}) => {
  await context.credentials.install();
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const email = `passkey-${suffix}@example.test`;
  const password = "Passkey-browser-test-123!";

  await page.goto("/login");
  const forwardedHeaders = {
    origin: new URL(page.url()).origin,
    "x-forwarded-for": "192.0.2.10"
  };
  const registration = await context.request.post("/api/auth/sign-up/email", {
    headers: forwardedHeaders,
    data: { name: "Passkey browser test", email, password }
  });
  expect(registration.ok()).toBe(true);
  const signIn = await context.request.post("/api/auth/sign-in/email", {
    headers: forwardedHeaders,
    data: { email, password }
  });
  expect(signIn.ok()).toBe(true);

  await page.goto("/app/settings");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Nom de la nouvelle passkey").fill("Navigateur E2E");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByText("Navigateur E2E")).toBeVisible();
  await expect
    .poll(() => context.credentials.get({ rpId: "localhost" }))
    .toHaveLength(1);

  await context.clearCookies();
  await page.goto("/login");
  await page
    .getByRole("button", { name: "Se connecter avec une passkey" })
    .click();
  await expect(page).toHaveURL(/\/app$/);

  const deletion = await context.request.post("/api/auth/delete-user", {
    headers: forwardedHeaders,
    data: { password }
  });
  expect(deletion.ok()).toBe(true);
});
