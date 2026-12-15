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

  const [email, setEmail] = useState("");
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
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid email or password.");
        setLoading(false);
        return;
      }

      const target = nextUrl
        ? `/auth/post-login?next=${encodeURIComponent(nextUrl)}`
        : "/auth/post-login";
      router.push(target);
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#111111] text-[#FFF9EF]">
      <div className="w-full max-w-md bg-[#1A1512] border border-[#D4A72C]/30 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <BuddyLogo size="sm" className="justify-center mb-4" />
          <h1 className="font-serif text-3xl font-bold text-[#FFF9EF]">Sign in</h1>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-950/60 border border-red-500/40 rounded-lg text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-2">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] placeholder-[#FFF9EF]/40 focus:outline-none focus:border-[#E5BE45]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45]">
                Password
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-xs font-medium text-[#E5BE45] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] placeholder-[#FFF9EF]/40 focus:outline-none focus:border-[#E5BE45]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3 bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#D4A72C]/20 text-center text-sm text-[#FFF9EF]/70">
          New to Buddy Connect?{" "}
          <Link href="/auth/register" className="text-[#E5BE45] font-semibold hover:underline">
            Create free account
          </Link>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-xs text-[#FFF9EF]/55 hover:text-[#E5BE45]">
            ← Back to Buddy Connect home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#111111]" />}>
      <LoginForm />
    </Suspense>
  );
}
