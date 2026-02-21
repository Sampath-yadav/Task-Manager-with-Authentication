"use client";

import { useState } from "react";
// Using relative paths to ensure robust resolution in the build environment
import { logout } from "../../app/auth/actions";
import { api } from "../../trpc/react";
import { LogOut, Loader2 } from "lucide-react";

/**
 * LOGOUT BUTTON - THE "NUCLEAR" MEMORY PURGE
 * Part of Requirement 2: RBAC & Data Isolation.
 * This component ensures that absolutely zero data persists in the browser 
 * memory when switching between Admin and User accounts.
 */
export function LogoutButton() {
  const utils = api.useUtils();
  const [isPending, setIsPending] = useState(false);

  const handleLogout = async () => {
    setIsPending(true);
    
    try {
      /**
       * 1. TRPC CACHE INVALIDATION
       * Tells TanStack Query that all current data is "stale" or invalid.
       * This is the first line of defense against data ghosting.
       */
      await utils.invalidate();
      
      /**
       * 2. SERVER-SIDE SESSION TERMINATION
       * Calls the server action to:
       * - Invalidate the session in Supabase/Postgres.
       * - Clear the secure session cookie.
       * - Purge the Next.js Server Cache (via revalidatePath).
       */
      await logout();

      /**
       * 3. THE "NUCLEAR" RESET (Full Browser Reload)
       * We use window.location.href instead of router.push or router.refresh.
       * WHY: This forces the browser to discard the entire JavaScript state,
       * clearing all global variables, memory leaks, and React states. 
       * It ensures User B starts with a 100% empty environment.
       */
      window.location.href = "/login";
      
    } catch (error) {
      console.error("Logout failed:", error);
      setIsPending(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={isPending}
      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-600 transition-all bg-red-50 hover:bg-red-100 rounded-xl disabled:opacity-50 shadow-sm border border-red-100"
    >
      {isPending ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <LogOut className="w-4 h-4" />
      )}
      <span>{isPending ? "Purging Session..." : "Sign Out"}</span>
    </button>
  );
}