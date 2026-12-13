import { describe, expect, it } from "vitest";
import { hasOrganizationPermission } from "@/modules/organizations/permissions";

describe("organization business permissions", () => {
  it("limits standard members to non-sensitive workspace reads", () => {
    expect(
      hasOrganizationPermission("member", { workspace: ["readMembers"] })
    ).toBe(true);
    expect(
      hasOrganizationPermission("member", {
        workspace: ["readInvitations"]
      })
    ).toBe(false);
    expect(hasOrganizationPermission("member", { content: ["update"] })).toBe(
      false
    );
    expect(hasOrganizationPermission("member", { billing: ["read"] })).toBe(
      false
    );
  });

  it("grants managers explicit workspace and content permissions", () => {
    expect(
      hasOrganizationPermission("admin", {
        workspace: ["readInvitations"],
        content: ["create", "update"]
      })
    ).toBe(true);
    expect(
      hasOrganizationPermission("owner", { organization: ["delete"] })
    ).toBe(true);
    expect(
      hasOrganizationPermission("admin", { billing: ["read", "manage"] })
    ).toBe(true);
  });
});
