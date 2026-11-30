export const organizationLimits = {
  organizationsPerUser: 20,
  membersPerOrganization: 250,
  pendingInvitationsPerOrganization: 100,
  invitationExpiresInSeconds: 60 * 60 * 24 * 7,
  teamsPerOrganization: 50,
  membersPerTeam: 250
} as const;
