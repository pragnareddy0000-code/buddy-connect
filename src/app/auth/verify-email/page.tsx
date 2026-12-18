"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient, getAuthErrorMessage } from "@/lib/auth/client";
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
  const [resending, setResending] = useState(false);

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
    } catch (err) {
      setError(getAuthErrorMessage(err, "Could not verify code. Please try again."));
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setStatus(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address first.");
      return;
    }

    setResending(true);
    try {
      const { error: resendErr } = await authClient.emailOtp.sendVerificationOtp({
        email: normalizedEmail,
        type: "email-verification",
      });

      if (resendErr) {
        setError(resendErr.message || "Failed to send verification code.");
        return;
      }
      setStatus("A fresh verification code was sent to your inbox.");
    } catch (err) {
      setError(getAuthErrorMessage(err, "Failed to send verification code."));
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#0B162C] text-[#F8FAFF]">
      <div className="w-full max-w-md bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-8">
          <BuddyLogo size="sm" className="justify-center mb-4" />
          <div className="w-12 h-12 rounded-full bg-[#EA580C]/25 border border-[#3B82F6]/40 flex items-center justify-center mx-auto mb-3 text-[#FB923C]">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#F8FAFF]">Verify your email</h1>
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
            <label
              htmlFor="verify-email"
              className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
            >
              Email Address
            </label>
            <input
              id="verify-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <div>
            <label
              htmlFor="verify-otp"
              className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
            >
              Verification Code
            </label>
            <input
              id="verify-otp"
              name="otp"
              type="text"
              autoComplete="one-time-code"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit code"
              className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] tracking-widest font-mono focus:outline-none focus:border-[#FB923C]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || resending}
            className="w-full min-h-[48px] py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Verifying..." : "Verify email"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleResend}
            disabled={loading || resending}
            className="text-[#FB923C] font-semibold hover:underline disabled:opacity-50 cursor-pointer"
          >
            {resending ? "Sending code..." : "Send / resend code"}
          </button>
          <Link href="/auth/login" className="text-[#F8FAFF]/65 hover:text-[#FB923C]">
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0B162C]" />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
