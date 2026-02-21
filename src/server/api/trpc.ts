/**
 * YOU PROBABLY DON'T NEED TO EDIT THIS FILE, UNLESS:
 * 1. You want to modify request context (see Part 1).
 * 2. You want to create a new middleware or type of procedure (see Part 3).
 *
 * TL;DR - This is where all the tRPC server stuff is created and plugged in.
 */
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { db } from "@/server/db";
import { lucia } from "@/server/auth";
import { cookies } from "next/headers";

/**
 * 1. CONTEXT
 *
 * This section defines the "contexts" that are available in the backend API.
 * We extract the session cookie here so every API call knows who the user is.
 */
export const createTRPCContext = async (opts: { headers: Headers }) => {
  // Get the session ID from cookies
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(lucia.sessionCookieName)?.value ?? null;

  if (!sessionId) {
    return {
      db,
      user: null,
      session: null,
      ...opts,
    };
  }

  // Validate the session with Lucia
  const { user, session } = await lucia.validateSession(sessionId);

  return {
    db,
    user,
    session,
    ...opts,
  };
};

/**
 * 2. INITIALIZATION
 *
 * Initializes the tRPC API, connecting the context and transformer.
 */
const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

/**
 * Create a server-side caller factory.
 */
export const createCallerFactory = t.createCallerFactory;

/**
 * 3. ROUTER & PROCEDURE FACTORIES
 */
export const createTRPCRouter = t.router;

/**
 * Public (unauthenticated) procedure
 * Use this for things like Login or Signup where no user is needed.
 */
export const publicProcedure = t.procedure;

/**
 * Protected (authenticated) procedure
 * If the user isn't logged in, this throws an UNAUTHORIZED error automatically.
 */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session || !ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: {
      // infers the `session` and `user` as non-nullable for downstream use
      session: { ...ctx.session },
      user: { ...ctx.user },
    },
  });
});

/**
 * Admin procedure (Requirement 2 - RBAC)
 * Step 1: Define Admin Middleware
 * This procedure extends protectedProcedure to ensure the user has the 'admin' role.
 */
export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  // Check the role stored in the verified session user object
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ 
      code: "FORBIDDEN",
      message: "Access Denied: You do not have the required administrative permissions."
    });
  }

  return next({
    ctx: {
      // Downstream procedures now know the user is an admin
      user: {
        ...ctx.user,
        role: "admin" as const,
      },
    },
  });
});