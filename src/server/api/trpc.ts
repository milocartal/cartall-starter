/**
 * YOU PROBABLY DON'T NEED TO EDIT THIS FILE, UNLESS:
 * 1. You want to modify request context (see Part 1).
 * 2. You want to create a new middleware or type of procedure (see Part 3).
 *
 * TL;DR - This is where all the tRPC server stuff is created and plugged in. The pieces you will
 * need to use are documented accordingly near the end.
 */

import { initTRPC, TRPCError } from "@trpc/server";
import { randomUUID } from "node:crypto";
import superjson from "superjson";
import { z, ZodError } from "zod";

import { auth } from "@/auth";
import { db } from "@/server/db";
import { isGlobalAdmin } from "@/modules/auth/permissions";
import { logger } from "@/server/logger";

/**
 * 1. CONTEXT
 *
 * This section defines the "contexts" that are available in the backend API.
 *
 * These allow you to access things when processing a request, like the database, the session, etc.
 *
 * This helper generates the "internals" for a tRPC context. The API handler and RSC clients each
 * wrap this and provides the required context.
 *
 * @see https://trpc.io/docs/server/context
 */
export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({ headers: opts.headers });

  return {
    db,
    session,
    requestId: opts.headers.get("x-request-id") ?? randomUUID(),
    ...opts
  };
};

/**
 * 2. INITIALIZATION
 *
 * This is where the tRPC API is initialized, connecting the context and transformer. We also parse
 * ZodErrors so that you get typesafety on the frontend if your procedure fails due to validation
 * errors on the backend.
 */
const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    const isInternalError = error.code === "INTERNAL_SERVER_ERROR";
    return {
      ...shape,
      message: isInternalError
        ? "Une erreur interne est survenue."
        : shape.message,
      data: {
        ...shape.data,
        zodError:
          error.code === "BAD_REQUEST" && error.cause instanceof ZodError
            ? error.cause.flatten()
            : null
      }
    };
  }
});

/**
 * Create a server-side caller.
 *
 * @see https://trpc.io/docs/server/server-side-calls
 */
export const createCallerFactory = t.createCallerFactory;

/**
 * 3. ROUTER & PROCEDURE (THE IMPORTANT BIT)
 *
 * These are the pieces you use to build your tRPC API. You should import these a lot in the
 * "/src/server/api/routers" directory.
 */

/**
 * This is how you create new routers and sub-routers in your tRPC API.
 *
 * @see https://trpc.io/docs/router
 */
export const createTRPCRouter = t.router;

/**
 * Middleware for timing procedure execution and adding an artificial delay in development.
 *
 * You can remove this if you don't like it, but it can help catch unwanted waterfalls by simulating
 * network latency that would occur in production but not in local development.
 */
const timingMiddleware = t.middleware(async ({ ctx, next, path }) => {
  const start = Date.now();

  if (t._config.isDev) {
    // artificial delay in dev
    const waitMs = Math.floor(Math.random() * 400) + 100;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }

  const result = await next();

  const end = Date.now();
  logger.info(
    { path, durationMs: end - start, requestId: ctx.requestId },
    "tRPC request completed"
  );

  return result;
});

/**
 * Public (unauthenticated) procedure
 *
 * This is the base piece you use to build new queries and mutations on your tRPC API. It does not
 * guarantee that a user querying is authorized, but you can still access user session data if they
 * are logged in.
 */
export const publicProcedure = t.procedure.use(timingMiddleware);

/**
 * Protected (authenticated) procedure
 *
 * If you want a query or mutation to ONLY be accessible to logged in users, use this. It verifies
 * the session is valid and guarantees `ctx.session.user` is not null.
 *
 * @see https://trpc.io/docs/procedures
 */
export const protectedProcedure = t.procedure
  .use(timingMiddleware)
  .use(({ ctx, next }) => {
    if (!ctx.session?.user) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }
    return next({
      ctx: {
        // infers the `session` as non-nullable
        session: { ...ctx.session, user: ctx.session.user }
      }
    });
  });

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isGlobalAdmin(ctx.session.user.role)) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
  return next({ ctx });
});

const organizationScope = z.object({ organizationId: z.string().min(1) });

/**
 * Requires an explicit organization id and verifies membership before the
 * procedure can access organization-scoped data. Never infer this boundary
 * from a client-controlled active organization cookie.
 */
export const organizationProcedure = protectedProcedure.use(
  async ({ ctx, next, getRawInput }) => {
    const parsed = organizationScope.safeParse(await getRawInput());
    if (!parsed.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "L'organisation est requise."
      });
    }

    const member = await ctx.db.member.findUnique({
      where: {
        organizationId_userId: {
          organizationId: parsed.data.organizationId,
          userId: ctx.session.user.id
        }
      }
    });
    if (!member) throw new TRPCError({ code: "FORBIDDEN" });

    return next({ ctx: { ...ctx, member } });
  }
);

export const organizationManagerProcedure = organizationProcedure.use(
  ({ ctx, next }) => {
    const roles = ctx.member.role.split(",").map((role) => role.trim());
    if (!roles.some((role) => role === "owner" || role === "admin")) {
      throw new TRPCError({ code: "FORBIDDEN" });
    }
    return next({ ctx });
  }
);
