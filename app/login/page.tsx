
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
     const normalizedEmail = email.trim().toLowerCase();

const {
  data: { session },
  error: sessionError,
} = await supabase.auth.getSession();

if (sessionError) throw sessionError;

const user = session?.user;

if (user?.email?.toLowerCase() === normalizedEmail) {
  setMessage("You're already signed in with this email.");
  return;
}

      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) throw error;

        router.push("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
           emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (error) throw error;

        if (data.user && data.user.identities?.length === 0) {
          setMessage(
            "An account with this email may already exist. Please log in instead."
          );
          return;
        }

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setMessage("Check your email for a confirmation link.");
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  const params = new URLSearchParams(window.location.search);

  if (params.get("verified") === "true") {
    setIsLogin(true);
    setMessage("Email verified successfully! You can now log in.");
  } else if (params.get("error") === "verification_failed") {
    setIsLogin(true);
    setMessage("Email verification failed. Please request a new link.");
  }
}, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-950 px-4 text-white">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-2xl border border-gray-800 bg-gray-900 p-8"
      >
        <h1 className="text-3xl font-bold">
          {isLogin ? "Welcome back" : "Create an account"}
        </h1>

        <p className="text-sm text-gray-400">
          {isLogin
            ? "Log in to continue to your chatbot."
            : "Sign up to get started."}
        </p>

        <label className="block space-y-2">
          <span className="text-sm">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 p-3 outline-none focus:border-blue-500"
            placeholder="you@example.com"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm">Password</span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete={isLogin ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-gray-700 bg-gray-950 p-3 outline-none focus:border-blue-500"
            placeholder="At least 6 characters"
          />
        </label>

        {isLogin && (
          <p className="text-right text-sm">
            <button
              type="button"
              onClick={() => router.push("/forgot-password")}
              className="text-blue-400 hover:underline"
            >
              Forgot password?
            </button>
          </p>
        )}

        {message && (
          <p role="status" aria-live="polite" className="text-sm text-blue-300">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
        >
          {loading
            ? "Please wait..."
            : isLogin
              ? "Log in"
              : "Create account"}
        </button>

        <p className="text-center text-sm text-gray-400">
          {isLogin ? "New here?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage("");
            }}
            className="text-blue-400 hover:underline"
          >
            {isLogin ? "Sign up" : "Log in"}
          </button>
        </p>
      </form>
    </main>
  );
}
