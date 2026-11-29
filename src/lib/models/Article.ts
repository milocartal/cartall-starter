import { Visibility, type Prisma } from "@/generated/prisma";
import z from "zod";

/**
 * Schéma Zod pour valider les valeurs de visibilité d'un article.
 * Vérifie que la valeur fait partie de l'enum Visibility.
 */
const VisibilityEnum = z
  .enum(Visibility)
  .refine((value) => Object.values(Visibility).includes(value), {
    message: "La visibilité choisie n'est pas valide."
  });

/**
 * Mapping des statuts de visibilité vers leurs noms d'affichage en français.
 * @type {Record<Visibility, string>}
 */
const VisibleDisplayName: Record<Visibility, string> = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publié",
  HIDDEN: "Caché",
  ARCHIVED: "Archivé"
};

/**
 * Retourne le nom d'affichage en français d'un statut de visibilité.
 * @param {Visibility} status - Le statut de visibilité à convertir
 * @returns {string} Le nom d'affichage correspondant
 * @example
 * getVisibilityDisplayName('DRAFT') // returns "Brouillon"
 */
function getVisibilityDisplayName(status: Visibility): string {
  return VisibleDisplayName[status];
}

/**
 * Schéma de validation Zod pour les articles.
 * Définit la structure et les règles de validation pour créer ou modifier un article.
 *
 * @property {string} title - Titre de l'article (1-100 caractères)
 * @property {string} bodyTxt - Contenu en texte brut (1-10000 caractères)
 * @property {string} bodyHtml - Contenu au format HTML
 * @property {string} bodyJson - Contenu au format JSON (pour éditeur structuré)
 * @property {Visibility} status - Statut de visibilité de l'article
 * @property {string} [coverImageUrl] - URL optionnelle de l'image de couverture
 * @property {string} authorId - Identifiant de l'auteur
 * @property {string[]} [categoriesIds] - Identifiants optionnels des catégories
 */
const ArticleSchema = z.object({
  title: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Le titre est requis"
          : "Le titre doit être valide"
    })
    .min(1, {
      message: "Le titre ne peut pas être vide."
    })
    .max(100, {
      message: "Le titre ne peut pas dépasser 100 caractères."
    }),
  bodyTxt: z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? "Le contenu est requis"
          : "Le contenu doit être valide"
    })
    .min(1, {
      message: "Le contenu ne peut pas être vide."
    })
    .max(10000, {
      message: "Le contenu ne peut pas dépasser 10000 caractères."
    }),
  bodyHtml: z.string({
    error: (issue) =>
      issue.input === undefined
        ? "Le contenu est requis"
        : "Le contenu doit être valide"
  }),
  bodyJson: z.string({
    error: (issue) =>
      issue.input === undefined
        ? "Le contenu est requis"
        : "Le contenu doit être valide"
  }),
  status: VisibilityEnum,
  authorId: z.string({
    error: (issue) =>
      issue.input === undefined
        ? "L'auteur est requis"
        : "L'auteur doit être valide"
  })
});

/**
 * Type représentant un article avec toutes ses relations incluses.
 * Inclut l'auteur de l'article.
 */
type ArticleWithAll = Prisma.ArticleGetPayload<{
  include: {
    author: { select: { name: true } };
  };
}>;

/**
 * Type représentant un article avec son auteur.
 * Inclut les informations complètes de l'auteur.
 */
type ArticleWithAuthor = Prisma.ArticleGetPayload<{
  include: {
    author: { select: { name: true } };
  };
}>;

export {
  ArticleSchema,
  VisibilityEnum,
  getVisibilityDisplayName,
  type ArticleWithAll,
  type ArticleWithAuthor
};
