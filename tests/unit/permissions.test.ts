import { describe, expect, it } from "vitest";
import { hasGlobalRole, isGlobalAdmin } from "@/modules/auth/permissions";

describe("global permissions", () => {
  it("distinguishes platform admins from regular users", () => {
    expect(isGlobalAdmin("user")).toBe(false);
    expect(isGlobalAdmin("admin")).toBe(true);
    expect(isGlobalAdmin(undefined)).toBe(false);
  });

  it("supports comma-separated Better Auth roles", () => {
    expect(hasGlobalRole("user, admin", "admin")).toBe(true);
    expect(hasGlobalRole("organization-admin", "admin")).toBe(false);
  });
});
