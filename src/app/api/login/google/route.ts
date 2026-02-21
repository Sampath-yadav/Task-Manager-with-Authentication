import { generateState, generateCodeVerifier } from "arctic";
import { google } from "@/server/auth";
import { cookies } from "next/headers";

export async function GET(): Promise<Response> {
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  
  // Create the secure URL for Google's consent screen
  const url = google.createAuthorizationURL(state, codeVerifier, ["profile", "email"]);

  const cookieStore = await cookies();

  // 1. Store 'state' to verify the response on callback
  cookieStore.set("google_oauth_state", state, {
    path: "/",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: 60 * 10, // 10 minutes
    sameSite: "lax"
  });

  // 2. Store 'code_verifier' required for PKCE token exchange
  cookieStore.set("google_code_verifier", codeVerifier, {
    path: "/",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: 60 * 10,
    sameSite: "lax"
  });

  // Redirect the user to Google
  return Response.redirect(url);
}
