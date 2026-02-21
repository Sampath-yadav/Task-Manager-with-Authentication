import { adminRouter } from "@/server/api/routers/admin";
import { taskRouter } from "@/server/api/routers/task";
import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";

/**
 * This is the primary router for your server.
 * * All routers added in /api/routers should be manually added here.
 * This ensures they are included in the generated API types for the frontend.
 */
export const appRouter = createTRPCRouter({
  /**
   * TASK NAMESPACE:
   * Handles user-specific and global task CRUD operations.
   */
  task: taskRouter,

  /**
   * ADMIN NAMESPACE:
   * Requirement 2: RBAC - Provides system oversight and user management.
   * Access is restricted via adminProcedure.
   */
  admin: adminRouter,
});

// Export type definition of API to be used by the client-side trpc hooks
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * This allows calling API procedures directly from Server Components.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.admin.getStats();
 */
export const createCaller = createCallerFactory(appRouter);