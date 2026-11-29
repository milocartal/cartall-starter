import { describe, expect, it } from "vitest";
import { render } from "react-email";
import { AuthActionEmail } from "@/modules/email/templates/auth-action-email";

describe("transactional email templates", () => {
  it("renders both HTML and plain text", async () => {
    const email = (
      <AuthActionEmail
        heading="Vérification"
        message="Confirmez votre adresse."
        actionLabel="Vérifier"
        actionUrl="https://example.com/verify/token"
      />
    );
    const [html, text] = await Promise.all([
      render(email),
      render(email, { plainText: true })
    ]);
    expect(html).toContain("https://example.com/verify/token");
    expect(text).toContain("Vérifier");
  });
});
