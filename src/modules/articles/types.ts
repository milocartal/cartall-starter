import { Visibility, type Prisma } from "@/generated/prisma";

const visibilityDisplayNames: Record<Visibility, string> = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publié",
  HIDDEN: "Caché",
  ARCHIVED: "Archivé"
};

export function getVisibilityDisplayName(status: Visibility) {
  return visibilityDisplayNames[status];
}

export type ArticleWithAll = Prisma.ArticleGetPayload<{
  include: { author: { select: { name: true } } };
}>;

export type ArticleWithAuthor = Prisma.ArticleGetPayload<{
  select: {
    id: true;
    title: true;
    slug: true;
    status: true;
    publishedAt: true;
    bodyTxt: true;
    bodyHtml: true;
    createdAt: true;
    updatedAt: true;
    author: { select: { name: true } };
  };
}>;
