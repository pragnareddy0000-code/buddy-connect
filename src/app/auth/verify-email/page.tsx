"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { BuddyLogo } from "@/components/buddy/buddy-logo";
import { AlertCircle, MailCheck } from "lucide-react";

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();

  const [emailInput, setEmailInput] = useState(searchParams.get("email") || "");
  const email = emailInput || session?.user?.email || "";
  const [otp, setOtp] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    setLoading(true);

    try {
      const { error: verifyErr } = await authClient.emailOtp.verifyEmail({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });

      if (verifyErr) {
        setError(verifyErr.message || "Invalid or expired verification code.");
        setLoading(false);
        return;
      }

      setStatus("Email verified! Redirecting to your Buddy Connect setup...");
      router.push("/register");
      router.refresh();
    } catch {
      setError("Could not verify code. Please try again.");
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setStatus(null);
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    const { error: resendErr } = await authClient.emailOtp.sendVerificationOtp({
      email: email.trim().toLowerCase(),
      type: "email-verification",
    });

    if (resendErr) {
      setError(resendErr.message || "Failed to send verification code.");
      return;
    }
    setStatus("A fresh verification code was sent to your inbox.");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#111111] text-[#FFF9EF]">
      <div className="w-full max-w-md bg-[#1A1512] border border-[#D4A72C]/30 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <BuddyLogo size="sm" className="justify-center mb-4" />
          <div className="w-12 h-12 rounded-full bg-[#9E1B23]/25 border border-[#D4A72C]/40 flex items-center justify-center mx-auto mb-3 text-[#E5BE45]">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#FFF9EF]">Verify your email</h1>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-red-950/60 border border-red-500/40 rounded-lg text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {status && (
          <div className="mb-5 p-3.5 bg-emerald-950/60 border border-emerald-500/40 rounded-lg text-xs text-emerald-200">
            {status}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
              Verification Code
            </label>
            <input
              type="text"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit code"
              className="w-full px-4 py-3 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] tracking-widest font-mono focus:outline-none focus:border-[#E5BE45]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3 bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Verifying..." : "Verify email"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleResend}
            className="text-[#E5BE45] font-semibold hover:underline cursor-pointer"
          >
            Send / resend code
          </button>
          <Link href="/auth/login" className="text-[#FFF9EF]/65 hover:text-[#E5BE45]">
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#111111]" />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
