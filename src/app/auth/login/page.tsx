"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { BuddyLogo } from "@/components/buddy/buddy-logo";
import { AlertCircle } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDisabledNotice = searchParams.get("disabled") === "1";
  const nextUrl = searchParams.get("next") || "";

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    isDisabledNotice
      ? "Your account has been disabled by an administrator. Please contact the organizers."
      : null
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result?.error) {
        setError(result.error.message || "Invalid email or password.");
        setLoading(false);
        return;
      }

      const target = nextUrl
        ? `/auth/post-login?next=${encodeURIComponent(nextUrl)}`
        : "/auth/post-login";
      router.push(target);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : typeof err === "object" &&
            err !== null &&
            "message" in err &&
            typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Invalid email or password.";
      setError(message);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#0B162C] text-[#F8FAFF]">
      <div className="w-full max-w-md bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-8">
          <BuddyLogo size="sm" className="justify-center mb-4" />
          <h1 className="font-serif text-3xl font-bold text-[#F8FAFF]">Sign in</h1>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-950/60 border border-red-500/40 rounded-lg text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-2"
            >
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="login-password"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C]"
              >
                Password
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-xs font-medium text-[#FB923C] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#3B82F6]/20 text-center text-sm text-[#F8FAFF]/70">
          New to Buddy Connect?{" "}
          <Link href="/auth/register" className="text-[#FB923C] font-semibold hover:underline">
            Create free account
          </Link>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-xs text-[#F8FAFF]/55 hover:text-[#FB923C]">
            ← Back to Buddy Connect home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0B162C]" />}>
      <LoginForm />
    </Suspense>
  );
}
