"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient, getAuthErrorMessage } from "@/lib/auth/client";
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
  const [resending, setResending] = useState(false);

  async function requestRecoveryOtp(): Promise<boolean> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return false;
    }
    const { error: reqErr } = await authClient.emailOtp.sendVerificationOtp({
      email: normalizedEmail,
      type: "forget-password",
    });
    if (reqErr) {
      setError(reqErr.message || "Could not send recovery code.");
      return false;
    }
    return true;
  }

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const ok = await requestRecoveryOtp();
      if (!ok) return;
      setMessage("If that email has an account, a recovery code has been sent.");
      setStep("reset");
    } catch (err) {
      setError(getAuthErrorMessage(err, "Failed to request password reset."));
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setError(null);
    setMessage(null);
    setResending(true);
    try {
      const ok = await requestRecoveryOtp();
      if (!ok) return;
      setMessage("A fresh recovery code has been sent if that email has an account.");
    } catch (err) {
      setError(getAuthErrorMessage(err, "Could not resend recovery code. Please try again."));
    } finally {
      setResending(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (otp.trim().length < 6) {
      setError("Please enter the 6-digit recovery code sent to your email.");
      return;
    }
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
    } catch (err) {
      setError(getAuthErrorMessage(err, "Password reset failed. Please try again."));
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#0B162C] text-[#F8FAFF]">
      <div className="w-full max-w-md bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-8">
          <BuddyLogo size="sm" className="justify-center mb-4" />
          <div className="w-12 h-12 rounded-full bg-[#EA580C]/25 border border-[#3B82F6]/40 flex items-center justify-center mx-auto mb-3 text-[#FB923C]">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#F8FAFF]">Account recovery</h1>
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
              <label
                htmlFor="forgot-email"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                Email Address
              </label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Sending code..." : "Send recovery code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label
                htmlFor="forgot-otp"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                Recovery Code
              </label>
              <input
                id="forgot-otp"
                name="otp"
                type="text"
                autoComplete="one-time-code"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="6-digit code"
                className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] font-mono tracking-widest focus:outline-none focus:border-[#FB923C]"
              />
            </div>

            <div>
              <label
                htmlFor="forgot-new-password"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                New Password
              </label>
              <input
                id="forgot-new-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] focus:outline-none focus:border-[#FB923C]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || resending}
              className="w-full min-h-[48px] py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Resetting..." : "Set new password"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={handleResendCode}
                disabled={loading || resending}
                className="text-[#FB923C] font-semibold hover:underline disabled:opacity-50 cursor-pointer"
              >
                {resending ? "Resending code..." : "Resend code"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMessage(null);
                  setOtp("");
                  setStep("request");
                }}
                disabled={loading || resending}
                className="text-[#F8FAFF]/65 hover:text-[#FB923C] cursor-pointer"
              >
                Change email
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-6 border-t border-[#3B82F6]/20 text-center text-xs text-[#F8FAFF]/65">
          <Link href="/auth/login" className="text-[#FB923C] font-semibold hover:underline">
            ← Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
