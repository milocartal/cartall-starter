import "server-only";
import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { Prisma } from "@/generated/prisma";
import { db } from "@/server/db";
import { sanitizeContent } from "@/server/security/sanitize";
import { toSlug } from "@/lib/utils";
import type { ArticleInput } from "../schemas";

const author = { select: { name: true } } as const;
const publicWhere = { status: "PUBLISHED" } as const;

function data(input: ArticleInput) {
  return { title: input.title, bodyJson: input.bodyJson, bodyHtml: sanitizeContent(input.bodyHtml), bodyTxt: input.bodyTxt, status: input.status };
}

export const articleService = {
  async create(userId: string, input: ArticleInput) {
    const base = toSlug(input.title) || "article";
    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${randomUUID().slice(0, 8)}`;
      try {
        return await db.article.create({ data: { ...data(input), slug, authorId: userId, publishedAt: input.status === "PUBLISHED" ? new Date() : null } });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
      }
    }
    throw new TRPCError({ code: "CONFLICT", message: "Impossible de générer un slug unique." });
  },
  async update(userId: string, id: string, input: ArticleInput) {
    return db.$transaction(async tx => {
      const current = await tx.article.findFirst({ where: { id, authorId: userId }, select: { status: true, publishedAt: true } });
      if (!current) throw new TRPCError({ code: "NOT_FOUND" });
      return tx.article.update({ where: { id, authorId: userId }, data: { ...data(input), publishedAt: input.status === "PUBLISHED" ? current.publishedAt ?? new Date() : null } });
    });
  },
  async delete(userId: string, id: string) {
    const result = await db.article.deleteMany({ where: { id, authorId: userId } });
    if (!result.count) throw new TRPCError({ code: "NOT_FOUND" });
    return { success: true };
  },
  listPublic(take = 50) {
    return db.article.findMany({ where: publicWhere, orderBy: [{ publishedAt: "desc" }, { id: "desc" }], take, include: { author } });
  },
  getPublic(where: { id: string } | { slug: string }) {
    return db.article.findFirst({ where: { ...where, ...publicWhere }, include: { author } });
  },
  listMine(userId: string) {
    return db.article.findMany({ where: { authorId: userId }, orderBy: { createdAt: "desc" }, include: { author } });
  },
  getMine(userId: string, slug: string) {
    return db.article.findFirst({ where: { authorId: userId, slug }, include: { author } });
  }
};
