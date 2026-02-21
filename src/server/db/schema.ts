import { sql } from "drizzle-orm";
import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
  uuid,
} from "drizzle-orm/pg-core";

// 1. Enums
export const statusEnum = pgEnum("status", ["pending", "in-progress", "completed"]);
export const roleEnum = pgEnum("role", ["user", "admin"]);
export const priorityEnum = pgEnum("priority", ["low", "medium", "high"]);

/**
 * 2. Users Table (Updated for OAuth Support)
 * password_hash is now optional to allow OAuth-only users.
 * google_id is added to map users to their Google accounts.
 */
export const users = pgTable("user", {
  id: text("id").primaryKey(), // Lucia uses text IDs by default
  username: varchar("username", { length: 31 }).notNull().unique(),
  
  // REQUIREMENT: Make password_hash nullable for OAuth users
  password_hash: text("password_hash"), 

  // REQUIREMENT: Store unique Google ID (sub)
  google_id: text("google_id").unique(),

  role: roleEnum("role").default("user").notNull(),
});

// 3. Sessions Table (Required by Lucia Auth)
export const sessions = pgTable("session", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", {
    withTimezone: true,
    mode: "date",
  }).notNull(),
});

// 4. Tasks Table (Updated with Ownership and Priority)
export const tasks = pgTable("task", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  status: statusEnum("status").default("pending").notNull(),
  priority: priorityEnum("priority").default("medium").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`CURRENT_TIMESTAMP`)
    .$onUpdate(() => new Date()),
});