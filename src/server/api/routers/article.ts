import { z } from "zod";
import { articleInput } from "@/modules/articles/schemas";
import { articleService } from "@/modules/articles/server/article.service";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "@/server/api/trpc";

const id = z.object({ id: z.string().min(1).max(200) });
const slug = z.object({ slug: z.string().min(1).max(200) });
export const articleRouter = createTRPCRouter({
  create: protectedProcedure.input(articleInput).mutation(({ ctx, input }) => articleService.create(ctx.session.user.id, input)),
  update: protectedProcedure.input(articleInput.extend(id.shape)).mutation(({ ctx, input }) => articleService.update(ctx.session.user.id, input.id, input)),
  delete: protectedProcedure.input(id).mutation(({ ctx, input }) => articleService.delete(ctx.session.user.id, input.id)),
  getAll: publicProcedure.query(() => articleService.listPublic()),
  getById: publicProcedure.input(id).query(({ input }) => articleService.getPublic(input)),
  getBySlug: publicProcedure.input(slug).query(({ input }) => articleService.getPublic(input)),
  getLatest: publicProcedure.input(z.object({ take: z.number().int().min(1).max(50).default(5) })).query(({ input }) => articleService.listPublic(input.take)),
  listMine: protectedProcedure.query(({ ctx }) => articleService.listMine(ctx.session.user.id)),
  getMineBySlug: protectedProcedure.input(slug).query(({ ctx, input }) => articleService.getMine(ctx.session.user.id, input.slug))
});
