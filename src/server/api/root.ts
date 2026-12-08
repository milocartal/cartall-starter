import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { articleRouter } from "@/server/api/routers/article";
import { userRouter } from "@/server/api/routers/user";
import { auditRouter } from "@/server/api/routers/audit";
import { adminRouter } from "@/server/api/routers/admin";
import { organizationRouter } from "@/server/api/routers/organization";
import { storageRouter } from "@/server/api/routers/storage";
import { billingRouter } from "@/server/api/routers/billing";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  article: articleRouter,
  billing: billingRouter,
  admin: adminRouter,
  audit: auditRouter,
  organization: organizationRouter,
  storage: storageRouter,
  user: userRouter
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.post.all();
 *       ^? Post[]
 */
export const createCaller = createCallerFactory(appRouter);
