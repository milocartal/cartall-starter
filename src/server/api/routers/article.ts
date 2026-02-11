import { z } from "zod";
import { ArticleSchema } from "@/lib/models/Article";
import { toSlug, sanitizeContent } from "@/lib/utils";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure
} from "@/server/api/trpc";
import { db } from "@/server/db";
import { TRPCError } from "@trpc/server";

export const articleRouter = createTRPCRouter({
  create: protectedProcedure
    .input(ArticleSchema)
    .mutation(async ({ input }) => {
      const baseSlug = toSlug(input.title);

      const author = await db.user.findUnique({
        where: { id: input.authorId }
      });

      if (!author) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Auteur non trouvé"
        });
      }

      // Ensure the slug is unique by appending a number if necessary
      let uniqueSlug = baseSlug;

      // Check if slug exists and find a unique one
      const existingArticle = await db.article.count({
        where: { slug: uniqueSlug }
      });

      if (existingArticle > 0) {
        uniqueSlug = `${baseSlug}-${existingArticle + 1}`;
      }

      const article = await db.article.create({
        data: {
          title: input.title,
          bodyJson: input.bodyJson,
          bodyHtml: sanitizeContent(input.bodyHtml),
          bodyTxt: input.bodyTxt,
          status: input.status,
          author: { connect: { id: input.authorId } },
          publishedAt: input.status === "PUBLISHED" ? new Date() : null,
          slug: uniqueSlug
        }
      });

      return article;
    }),

  update: protectedProcedure
    .input(
      ArticleSchema.extend({
        id: z.string(),
        oldStatus: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED", "HIDDEN"])
      })
    )
    .mutation(async ({ input }) => {
      const article = await db.article.update({
        where: { id: input.id },
        data: {
          title: input.title,
          bodyJson: input.bodyJson,
          bodyHtml: sanitizeContent(input.bodyHtml),
          bodyTxt: input.bodyTxt,
          status: input.status,
          author: { connect: { id: input.authorId } },
          publishedAt:
            input.status === "PUBLISHED" && input.oldStatus !== "PUBLISHED"
              ? new Date()
              : input.status === "PUBLISHED"
                ? undefined
                : null
          // categoriesIds will be handled separately after update
        }
      });

      return article;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      const article = await db.article.delete({
        where: { id: input.id }
      });
      return article;
    }),

  getAll: publicProcedure.query(async () => {
    const articles = await db.article.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        author: true
      }
    });
    return articles;
  }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const article = await db.article.findUnique({
        where: { id: input.id },
        include: {
          author: true
        }
      });
      return article;
    }),

  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const article = await db.article.findUnique({
        where: { slug: input.slug },
        include: {
          author: true
        }
      });
      return article;
    }),

  getLatest: publicProcedure
    .input(
      z.object({ take: z.number().min(1, "Must be at least 1").optional() })
    )
    .query(async ({ input }) => {
      if (input.take && input.take > 50) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot take more than 50 articles at once"
        });
      }

      const articles = await db.article.findMany({
        orderBy: { createdAt: "desc" },
        take: input.take ?? 5
      });
      return articles;
    })
});
