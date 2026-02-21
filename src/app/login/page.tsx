"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "../auth/actions";
import Link from "next/link";

/**
 * GOOGLE ICON ASSET
 * Following official branding guidelines for the "G" logo.
 */
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

/**
 * LOGIN COMPONENT CONTENT
 * Handles search parameters, local auth, and social auth trigger.
 */
function LoginContent() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("signup") === "success") {
      setShowSuccess(true);
    }
  }, [searchParams]);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    setShowSuccess(false);

    try {
      const result = await login(formData);
      if (result?.error) {
        setError(result.error);
        setLoading(false);
      }
    } catch (e) {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl border border-gray-100">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Welcome Back</h1>
        <p className="mt-2 text-sm text-gray-600">
          Sign in to manage your tasks efficiently.
        </p>
      </div>

      <div className="mt-8 space-y-6">
        {/* REQUIREMENT: Google OAuth Trigger */}
        <a
          href="/api/login/google"
          className="flex items-center justify-center gap-3 w-full rounded-xl border border-gray-200 bg-white p-3.5 font-bold text-gray-700 shadow-sm transition-all hover:bg-gray-50 active:scale-[0.98]"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </a>

        {/* REQUIREMENT: Visual Separator */}
        <div className="relative flex items-center py-2">
          <div className="flex-grow border-t border-gray-100"></div>
          <span className="mx-4 flex-shrink text-xs font-black uppercase tracking-widest text-gray-300">
            OR
          </span>
          <div className="flex-grow border-t border-gray-100"></div>
        </div>

        <form action={handleSubmit} className="space-y-6">
          {showSuccess && (
            <div className="rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700 border border-emerald-100 flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-500">
              <span className="text-lg">✅</span>
              Account created! Please sign in to verify your credentials.
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-600 border border-red-100">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase text-gray-400 mb-1 ml-1">Username</label>
              <input
                name="username"
                type="text"
                required
                disabled={loading}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-gray-900 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 outline-none transition-all disabled:opacity-50"
                placeholder="your_username"
              />
            </div>
            
            <div>
              <label className="block text-xs font-black uppercase text-gray-400 mb-1 ml-1">Password</label>
              <input
                name="password"
                type="password"
                required
                disabled={loading}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-gray-900 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 outline-none transition-all disabled:opacity-50"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-4 font-bold text-white hover:bg-blue-700 disabled:bg-blue-300 transition-all shadow-lg shadow-blue-100 active:scale-95"
          >
            {loading ? "Verifying..." : "Sign In"}
          </button>
        </form>
      </div>

      <p className="mt-8 text-center text-sm text-gray-600 font-medium">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-bold text-blue-600 hover:text-blue-700 transition-colors">
          Create one
        </Link>
      </p>
    </div>
  );
}

/**
 * MAIN PAGE EXPORT
 * Maintains the required Suspense boundary for useSearchParams.
 */
export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6 font-sans">
      <Suspense fallback={<div className="text-slate-400 animate-pulse font-bold">Loading secure portal...</div>}>
        <LoginContent />
      </Suspense>
    </main>
  );
}