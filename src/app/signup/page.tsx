"use client";

import { useState } from "react";
import { signup } from "../auth/actions"; // Fixed path to resolve correctly
import Link from "next/link";

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    // Solution 1: Immediately lock the UI
    setLoading(true);
    setError(null);
    try {
      const result = await signup(formData);
      if (result?.error) {
        setError(result.error);
        setLoading(false); // Re-enable only if there is a fixable error
      }
      // Note: If successful, the server-side redirect handles the navigation.
      // We keep loading as 'true' to keep the UI locked during the redirect.
    } catch (e) {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl border border-gray-100">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900">Create Account</h1>
          <p className="mt-2 text-sm text-gray-600">
            Join the Task Manager community today.
          </p>
        </div>

        <form action={handleSubmit} className="mt-8 space-y-6">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600 border border-red-200">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700">Username</label>
              <input
                name="username"
                type="text"
                required
                disabled={loading} // Disable during submission
                className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all disabled:opacity-50 disabled:bg-gray-100"
                placeholder="choose_a_username"
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700">Password</label>
              <input
                name="password"
                type="password"
                required
                disabled={loading} // Disable during submission
                className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all disabled:opacity-50 disabled:bg-gray-100"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading} // Prevent double-clicks
            className="w-full rounded-lg bg-blue-600 py-3 font-bold text-white hover:bg-blue-700 disabled:bg-blue-400 transition-all shadow-md active:scale-95 flex justify-center items-center"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              "Sign Up"
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link href="/login" className={`font-semibold text-blue-600 hover:underline ${loading ? 'pointer-events-none opacity-50' : ''}`}>
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}