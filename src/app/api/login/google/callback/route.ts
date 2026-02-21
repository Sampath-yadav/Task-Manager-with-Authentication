import { google, lucia } from "@/server/auth";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { generateIdFromEntropySize } from "lucia";
import { cookies } from "next/headers";
import { OAuth2RequestError } from "arctic";

/**
 * GET /api/login/google/callback
 * Implements Safe Insertion and Enhanced Error Logging
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  
  const cookieStore = await cookies();
  const storedState = cookieStore.get("google_oauth_state")?.value ?? null;
  const codeVerifier = cookieStore.get("google_code_verifier")?.value ?? null;

  // 1. SECURITY VALIDATION
  if (!code || !state || !storedState || state !== storedState || !codeVerifier) {
    console.error("❌ OAuth Validation Failed: State mismatch or missing parameters.");
    return new Response("Security verification failed", { status: 400 });
  }

  try {
    // 2. EXCHANGE CODE FOR TOKENS
    const tokens = await google.validateAuthorizationCode(code, codeVerifier);
    
    // 3. FETCH PROFILE FROM GOOGLE
    // FIX: tokens.accessToken is a method in Arctic, so we call it with ()
    const googleResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.accessToken()}` }
    });
    
    const googleUser: { 
      sub: string; 
      name: string; 
      email: string; 
      picture?: string 
    } = await googleResponse.json();

    if (!googleUser.sub) {
      console.error("❌ Google Error: No unique ID (sub) returned from Google.");
      return new Response("Failed to retrieve user info", { status: 500 });
    }

    // 4. CHECK FOR EXISTING USER
    let existingUser;
    try {
      existingUser = await db.query.users.findFirst({
        where: eq(users.google_id, googleUser.sub)
      });
    } catch (queryError) {
      console.error("❌ DATABASE QUERY FAILED: Likely missing 'google_id' column.", queryError);
      return new Response("Database error: Ensure 'npx drizzle-kit push' was successful.", { status: 500 });
    }

    if (existingUser) {
      const session = await lucia.createSession(existingUser.id, {});
      const sessionCookie = lucia.createSessionCookie(session.id);
      cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
      return new Response(null, { status: 302, headers: { Location: "/" } });
    }

    // 5. CREATE NEW USER (SAFE INSERTION)
    const userId = generateIdFromEntropySize(10);
    
    /**
     * SAFE USERNAME LOGIC:
     * Google doesn't always provide a 'name'. We fallback to the email prefix 
     * to prevent a 'NOT NULL' database constraint violation.
     */
    const fallbackUsername = googleUser.email?.split("@")[0] ?? `user_${userId}`;
    const usernameBase = googleUser.name?.trim() || fallbackUsername;
    const username = usernameBase.slice(0, 31);

    try {
      await db.insert(users).values({
        id: userId,
        username: username,
        google_id: googleUser.sub,
        role: "user"
      });
    } catch (insertError) {
      console.error("❌ DATABASE INSERT FAILED:", insertError);
      return new Response("Failed to create user. The username might already exist.", { status: 500 });
    }

    // 6. INITIALIZE SESSION
    const session = await lucia.createSession(userId, {});
    const sessionCookie = lucia.createSessionCookie(session.id);
    cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    
    return new Response(null, { status: 302, headers: { Location: "/" } });

  } catch (e) {
    console.error("❌ OAUTH PROCESS ERROR:", e);
    if (e instanceof OAuth2RequestError) {
      return new Response("Invalid code or client credentials", { status: 400 });
    }
    return new Response("Internal Server Error", { status: 500 });
  }
}