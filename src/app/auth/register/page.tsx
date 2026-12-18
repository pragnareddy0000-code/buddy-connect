"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient, getAuthErrorMessage } from "@/lib/auth/client";
import {
  cleanupUnverifiedSignupAction,
  prepareEmailRegistrationAction,
} from "@/actions/auth";
import { BuddyLogo } from "@/components/buddy/buddy-logo";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";

type RegisterStep = "details" | "verify" | "password";

function generateEphemeralPassword(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `Tmp!${token}9aZ`;
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<RegisterStep>("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [alreadyExists, setAlreadyExists] = useState(false);
  const [loading, setLoading] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();
  const passwordValid = password.length >= 8 && password === confirmPassword;

  async function handleSendVerification(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    setAlreadyExists(false);

    if (name.trim().length < 2 || !/[A-Za-z]/.test(name)) {
      setError("Please enter your full name (at least 2 letters).");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const prep = await prepareEmailRegistrationAction(normalizedEmail);
      if (!prep.ok) {
        setError(prep.error || "Could not start registration.");
        setAlreadyExists(Boolean(prep.alreadyExists));
        setLoading(false);
        return;
      }

      const initialPassword = generateEphemeralPassword();
      const { error: signUpError } = await authClient.signUp.email({
        email: normalizedEmail,
        password: initialPassword,
        name: name.trim(),
      });

      if (signUpError) {
        setError(signUpError.message || "Could not send verification code.");
        setLoading(false);
        return;
      }

      const { error: otpError } = await authClient.emailOtp.sendVerificationOtp({
        email: normalizedEmail,
        type: "email-verification",
      });

      if (otpError) {
        setError(otpError.message || "Account initialized, but failed to send OTP. Try resending.");
      } else {
        setStatus(`Verification code sent to ${normalizedEmail}.`);
      }

      setTempPassword(initialPassword);
      setStep("verify");
    } catch (err) {
      setError(getAuthErrorMessage(err, "Unable to send verification code. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyEmail(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);

    if (otp.trim().length < 6) {
      setError("Please enter the 6-digit verification code sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const { error: verifyErr } = await authClient.emailOtp.verifyEmail({
        email: normalizedEmail,
        otp: otp.trim(),
      });

      if (verifyErr) {
        setError(verifyErr.message || "Invalid or expired verification code.");
        setLoading(false);
        return;
      }

      setStatus("Email verified! Now enter your password to complete signup and sign in.");
      setStep("password");
    } catch (err) {
      setError(getAuthErrorMessage(err, "Could not verify code. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setError(null);
    setStatus(null);
    setLoading(true);
    try {
      const { error: resendErr } = await authClient.emailOtp.sendVerificationOtp({
        email: normalizedEmail,
        type: "email-verification",
      });
      if (resendErr) {
        setError(resendErr.message || "Failed to resend verification code.");
      } else {
        setStatus("A fresh verification code was sent to your inbox.");
      }
    } catch (err) {
      setError(getAuthErrorMessage(err, "Could not resend verification code."));
    } finally {
      setLoading(false);
    }
  }

  async function handleChangeEmail() {
    setError(null);
    setStatus(null);
    setOtp("");
    setLoading(true);
    try {
      await cleanupUnverifiedSignupAction(normalizedEmail);
    } catch {
      // Ignore cleanup failures and still return user to step 1
    } finally {
      setTempPassword(null);
      setStep("details");
      setLoading(false);
    }
  }

  async function handleSetPasswordAndSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!tempPassword) {
      setError("Your registration session expired. Please restart signup.");
      setStep("details");
      return;
    }

    setLoading(true);
    try {
      // Ensure an active authenticated session exists before calling changePassword
      const sessionCheck = await authClient.getSession();
      if (!sessionCheck.data?.session) {
        const { error: tmpSignInErr } = await authClient.signIn.email({
          email: normalizedEmail,
          password: tempPassword,
        });
        if (tmpSignInErr) {
          setError(tmpSignInErr.message || "Unable to verify session. Please try signing in.");
          setLoading(false);
          return;
        }
      }

      const { error: pwError } = await authClient.changePassword({
        currentPassword: tempPassword,
        newPassword: password,
        revokeOtherSessions: true,
      });

      if (pwError) {
        setError(pwError.message || "Could not save your password. Please try again.");
        setLoading(false);
        return;
      }

      // Sign in cleanly using the user's newly set password
      const { error: signInErr } = await authClient.signIn.email({
        email: normalizedEmail,
        password,
      });

      if (signInErr) {
        setError(signInErr.message || "Password saved, please sign in.");
        router.push(
          `/auth/login?email=${encodeURIComponent(normalizedEmail)}&next=${encodeURIComponent("/dashboard/profile?onboarding=1")}`
        );
        return;
      }

      setTempPassword(null);
      router.push("/auth/post-login?next=%2Fdashboard%2Fprofile%3Fonboarding%3D1");
      router.refresh();
    } catch (err) {
      setError(getAuthErrorMessage(err, "Could not complete registration. Please try again."));
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#0B162C] text-[#F8FAFF]">
      <div className="w-full max-w-md bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-8">
          <BuddyLogo size="sm" className="justify-center mb-4" />
          <h1 className="font-serif text-3xl font-bold text-[#F8FAFF]">
            Create free account
          </h1>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-red-950/60 border border-red-500/40 rounded-lg text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span>{error}</span>
              {alreadyExists && (
                <div>
                  <Link
                    href={`/auth/login`}
                    className="text-[#FB923C] font-bold underline"
                  >
                    Go to Sign in →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {status && (
          <div className="mb-5 p-3.5 bg-emerald-950/60 border border-emerald-500/40 rounded-lg text-xs text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{status}</span>
          </div>
        )}

        {/* Step 1: Full Name & Email Address only */}
        {step === "details" && (
          <form onSubmit={handleSendVerification} className="space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                Full Name *
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ananya Sharma"
                className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                Email Address *
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com or you@college.edu"
                className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Sending code..." : "Send Verification Code →"}
            </button>
          </form>
        )}

        {/* Step 2: Email Verification */}
        {step === "verify" && (
          <form onSubmit={handleVerifyEmail} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#0B162C] border border-[#3B82F6]/30 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="text-[#60A5FA] font-semibold uppercase tracking-wider block text-[10px]">
                  Verifying Email
                </span>
                <strong className="text-[#F8FAFF] block truncate">{normalizedEmail}</strong>
              </div>
              <button
                type="button"
                onClick={handleChangeEmail}
                disabled={loading}
                className="text-[#FB923C] font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>

            <div>
              <label
                htmlFor="register-otp"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                Verification Code *
              </label>
              <input
                id="register-otp"
                name="otp"
                type="text"
                autoComplete="one-time-code"
                required
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit code"
                className="w-full px-4 py-3 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] tracking-widest font-mono focus:outline-none focus:border-[#FB923C]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify Email →"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={handleResendCode}
                disabled={loading}
                className="text-[#FB923C] font-semibold hover:underline cursor-pointer"
              >
                Resend verification code
              </button>
              <button
                type="button"
                onClick={handleChangeEmail}
                disabled={loading}
                className="text-[#F8FAFF]/65 hover:text-[#FB923C] cursor-pointer"
              >
                Edit details
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Set Password & Sign In (Unlocked only after Email Verification) */}
        {step === "password" && (
          <form onSubmit={handleSetPasswordAndSignIn} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#0B162C] border border-emerald-500/35 space-y-1 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-300 font-bold uppercase tracking-wider text-[10px]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
              </div>
              <div className="font-semibold text-[#F8FAFF]">{name.trim()}</div>
              <div className="text-[#F8FAFF]/65">{normalizedEmail}</div>
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                Create Password *
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-4 py-3 pr-11 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F8FAFF]/55 hover:text-[#FB923C] cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="text-xs font-semibold uppercase tracking-wider text-[#FB923C] block mb-1.5"
              >
                Confirm Password *
              </label>
              <div className="relative">
                <input
                  id="register-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full px-4 py-3 pr-11 bg-[#0B162C] border border-[#3B82F6]/30 rounded-xl text-sm text-[#F8FAFF] placeholder-[#F8FAFF]/40 focus:outline-none focus:border-[#FB923C]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F8FAFF]/55 hover:text-[#FB923C] cursor-pointer"
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-[11px] text-red-400 mt-1">Passwords do not match.</p>
              )}
            </div>

            <div className="p-3 bg-[#0B162C] border border-[#3B82F6]/25 rounded-xl text-xs text-[#F8FAFF]/70 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
              <span>
                Enter your password (8+ characters) to unlock signing in to Buddy Connect.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading || !passwordValid}
              className="w-full min-h-[48px] py-3 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest rounded-full transition-colors disabled:bg-[#192D56] disabled:text-[#F8FAFF]/45 disabled:border-[#3B82F6]/25 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? "Saving & signing in..." : "Save Password & Sign In →"}
            </button>
          </form>
        )}

        <div className="mt-6 pt-6 border-t border-[#3B82F6]/20 text-center text-sm text-[#F8FAFF]/70">
          Already have an account?{" "}
          <Link href="/auth/login" className="text-[#FB923C] font-semibold hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
