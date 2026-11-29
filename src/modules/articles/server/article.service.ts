import "server-only";
import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { Prisma } from "@/generated/prisma";
import { db } from "@/server/db";
import { sanitizeContent } from "@/server/security/sanitize";
import { toSlug } from "@/lib/utils";
import { writeAuditLog } from "@/modules/audit/server/audit.service";
import type { ArticleInput } from "../schemas";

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
  return {
    title: input.title,
    bodyJson: input.bodyJson,
    bodyHtml: sanitizeContent(input.bodyHtml),
    bodyTxt: input.bodyTxt,
    status: input.status
  };
}

export const articleService = {
  async create(userId: string, input: ArticleInput) {
    const base = toSlug(input.title) || "article";
    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${randomUUID().slice(0, 8)}`;
      try {
        return await db.article.create({
          data: {
            ...data(input),
            slug,
            authorId: userId,
            publishedAt: input.status === "PUBLISHED" ? new Date() : null
          }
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
    return db.$transaction(async (tx) => {
      const current = await tx.article.findFirst({
        where: { id, ...(canManageAny ? {} : { authorId: userId }) },
        select: { status: true, publishedAt: true }
      });
      if (!current) throw new TRPCError({ code: "NOT_FOUND" });
      const updated = await tx.article.update({
        where: { id, ...(canManageAny ? {} : { authorId: userId }) },
        data: {
          ...data(input),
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
  listMine(userId: string) {
    return db.article.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: "desc" },
      include: { author }
    });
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
