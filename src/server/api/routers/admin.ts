import { z } from "zod";
import { createTRPCRouter, adminProcedure } from "../trpc";
import { users, tasks } from "../../db/schema";
import { eq, count } from "drizzle-orm";

/**
 * ADMIN ROUTER
 * Implements Step 2 of RBAC: System Oversight and User Management.
 * All procedures here require 'admin' role via adminProcedure.
 */
export const adminRouter = createTRPCRouter({
  
  /**
   * SYSTEM OVERSIGHT: getStats
   * Fetches high-level application metrics for the admin dashboard.
   */
  getStats: adminProcedure.query(async ({ ctx }) => {
    // 1. Fetch total counts using Drizzle's count() helper
    const userCountResult = await ctx.db.select({ value: count() }).from(users);
    const taskCountResult = await ctx.db.select({ value: count() }).from(tasks);
    
    // 2. Fetch status breakdown for tasks
    const statusStats = await ctx.db
      .select({ 
        status: tasks.status, 
        count: count() 
      })
      .from(tasks)
      .groupBy(tasks.status);

    return {
      totalUsers: userCountResult[0]?.value ?? 0,
      totalTasks: taskCountResult[0]?.value ?? 0,
      statusBreakdown: statusStats,
    };
  }),

  /**
   * USER MANAGEMENT: listUsers
   * Returns a list of all registered users.
   */
  listUsers: adminProcedure.query(async ({ ctx }) => {
    return await ctx.db.query.users.findMany({
      columns: {
        id: true,
        username: true,
        role: true,
        // password_hash is intentionally excluded for security
      },
      orderBy: (users, { asc }) => [asc(users.username)],
    });
  }),

  /**
   * USER MANAGEMENT: deleteUser
   * Allows an admin to remove a user account.
   * Note: The foreign key 'cascade' in schema.ts will automatically delete their tasks.
   */
  deleteUser: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Safety check: Prevent the current admin from deleting their own account
      if (input.id === ctx.user.id) {
        throw new Error("Self-preservation: You cannot delete your own admin account.");
      }

      return await ctx.db.delete(users).where(eq(users.id, input.id));
    }),
});