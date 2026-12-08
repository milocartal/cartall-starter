import { describe, expect, it } from "vitest";
import {
  getAdminAuditEvent,
  getAuthSecurityAuditEvent,
  getOrganizationAuditEvent
} from "@/modules/auth/audit-events";
import { getBillingAuditEvent } from "@/modules/billing/audit-events";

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

describe("advanced authentication audit events", () => {
  it("maps factor changes without retaining passwords, codes or assertions", () => {
    expect(
      getAuthSecurityAuditEvent("/two-factor/enable", {
        password: "never-log-me",
        secret: "never-log-me-either"
      })
    ).toEqual({
      action: "security.two-factor.enrollment-start",
      resourceType: "user"
    });
    expect(
      getAuthSecurityAuditEvent("/passkey/delete-passkey", {
        id: "passkey-1",
        response: "webauthn-assertion"
      })
    ).toEqual({
      action: "security.passkey.delete",
      resourceType: "passkey",
      resourceId: "passkey-1"
    });
  });
});

describe("native billing audit events", () => {
  it("maps subscription changes without storing payment details", () => {
    expect(
      getBillingAuditEvent("/subscription/upgrade", {
        plan: "business",
        referenceId: "organization-1",
        customerType: "organization",
        metadata: { card: "must-not-be-audited" }
      })
    ).toEqual({
      action: "billing.checkout.create",
      resourceType: "subscription",
      resourceId: "organization-1",
      organizationId: "organization-1",
      metadata: { plan: "business" }
    });
  });
});
