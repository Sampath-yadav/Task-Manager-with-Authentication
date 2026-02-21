import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { tasks } from "@/server/db/schema";
import { eq, and, desc } from "drizzle-orm";

/**
 * TASK ROUTER - REINFORCED API SHIELD (Software RLS)
 * This router implements Step 1 of the Full-Stack Isolation Strategy.
 * It ensures that the database query engine itself refuses to fetch 
 * or modify data not owned by the session user (unless they are an admin).
 */
export const taskRouter = createTRPCRouter({
  
  /**
   * CREATE: Automatic Ownership Binding
   * We ignore any userId from the frontend and strictly inject ctx.user.id.
   */
  createTask: protectedProcedure
    .input(z.object({ 
      title: z.string().min(1), 
      description: z.string().optional(),
      priority: z.enum(["low", "medium", "high"]).default("medium"),
    }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.insert(tasks).values({
        title: input.title,
        description: input.description,
        priority: input.priority,
        userId: ctx.user.id, // THE SHIELD: Verified Server-Side ID
      }).returning();
    }),

  /**
   * READ: Software-Level Row Security
   * The 'userFilter' acts as a mandatory filter that the frontend cannot override.
   */
  getTasks: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(50),
      cursor: z.string().nullish(), 
      status: z.enum(["pending", "in-progress", "completed"]).optional(),
      priority: z.enum(["low", "medium", "high"]).optional(),
    }))
    .query(async ({ ctx, input }) => {
      const { user, db } = ctx;
      
      /**
       * THE SHIELD LOGIC: 
       * If user is NOT 'admin', we force the filter: task.userId == user.id.
       * Even if the cache is stale on the client, the API will refuse to leak
       * other users' rows because this filter is generated on the server.
       */
      const userFilter = user.role === "admin" ? undefined : eq(tasks.userId, user.id);
      
      const filters = [
        userFilter,
        input.status ? eq(tasks.status, input.status) : undefined,
        input.priority ? eq(tasks.priority, input.priority) : undefined,
      ].filter((f): f is NonNullable<typeof f> => !!f);

      const items = await db.select()
        .from(tasks)
        .where(and(...filters))
        .limit(input.limit + 1)
        .orderBy(desc(tasks.createdAt));

      let nextCursor: typeof input.cursor = undefined;
      if (items.length > input.limit) {
        const nextItem = items.pop();
        nextCursor = nextItem!.id;
      }

      return {
        items,
        nextCursor,
      };
    }),

  /**
   * UPDATE STATUS: Ownership Verification
   */
  updateTask: protectedProcedure
    .input(z.object({ 
      id: z.string().uuid(), 
      status: z.enum(["pending", "in-progress", "completed"]) 
    }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.update(tasks)
        .set({ status: input.status })
        .where(
          and(
            eq(tasks.id, input.id),
            // THE SHIELD: Restricts update to owner or admin role
            ctx.user.role === "admin" ? undefined : eq(tasks.userId, ctx.user.id)
          )
        ).returning();
    }),

  /**
   * UPDATE DETAILS: Cross-User Protection
   */
  updateTaskDetails: protectedProcedure
    .input(z.object({ 
      id: z.string().uuid(),
      title: z.string().min(1),
      description: z.string().nullish(),
    }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.update(tasks)
        .set({ title: input.title, description: input.description })
        .where(
          and(
            eq(tasks.id, input.id),
            ctx.user.role === "admin" ? undefined : eq(tasks.userId, ctx.user.id)
          )
        ).returning();
    }),

  /**
   * DELETE: Mandatory Ownership Gate
   */
  deleteTask: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.db.delete(tasks)
        .where(
          and(
            eq(tasks.id, input.id),
            ctx.user.role === "admin" ? undefined : eq(tasks.userId, ctx.user.id)
          )
        ).returning();
    }),
});