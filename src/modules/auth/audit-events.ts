import type { Prisma } from "@/generated/prisma";

type UnknownRecord = Record<string, unknown>;

export interface AdminAuditEvent {
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Prisma.InputJsonObject;
  organizationId?: string;
}

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function getAdminAuditEvent(
  path: string,
  rawBody: unknown
): AdminAuditEvent | null {
  const body = asRecord(rawBody);
  const userId = stringValue(body.userId);

  switch (path) {
    case "/admin/create-user":
      return { action: "user.create", resourceType: "user" };
    case "/admin/update-user": {
      const data = asRecord(body.data);
      return {
        action: "user.update",
        resourceType: "user",
        resourceId: userId,
        metadata: { fields: Object.keys(data).sort() }
      };
    }
    case "/admin/set-role":
      return {
        action: "user.role.update",
        resourceType: "user",
        resourceId: userId,
        metadata: {
          role: Array.isArray(body.role)
            ? body.role.filter(
                (role): role is string => typeof role === "string"
              )
            : (stringValue(body.role) ?? null)
        }
      };
    case "/admin/ban-user":
      return {
        action: "user.ban",
        resourceType: "user",
        resourceId: userId,
        metadata: {
          expiresInSeconds:
            typeof body.banExpiresIn === "number" ? body.banExpiresIn : null
        }
      };
    case "/admin/unban-user":
      return {
        action: "user.unban",
        resourceType: "user",
        resourceId: userId
      };
    case "/admin/revoke-user-session":
      return { action: "user.session.revoke", resourceType: "session" };
    case "/admin/revoke-user-sessions":
      return {
        action: "user.sessions.revoke",
        resourceType: "user",
        resourceId: userId
      };
    case "/admin/remove-user":
      return {
        action: "user.delete",
        resourceType: "user",
        resourceId: userId
      };
    case "/admin/set-user-password":
      return {
        action: "user.password.admin-update",
        resourceType: "user",
        resourceId: userId
      };
    case "/admin/impersonate-user":
      return {
        action: "user.impersonation.start",
        resourceType: "user",
        resourceId: userId
      };
    case "/admin/stop-impersonating":
      return {
        action: "user.impersonation.stop",
        resourceType: "session"
      };
    default:
      return null;
  }
}

export function getAuthSecurityAuditEvent(
  path: string,
  rawBody: unknown
): AdminAuditEvent | null {
  const body = asRecord(rawBody);

  switch (path) {
    case "/two-factor/enable":
      return {
        action: "security.two-factor.enrollment-start",
        resourceType: "user"
      };
    case "/two-factor/verify-totp":
      return {
        action: "security.two-factor.verify",
        resourceType: "user"
      };
    case "/two-factor/verify-backup-code":
      return {
        action: "security.two-factor.backup-code-use",
        resourceType: "user"
      };
    case "/two-factor/generate-backup-codes":
      return {
        action: "security.two-factor.backup-codes-regenerate",
        resourceType: "user"
      };
    case "/two-factor/disable":
      return {
        action: "security.two-factor.disable",
        resourceType: "user"
      };
    case "/passkey/verify-registration":
      return {
        action: "security.passkey.create",
        resourceType: "passkey"
      };
    case "/passkey/update-passkey":
      return {
        action: "security.passkey.update",
        resourceType: "passkey",
        resourceId: stringValue(body.id)
      };
    case "/passkey/delete-passkey":
      return {
        action: "security.passkey.delete",
        resourceType: "passkey",
        resourceId: stringValue(body.id)
      };
    default:
      return null;
  }
}

export function getOrganizationAuditEvent(
  path: string,
  rawBody: unknown
): AdminAuditEvent | null {
  const body = asRecord(rawBody);
  const organizationId = stringValue(body.organizationId);
  const invitationId = stringValue(body.invitationId);
  const memberId = stringValue(body.memberId);
  const teamId = stringValue(body.teamId);

  switch (path) {
    case "/organization/create":
      return {
        action: "organization.create",
        resourceType: "organization",
        metadata: {
          slug: stringValue(body.slug) ?? null
        }
      };
    case "/organization/update":
      return {
        action: "organization.update",
        resourceType: "organization",
        resourceId: organizationId,
        organizationId,
        metadata: { fields: Object.keys(asRecord(body.data)).sort() }
      };
    case "/organization/delete":
      return {
        action: "organization.delete",
        resourceType: "organization",
        resourceId: organizationId,
        organizationId
      };
    case "/organization/invite-member":
      return {
        action: "organization.invitation.create",
        resourceType: "invitation",
        organizationId,
        metadata: { role: stringValue(body.role) ?? null }
      };
    case "/organization/cancel-invitation":
      return {
        action: "organization.invitation.cancel",
        resourceType: "invitation",
        resourceId: invitationId
      };
    case "/organization/accept-invitation":
      return {
        action: "organization.invitation.accept",
        resourceType: "invitation",
        resourceId: invitationId
      };
    case "/organization/reject-invitation":
      return {
        action: "organization.invitation.reject",
        resourceType: "invitation",
        resourceId: invitationId
      };
    case "/organization/remove-member":
      return {
        action: "organization.member.remove",
        resourceType: "member",
        resourceId: stringValue(body.memberIdOrEmail),
        organizationId
      };
    case "/organization/update-member-role":
      return {
        action: "organization.member.role.update",
        resourceType: "member",
        resourceId: memberId,
        organizationId,
        metadata: { role: stringValue(body.role) ?? null }
      };
    case "/organization/create-team":
      return {
        action: "organization.team.create",
        resourceType: "team",
        organizationId
      };
    case "/organization/update-team":
      return {
        action: "organization.team.update",
        resourceType: "team",
        resourceId: teamId,
        organizationId
      };
    case "/organization/remove-team":
      return {
        action: "organization.team.delete",
        resourceType: "team",
        resourceId: teamId,
        organizationId
      };
    case "/organization/add-team-member":
    case "/organization/remove-team-member":
      return {
        action: path.replace("/organization/", "organization."),
        resourceType: "team-member",
        resourceId: teamId,
        organizationId,
        metadata: { userId: stringValue(body.userId) ?? null }
      };
    default:
      return null;
  }
}
