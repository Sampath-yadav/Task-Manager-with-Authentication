"use server";

import { hash, verify } from "@node-rs/argon2";
import { lucia } from "@/server/auth";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { generateIdFromEntropySize } from "lucia";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache"; // Import for cache purging

/**
 * SIGNUP ACTION
 */
export async function signup(formData: FormData) {
  const rawUsername = formData.get("username");
  const password = formData.get("password");

  if (typeof rawUsername !== "string" || rawUsername.length < 3 || rawUsername.length > 31) {
    return { error: "Username must be between 3 and 31 characters." };
  }
  if (typeof password !== "string" || password.length < 6 || password.length > 255) {
    return { error: "Password must be at least 6 characters." };
  }

  const username = rawUsername.toLowerCase().trim();

  const passwordHash = await hash(password, {
    memoryCost: 19456,
    timeCost: 2,
    outputLen: 32,
    parallelism: 1,
  });
  
  const userId = generateIdFromEntropySize(10);

  try {
    await db.insert(users).values({
      id: userId,
      username: username,
      password_hash: passwordHash,
      role: "user",
    });
  } catch (e: any) {
    console.error(">>> [SIGNUP ERROR]:", e);
    if (e.code === "23505" || e.message?.includes("unique_violation")) {
      return { error: "Username is already taken." };
    }
    return { error: "A registration error occurred." };
  }

  return redirect("/login?signup=success"); 
}

/**
 * LOGIN ACTION
 */
export async function login(formData: FormData) {
  const rawUsername = formData.get("username");
  const password = formData.get("password");

  if (typeof rawUsername !== "string" || typeof password !== "string") {
    return { error: "Invalid credentials format." };
  }

  const username = rawUsername.toLowerCase().trim();

  try {
    const existingUser = await db.query.users.findFirst({
      where: eq(users.username, username),
    });

    if (!existingUser) {
      return { error: "Incorrect username or password." };
    }

    const validPassword = await verify(existingUser.password_hash, password);
    
    if (!validPassword) {
      return { error: "Incorrect username or password." };
    }

    const session = await lucia.createSession(existingUser.id, {});
    const sessionCookie = lucia.createSessionCookie(session.id);
    
    const cookieStore = await cookies();
    cookieStore.set(
      sessionCookie.name,
      sessionCookie.value,
      sessionCookie.attributes
    );
  } catch (e: any) {
    console.error(">>> [LOGIN ERROR]:", e);
    return { error: "An authentication error occurred. Please try again." };
  }

  return redirect("/");
}

/**
 * LOGOUT ACTION (Updated for Cache Persistence Fix)
 * Goal: Invalidate session and purge the Next.js server-side/router cache.
 */
export async function logout() {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(lucia.sessionCookieName)?.value ?? null;
    
    if (!sessionId) return redirect("/login");

    /**
     * 1. DATABASE INVALIDATION:
     * Removes the session record from Supabase/DB.
     */
    await lucia.invalidateSession(sessionId);

    /**
     * 2. COOKIE CLEARANCE:
     * Overwrites the browser's session cookie.
     */
    const sessionCookie = lucia.createBlankSessionCookie();
    cookieStore.set(
      sessionCookie.name,
      sessionCookie.value,
      sessionCookie.attributes
    );

    /**
     * 3. CACHE INVALIDATION (The "Clean Slate" Fix):
     * Force-purges the Next.js Client-side Router Cache and Data Cache.
     * revalidatePath("/", "layout") ensures the entire site's memory is dumped
     * so the next user doesn't see "ghost" data from the previous user.
     */
    revalidatePath("/", "layout");

  } catch (e: any) {
    console.error(">>> [LOGOUT ERROR]:", e);
  }

  /**
   * 4. HARD REDIRECT:
   * Triggers a fresh navigation to the login screen.
   */
  return redirect("/login");
}