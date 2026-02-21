import { Lucia } from "lucia";
import { DrizzlePostgreSQLAdapter } from "@lucia-auth/adapter-drizzle";
import { cookies } from "next/headers";
import { db } from "@/server/db";
import { sessions, users } from "@/server/db/schema";
import { Google } from "arctic"; // Added: OAuth2 library for Google

/**
 * The adapter connects Lucia to your Drizzle database.
 * It uses the 'sessions' and 'users' tables defined in your schema.ts.
 */
const adapter = new DrizzlePostgreSQLAdapter(db, sessions, users);

/**
 * We initialize Lucia here.
 * Updated: Included 'google_id' in the attribute mapping.
 */
export const lucia = new Lucia(adapter, {
  sessionCookie: {
    attributes: {
      // Set to true in production (HTTPS)
      secure: process.env.NODE_ENV === "production",
    },
  },
  getUserAttributes: (attributes) => {
    return {
      username: attributes.username,
      role: attributes.role,
      google_id: attributes.google_id, // Added: Map google_id from DB
    };
  },
});

/**
 * GOOGLE PROVIDER INITIALIZATION
 * This handles the OAuth handshake using credentials from your .env file.
 */
export const google = new Google(
  process.env.GOOGLE_CLIENT_ID!,
  process.env.GOOGLE_CLIENT_SECRET!,
  "http://localhost:3000/api/login/google/callback"
);

export async function validateRequest() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(lucia.sessionCookieName)?.value ?? null;

  if (!sessionId) {
    return { user: null, session: null };
  }

  return await lucia.validateSession(sessionId);
}

/**
 * This block provides TypeScript support for the user object.
 */
declare module "lucia" {
  interface Register {
    Lucia: typeof lucia;
    DatabaseUserAttributes: DatabaseUserAttributes;
  }
}

interface DatabaseUserAttributes {
  username: string;
  role: "user" | "admin";
  google_id: string | null; // Added: Recognize google_id in user object
}