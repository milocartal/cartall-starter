import { TRPCError } from "@trpc/server";
import { AccessControl, type Query } from "accesscontrol";
import type { Session } from "@/auth";

/**
 * Instance AccessControl pour gérer les permissions basées sur les rôles.
 * Définit les ressources et les actions autorisées pour chaque rôle.
 */
export const ac = new AccessControl();

/**
 * Ressources disponibles dans l'application.
 * Chaque ressource représente une entité métier qui peut être protégée.
 */
const resources = {
  article: "article",
  user: "user",
  userProfile: "userProfile"
} as const;

// Définition des permissions par rôle

/**
 * Rôle: Anonyme (non authentifié)
 * - Peut uniquement lire les articles publiés
 */
ac.grant("anonyme").readAny([resources.article]);

/**
 * Rôle: User (utilisateur authentifié)
 * - Hérite des permissions anonyme
 * - Peut gérer ses propres articles (CRUD)
 * - Peut gérer son profil (lecture et mise à jour)
 */
ac.grant("user")
  .extend("anonyme")
  .createOwn([resources.article])
  .readOwn([resources.article])
  .updateOwn([resources.article])
  .deleteOwn([resources.article])
  .readOwn([resources.userProfile])
  .updateOwn([resources.userProfile]);

/**
 * Rôle: Admin (administrateur)
 * - Hérite des permissions user
 * - Peut gérer tous les articles (CRUD)
 * - Peut gérer tous les utilisateurs (lecture, mise à jour, suppression)
 * - Peut gérer tous les profils
 */
ac.grant("admin")
  .extend("user")
  .readAny([resources.article, resources.user, resources.userProfile])
  .createAny([resources.article])
  .updateAny([resources.article, resources.user, resources.userProfile])
  .deleteAny([resources.article, resources.user]);

/**
 * Détermine les permissions disponibles pour une session donnée.
 *
 * @param session - La session de l'utilisateur (null si non authentifié)
 * @returns Query AccessControl avec les permissions appropriées
 *
 * @example
 * ```typescript
 * const session = await getSession();
 * const permission = can(session);
 * if (permission.readAny('article').granted) {
 *   // L'utilisateur peut lire les articles
 * }
 * ```
 */
export function can(session: Session | null): Query {
  // Utilisateur non authentifié
  if (!session) {
    return ac.can("anonyme");
  }

  // TODO: Implémenter la logique de récupération du rôle depuis la session/base de données
  // Pour le moment, tous les utilisateurs authentifiés sont considérés comme "user"
  // Pour avoir un admin, vous devrez ajouter un champ "role" dans votre modèle User

  const role = "user"; // ou "admin" selon la config utilisateur

  return ac.can(role);
}

/**
 * Type des actions disponibles sur les ressources.
 */
export type AccessAction = "read" | "create" | "update" | "delete";

/**
 * Vérifie qu'une session a la permission d'effectuer une action sur une ressource.
 * Lance une erreur TRPCError si la permission est refusée.
 *
 * @param session - La session de l'utilisateur
 * @param action - L'action à vérifier (read, create, update, delete)
 * @param resource - La ressource concernée
 * @returns L'objet permission si accordé
 * @throws {TRPCError} Code FORBIDDEN si la permission est refusée
 *
 * @example
 * ```typescript
 * // Dans un router tRPC
 * update: protectedProcedure
 *   .input(z.object({ id: z.string() }))
 *   .mutation(async ({ ctx, input }) => {
 *     ensurePermission(ctx.session, "update", "article");
 *     // L'utilisateur a la permission, on peut continuer
 *   })
 * ```
 */
export function ensurePermission(
  session: Session | null,
  action: AccessAction,
  resource: string,
  ownership: "any" | "own" = "any"
) {
  const query = can(session);

  let permission;

  if (ownership === "own") {
    permission =
      action === "read"
        ? query.readOwn(resource)
        : action === "create"
          ? query.createOwn(resource)
          : action === "update"
            ? query.updateOwn(resource)
            : query.deleteOwn(resource);
  } else {
    permission =
      action === "read"
        ? query.readAny(resource)
        : action === "create"
          ? query.createAny(resource)
          : action === "update"
            ? query.updateAny(resource)
            : query.deleteAny(resource);
  }

  if (!permission.granted) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `Vous n'avez pas la permission d'effectuer cette action`
    });
  }

  return permission;
}
