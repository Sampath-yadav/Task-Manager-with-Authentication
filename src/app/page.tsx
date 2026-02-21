import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Suspense } from "react";
// Using relative paths to ensure robust resolution and avoid build errors
import { lucia } from "../server/auth";
import { LogoutButton } from "~/app/auth/LogoutButton";
import TaskDashboardClient from "./_components/task-dashboard-client";

/**
 * SERVER COMPONENT - DASHBOARD ISOLATION GUARD
 * Final part of Step 3: The Key Strategy.
 * This component acts as the primary gatekeeper for the application.
 */
export default async function Home() {
  // 1. Validate Session Server-Side
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(lucia.sessionCookieName)?.value ?? null;

  if (!sessionId) {
    return redirect("/login");
  }

  const { user } = await lucia.validateSession(sessionId);

  if (!user) {
    return redirect("/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Navigation Bar */}
      <nav className="border-b bg-white/80 backdrop-blur-md px-6 py-4 shadow-sm sticky top-0 z-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-200">
              <span className="text-xl leading-none">🚀</span>
            </div>
            <h1 className="text-xl font-black tracking-tighter text-slate-900">TaskPro</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold capitalize leading-none mb-1 text-slate-900">{user.username}</p>
              <p className="text-[9px] font-black uppercase text-blue-500 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 inline-block">
                {user.role}
              </p>
            </div>
            
            {/* SECURE LOGOUT: Triggers the Nuclear Memory Purge (Step 2) */}
            <LogoutButton />
          </div>
        </div>
      </nav>

      {/* Main Dashboard Content */}
      <div className="mx-auto max-w-6xl p-6 md:p-10">
        {/**
         * THE "KEY" STRATEGY (Full-Stack Isolation):
         * key={user.id} is the most critical line for UI security.
         * * Logic: In React, if a component's key changes, the component is 
         * UNMOUNTED and DESTROYED. By using the user.id, we guarantee that 
         * User B will NEVER see User A's DOM elements or state.
         */}
        <Suspense 
          key={user.id} 
          fallback={
            <div className="w-full space-y-4 animate-pulse">
              <div className="h-12 bg-slate-200 rounded-2xl w-1/4"></div>
              <div className="h-64 bg-slate-200 rounded-[2rem]"></div>
            </div>
          }
        >
          <TaskDashboardClient user={user} />
        </Suspense>
      </div>
    </main>
  );
}