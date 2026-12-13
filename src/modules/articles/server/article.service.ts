import "server-only";
import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { Prisma } from "@/generated/prisma";
import { db } from "@/server/db";
import { sanitizeContent } from "@/server/security/sanitize";
import { toSlug } from "@/lib/utils";
import { writeAuditLog } from "@/modules/audit/server/audit.service";
import type { ArticleInput } from "../schemas";
import { parseEditorContent } from "@/modules/editor/schema";

const author = { select: { name: true } } as const;
const publicWhere = { status: "PUBLISHED" } as const;
const publicSelect = {
  id: true,
  title: true,
  slug: true,
  status: true,
  publishedAt: true,
  bodyTxt: true,
  bodyHtml: true,
  createdAt: true,
  updatedAt: true,
  author
} as const;

function data(input: ArticleInput) {
  const content = parseEditorContent(input.bodyJson);
  return {
    title: input.title,
    bodyJson: JSON.stringify(content.state),
    bodyHtml: sanitizeContent(content.html),
    bodyTxt: content.text,
    status: input.status,
    imageFileIds: content.imageFileIds
  };
}

async function attachArticleImages(
  transaction: Prisma.TransactionClient,
  userId: string,
  articleId: string,
  imageFileIds: string[]
) {
  const eligible = imageFileIds.length
    ? await transaction.file.count({
        where: {
          id: { in: imageFileIds },
          ownerId: userId,
          purpose: "ARTICLE_IMAGE",
          status: "READY",
          OR: [{ articleId: null }, { articleId }]
        }
      })
    : 0;
  if (eligible !== imageFileIds.length) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Une image de l’article est absente, invalide ou non autorisée."
    });
  }
  await transaction.file.updateMany({
    where: {
      articleId,
      ...(imageFileIds.length ? { id: { notIn: imageFileIds } } : {})
    },
    data: { articleId: null }
  });
  if (imageFileIds.length) {
    await transaction.file.updateMany({
      where: { id: { in: imageFileIds } },
      data: { articleId }
    });
  }
}

export const articleService = {
  async create(userId: string, input: ArticleInput) {
    const base = toSlug(input.title) || "article";
    const articleData = data(input);
    const { imageFileIds, ...persistedData } = articleData;
    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${randomUUID().slice(0, 8)}`;
      try {
        return await db.$transaction(async (transaction) => {
          const article = await transaction.article.create({
            data: {
              ...persistedData,
              slug,
              authorId: userId,
              publishedAt: input.status === "PUBLISHED" ? new Date() : null
            }
          });
          await attachArticleImages(
            transaction,
            userId,
            article.id,
            imageFileIds
          );
          return article;
        });
      } catch (error) {
        if (
          !(error instanceof Prisma.PrismaClientKnownRequestError) ||
          error.code !== "P2002"
        )
          throw error;
      }
    }
    throw new TRPCError({
      code: "CONFLICT",
      message: "Impossible de générer un slug unique."
    });
  },
  async update(
    userId: string,
    id: string,
    input: ArticleInput,
    canManageAny = false
  ) {
    const articleData = data(input);
    const { imageFileIds, ...persistedData } = articleData;
    return db.$transaction(async (tx) => {
      const current = await tx.article.findFirst({
        where: { id, ...(canManageAny ? {} : { authorId: userId }) },
        select: { status: true, publishedAt: true, authorId: true }
      });
      if (!current) throw new TRPCError({ code: "NOT_FOUND" });
      await attachArticleImages(tx, current.authorId, id, imageFileIds);
      const updated = await tx.article.update({
        where: { id, ...(canManageAny ? {} : { authorId: userId }) },
        data: {
          ...persistedData,
          publishedAt:
            input.status === "PUBLISHED"
              ? (current.publishedAt ?? new Date())
              : null
        }
      });
      if (canManageAny) {
        await writeAuditLog(
          {
            actorId: userId,
            action: "article.update.admin",
            resourceType: "article",
            resourceId: id,
            metadata: { status: input.status }
          },
          tx
        );
      }
      return updated;
    });
  },
  async delete(userId: string, id: string, canManageAny = false) {
    return db.$transaction(async (tx) => {
      const result = await tx.article.deleteMany({
        where: { id, ...(canManageAny ? {} : { authorId: userId }) }
      });
      if (!result.count) throw new TRPCError({ code: "NOT_FOUND" });
      if (canManageAny) {
        await writeAuditLog(
          {
            actorId: userId,
            action: "article.delete.admin",
            resourceType: "article",
            resourceId: id
          },
          tx
        );
      }
      return { success: true };
    });
  },
  listPublic(take = 50) {
    return db.article
      .findMany({
        where: publicWhere,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        take,
        select: publicSelect
      })
      .then((items) =>
        items.map((item) => ({
          ...item,
          bodyHtml: item.bodyHtml ? sanitizeContent(item.bodyHtml) : null
        }))
      );
  },
  async listPublicPage(input: {
    page: number;
    pageSize: number;
    search?: string;
  }) {
    const where = {
      ...publicWhere,
      ...(input.search
        ? { title: { contains: input.search, mode: "insensitive" as const } }
        : {})
    };
    const [items, total] = await db.$transaction([
      db.article.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: publicSelect
      }),
      db.article.count({ where })
    ]);
    return {
      items: items.map((item) => ({
        ...item,
        bodyHtml: item.bodyHtml ? sanitizeContent(item.bodyHtml) : null
      })),
      total,
      page: input.page,
      pageSize: input.pageSize
    };
  },
  async getPublic(where: { id: string } | { slug: string }) {
    const article = await db.article.findFirst({
      where: { ...where, ...publicWhere },
      select: publicSelect
    });
    return article
      ? {
          ...article,
          bodyHtml: article.bodyHtml ? sanitizeContent(article.bodyHtml) : null
        }
      : null;
  },
  async listMinePage(
    userId: string,
    input: {
      page: number;
      pageSize: number;
      search?: string;
      status?: "DRAFT" | "PUBLISHED" | "HIDDEN" | "ARCHIVED";
      sort: "title" | "status" | "publishedAt" | "createdAt";
      order: "asc" | "desc";
    }
  ) {
    const where = {
      authorId: userId,
      ...(input.search
        ? { title: { contains: input.search, mode: "insensitive" as const } }
        : {}),
      ...(input.status ? { status: input.status } : {})
    };
    const [items, total] = await db.$transaction([
      db.article.findMany({
        where,
        orderBy: [{ [input.sort]: input.order }, { id: "desc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: { author }
      }),
      db.article.count({ where })
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize };
  },
  async mineOverview(userId: string) {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const [published, drafts, publishedThisMonth, publishedLastMonth, recent] =
      await db.$transaction([
        db.article.count({ where: { authorId: userId, status: "PUBLISHED" } }),
        db.article.count({ where: { authorId: userId, status: "DRAFT" } }),
        db.article.count({
          where: {
            authorId: userId,
            status: "PUBLISHED",
            publishedAt: { gte: thisMonth }
          }
        }),
        db.article.count({
          where: {
            authorId: userId,
            status: "PUBLISHED",
            publishedAt: { gte: lastMonth, lt: thisMonth }
          }
        }),
        db.article.findMany({
          where: { authorId: userId, status: "PUBLISHED" },
          orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
          take: 5,
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            publishedAt: true
          }
        })
      ]);
    return {
      published,
      drafts,
      publishedThisMonth,
      publishedLastMonth,
      recent
    };
  },
  async getMine(userId: string, slug: string) {
    const article = await db.article.findFirst({
      where: { authorId: userId, slug },
      include: { author }
    });
    return article
      ? {
          ...article,
          bodyHtml: article.bodyHtml ? sanitizeContent(article.bodyHtml) : null
        }
      : null;
  }
};
