"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { BuddyLogo } from "@/components/buddy/buddy-logo";
import { AlertCircle, KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const { error: reqErr } = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim().toLowerCase(),
        type: "forget-password",
      });
      if (reqErr) {
        setError(reqErr.message || "Could not send recovery code.");
        setLoading(false);
        return;
      }
      setMessage("If that email has an account, a recovery code has been sent.");
      setStep("reset");
    } catch {
      setError("Failed to request password reset.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const { error: resetErr } = await authClient.emailOtp.resetPassword({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        password,
      });
      if (resetErr) {
        setError(resetErr.message || "Invalid code or unable to reset password.");
        setLoading(false);
        return;
      }
      router.push("/auth/login");
    } catch {
      setError("Password reset failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#111111] text-[#FFF9EF]">
      <div className="w-full max-w-md bg-[#1A1512] border border-[#D4A72C]/30 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <BuddyLogo size="sm" className="justify-center mb-4" />
          <div className="w-12 h-12 rounded-full bg-[#9E1B23]/25 border border-[#D4A72C]/40 flex items-center justify-center mx-auto mb-3 text-[#E5BE45]">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#FFF9EF]">Account recovery</h1>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-red-950/60 border border-red-500/40 rounded-lg text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-5 p-3.5 bg-emerald-950/60 border border-emerald-500/40 rounded-lg text-xs text-emerald-200">
            {message}
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Sending code..." : "Send recovery code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
                Recovery Code
              </label>
              <input
                type="text"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="6-digit code"
                className="w-full px-4 py-3 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] font-mono tracking-widest focus:outline-none focus:border-[#E5BE45]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#E5BE45] block mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-4 py-3 bg-[#111111] border border-[#D4A72C]/30 rounded-xl text-sm text-[#FFF9EF] focus:outline-none focus:border-[#E5BE45]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Resetting..." : "Set new password"}
            </button>
          </form>
        )}

        <div className="mt-6 pt-6 border-t border-[#D4A72C]/20 text-center text-xs text-[#FFF9EF]/65">
          <Link href="/auth/login" className="text-[#E5BE45] font-semibold hover:underline">
            ← Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
