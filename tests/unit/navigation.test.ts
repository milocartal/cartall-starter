import { describe, expect, it } from "vitest";
import { adminNavigation, getAppNavigation } from "@/config/navigation";

describe("navigation configuration", () => {
  it("keeps platform administration out of standard user navigation", () => {
    expect(
      getAppNavigation(false)
        .flat()
        .map((item) => item.href)
    ).not.toContain("/admin");
    expect(
      getAppNavigation(true)
        .flat()
        .map((item) => item.href)
    ).toContain("/admin");
    expect(
      getAppNavigation(false, true)
        .flat()
        .map((item) => item.href)
    ).toContain("/app/billing");
  });

  it("exposes each primary administration destination once", () => {
    const destinations = adminNavigation.flat().map((item) => item.href);
    expect(destinations).toEqual([
      "/admin",
      "/admin/users",
      "/admin/organizations",
      "/admin/audit-logs",
      "/admin/entitlements",
      "/app"
    ]);
  });
});
