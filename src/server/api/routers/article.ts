import { z } from "zod";
import {
  articleInput,
  articleListInput,
  articleMineListInput
} from "@/modules/articles/schemas";
import { articleService } from "@/modules/articles/server/article.service";
import { isGlobalAdmin } from "@/modules/auth/permissions";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure
} from "@/server/api/trpc";

const id = z.object({ id: z.string().min(1).max(200) });
const slug = z.object({ slug: z.string().min(1).max(200) });
export const articleRouter = createTRPCRouter({
  create: protectedProcedure
    .input(articleInput)
    .mutation(({ ctx, input }) =>
      articleService.create(ctx.session.user.id, input)
    ),
  update: protectedProcedure
    .input(articleInput.extend(id.shape))
    .mutation(({ ctx, input }) =>
      articleService.update(
        ctx.session.user.id,
        input.id,
        input,
        isGlobalAdmin(ctx.session.user.role)
      )
    ),
  delete: protectedProcedure
    .input(id)
    .mutation(({ ctx, input }) =>
      articleService.delete(
        ctx.session.user.id,
        input.id,
        isGlobalAdmin(ctx.session.user.role)
      )
    ),
  getAll: publicProcedure.query(() => articleService.listPublic()),
  getById: publicProcedure
    .input(id)
    .query(({ input }) => articleService.getPublic(input)),
  getBySlug: publicProcedure
    .input(slug)
    .query(({ input }) => articleService.getPublic(input)),
  getLatest: publicProcedure
    .input(z.object({ take: z.number().int().min(1).max(50).default(5) }))
    .query(({ input }) => articleService.listPublic(input.take)),
  listPublic: publicProcedure
    .input(articleListInput.default({ page: 1, pageSize: 12 }))
    .query(({ input }) => articleService.listPublicPage(input)),
  listMine: protectedProcedure
    .input(
      articleMineListInput.default({
        page: 1,
        pageSize: 20,
        sort: "createdAt",
        order: "desc"
      })
    )
    .query(({ ctx, input }) =>
      articleService.listMinePage(ctx.session.user.id, input)
    ),
  mineOverview: protectedProcedure.query(({ ctx }) =>
    articleService.mineOverview(ctx.session.user.id)
  ),
  getMineBySlug: protectedProcedure
    .input(slug)
    .query(({ ctx, input }) =>
      articleService.getMine(ctx.session.user.id, input.slug)
    )
});
