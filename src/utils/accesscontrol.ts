import { TRPCError } from "@trpc/server";
import { AccessControl, type Query } from "accesscontrol";
import type { Session } from "@/auth";

export const ac = new AccessControl();

const resources = {
  project: "project",
  membership: "membership",
  projectModule: "projectModule",
  kinGroup: "kinGroup",
  kinMember: "kinMember",
  kinGroupMember: "kinGroupMember",
  parleyEvent: "parleyEvent",
  parleyRsvp: "parleyRsvp",
  formoonForm: "formoonForm",
  formoonSubmission: "formoonSubmission",
  barrelTemplate: "barrelTemplate",
  barrelTemplateVersion: "barrelTemplateVersion",
  barrelRenderJob: "barrelRenderJob",
  auditLog: "auditLog",
  user: "user",
  userProfile: "userProfile"
} as const;

const contentResources = [
  resources.project,
  resources.kinGroup,
  resources.kinMember,
  resources.kinGroupMember,
  resources.parleyEvent,
  resources.parleyRsvp,
  resources.formoonForm,
  resources.formoonSubmission,
  resources.barrelTemplate,
  resources.barrelTemplateVersion,
  resources.barrelRenderJob
] as const;

const adminResources = [
  resources.membership,
  resources.projectModule,
  resources.auditLog,
  resources.user
] as const;

const profileResources = [resources.userProfile] as const;

const contentResourcesList = [...contentResources];
const adminResourcesList = [...adminResources];
const profileResourcesList = [...profileResources];

// Anonyme - non authentifié
ac.grant("anonyme");

// Utilisateur
ac.grant("user")
  .extend("anonyme")
  .readAny(contentResourcesList)
  .createAny(contentResourcesList)
  .updateAny(contentResourcesList)
  .deleteAny(contentResourcesList)
  .readAny(profileResourcesList)
  .updateAny(profileResourcesList);

// Admin
ac.grant("administrateur")
  .extend("user")
  .readAny(adminResourcesList)
  .createAny(adminResourcesList)
  .updateAny(adminResourcesList)
  .deleteAny(adminResourcesList)
  .readAny(profileResourcesList)
  .updateAny(profileResourcesList);

export function can(session: Session | null): Query {
  //console.log("session can", session);
  let role = "anonyme";
  if (!session) return ac.can(role);

  role = "administrateur";

  return ac.can(role);
}

export type AccessAction = "read" | "create" | "update" | "delete";

export function ensurePermission(
  session: Session | null,
  action: AccessAction,
  resource: string
) {
  const query = can(session);
  const permission =
    action === "read"
      ? query.readAny(resource)
      : action === "create"
        ? query.createAny(resource)
        : action === "update"
          ? query.updateAny(resource)
          : query.deleteAny(resource);

  if (!permission.granted) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }

  return permission;
}

/**
 * Format a role string by capitalizing the first letter of each word and
 * joining words with a space.
 *
 * @param role The role string to format
 * @returns A formatted role string
 * @example
 * formatRole("aidant-particulier") // "Aidant-Particulier"
 */
export function formatRole(role: string) {
  return role
    .split("-")
    .map((word) => {
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

/**
 * Normalize a role string by converting it to lowercase and removing any
 * diacritics (accents, umlauts, etc.).
 *
 * @param role The role string to normalize
 * @returns A normalized role string
 * @example
 * normalizeRole("Aidant-Particuli r") // "aidant-particulier"
 */
export function normalizeRole(role: string) {
  return role
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
