import { describe, expect, it } from "vitest";
import {
  getAdminAuditEvent,
  getOrganizationAuditEvent
} from "@/modules/auth/audit-events";

describe("native admin audit events", () => {
  it("maps Better Auth mutations to stable audit actions", () => {
    expect(
      getAdminAuditEvent("/admin/set-role", {
        userId: "target-user",
        role: "admin"
      })
    ).toEqual({
      action: "user.role.update",
      resourceType: "user",
      resourceId: "target-user",
      metadata: { role: "admin" }
    });
  });

  it("never stores session tokens or passwords in metadata", () => {
    expect(
      getAdminAuditEvent("/admin/revoke-user-session", {
        sessionToken: "secret-token"
      })
    ).toEqual({
      action: "user.session.revoke",
      resourceType: "session"
    });

    expect(
      getAdminAuditEvent("/admin/set-user-password", {
        userId: "target-user",
        newPassword: "secret-password"
      })
    ).toEqual({
      action: "user.password.admin-update",
      resourceType: "user",
      resourceId: "target-user"
    });
  });
});

describe("native organization audit events", () => {
  it("maps organization mutations without retaining invitation emails", () => {
    expect(
      getOrganizationAuditEvent("/organization/invite-member", {
        organizationId: "organization-1",
        email: "private@example.test",
        role: "member"
      })
    ).toEqual({
      action: "organization.invitation.create",
      resourceType: "invitation",
      organizationId: "organization-1",
      metadata: { role: "member" }
    });
  });
});
