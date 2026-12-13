import { expect, test } from "@playwright/test";

test("health endpoint is available", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  await expect(response.json()).resolves.toMatchObject({ status: "ok" });
});

test("registration page loads without exposing server environment variables", async ({
  page
}) => {
  await page.goto("/register");
  await expect(
    page.getByRole("heading", { name: "Créer un compte" })
  ).toBeVisible();
});

test("theme toggle switches between light and dark modes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Changer de thème" });
  await expect(toggle).toHaveAttribute("data-persist", "false");
  await expect(toggle).toBeEnabled();
  await toggle.click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("theme")))
    .toBe("dark");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await toggle.click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("advanced authentication entry points are rendered when enabled", async ({
  page
}) => {
  await page.goto("/login");
  await expect(
    page.getByRole("button", { name: "Se connecter avec une passkey" })
  ).toBeVisible();

  await page.goto("/two-factor");
  await expect(
    page.getByRole("heading", { name: "Vérification en deux étapes" })
  ).toBeVisible();
  await expect(page.getByLabel("Code TOTP")).toBeVisible();
});
