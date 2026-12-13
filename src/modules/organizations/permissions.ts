import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

export const organizationStatements = {
  ...defaultStatements,
  workspace: ["read", "readMembers", "readInvitations", "readTeams"],
  content: ["create", "read", "update", "delete"],
  billing: ["read", "manage"]
} as const;

export const organizationAccessControl = createAccessControl(
  organizationStatements
);

export const organizationRoles = {
  owner: organizationAccessControl.newRole({
    organization: ["update", "delete"],
    member: ["create", "update", "delete"],
    invitation: ["create", "cancel"],
    team: ["create", "update", "delete"],
    ac: ["create", "read", "update", "delete"],
    workspace: ["read", "readMembers", "readInvitations", "readTeams"],
    content: ["create", "read", "update", "delete"],
    billing: ["read", "manage"]
  }),
  admin: organizationAccessControl.newRole({
    organization: ["update"],
    member: ["create", "update", "delete"],
    invitation: ["create", "cancel"],
    team: ["create", "update", "delete"],
    ac: ["create", "read", "update", "delete"],
    workspace: ["read", "readMembers", "readInvitations", "readTeams"],
    content: ["create", "read", "update", "delete"],
    billing: ["read", "manage"]
  }),
  member: organizationAccessControl.newRole({
    organization: [],
    member: [],
    invitation: [],
    team: [],
    ac: ["read"],
    workspace: ["read", "readMembers", "readTeams"],
    content: ["read"],
    billing: []
  })
} as const;

export type OrganizationPermission = {
  [Resource in keyof typeof organizationStatements]?: Array<
    (typeof organizationStatements)[Resource][number]
  >;
};

export function hasOrganizationPermission(
  rawRoles: string,
  permission: OrganizationPermission
) {
  return rawRoles
    .split(",")
    .map((role) => role.trim())
    .some((role) => {
      const configuredRole =
        organizationRoles[role as keyof typeof organizationRoles];
      return configuredRole?.authorize(permission).success ?? false;
    });
}
