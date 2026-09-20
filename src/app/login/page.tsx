"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Lock, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "login" | "otp" | "forgot";

const UNAUTHORIZED_MESSAGE = "You do not have permission to access this platform.";

function friendlyOtpError(message: string): string {
  const lowered = message.toLowerCase();
  if (lowered.includes("expired")) return "Verification code expired. Request a new one.";
  if (lowered.includes("invalid")) return "Invalid verification code.";
  if (lowered.includes("rate") || lowered.includes("too many")) {
    return "Too many verification attempts. Please try again later.";
  }
  return "Something went wrong verifying that code. Please try again.";
}

function friendlyAuthError(message: string): string {
  const lowered = message.toLowerCase();
  if (lowered.includes("invalid login credentials") || lowered.includes("invalid credentials")) {
    return "Incorrect email or password.";
  }
  if (lowered.includes("email not confirmed")) {
    return "Please confirm your email before signing in.";
  }
  if (lowered.includes("rate") || lowered.includes("too many")) {
    return "Too many attempts. Please try again later.";
  }
  if (lowered.includes("user not found") || lowered.includes("signups not allowed")) {
    return UNAUTHORIZED_MESSAGE;
  }
  return "Something went wrong. Please try again.";
}

function isInvalidCredentials(message: string): boolean {
  const lowered = message.toLowerCase();
  return (
    lowered.includes("invalid login credentials") ||
    lowered.includes("invalid credentials") ||
    lowered.includes("invalid email or password")
  );
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  /** When true, successful OTP verification will set the password the user typed. */
  const [setPasswordAfterOtp, setSetPasswordAfterOtp] = useState(false);

  async function requestOtp(targetEmail: string) {
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: targetEmail,
      // No public registration — only existing Auth users (provisioned) can request a code.
      options: { shouldCreateUser: false },
    });
    if (otpError) {
      setError(UNAUTHORIZED_MESSAGE);
      return false;
    }
    return true;
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const trimmed = email.trim();
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });
      if (!signInError) {
        router.replace("/");
        router.refresh();
        return;
      }

      // First-time setup (or wrong password with no password set yet): fall back to OTP,
      // then permanently store the password the user typed.
      if (isInvalidCredentials(signInError.message)) {
        const sent = await requestOtp(trimmed);
        if (sent) {
          setSetPasswordAfterOtp(true);
          setMode("otp");
          setOtp("");
          setResent(false);
        }
        return;
      }

      setError(friendlyAuthError(signInError.message));
    } catch {
      setError(UNAUTHORIZED_MESSAGE);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const sent = await requestOtp(email.trim());
      if (sent) {
        setSetPasswordAfterOtp(true);
        setMode("otp");
        setOtp("");
        setResent(false);
        if (!password) {
          // Forgot flow: user will set a new password on the OTP step via the password field.
          // Keep password empty until they type one on the OTP screen — we require it below.
        }
      }
    } catch {
      setError(UNAUTHORIZED_MESSAGE);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "email",
      });
      if (verifyError) {
        setError(friendlyOtpError(verifyError.message));
        return;
      }

      if (setPasswordAfterOtp) {
        if (!password || password.length < 8) {
          setError("Choose a password of at least 8 characters to finish setup.");
          return;
        }
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) {
          setError(updateError.message);
          return;
        }
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError(UNAUTHORIZED_MESSAGE);
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setError(null);
    setLoading(true);
    setResent(false);
    try {
      const sent = await requestOtp(email.trim());
      if (sent) setResent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg-soft px-4 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-navy shadow-lg shadow-navy/20">
            <Image
              src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/logo.png`}
              alt="CalebReview"
              width={40}
              height={40}
              className="object-contain"
            />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">CalebReview</h1>
          <p className="mt-1.5 text-sm text-ink-soft">Lead Intelligence Platform</p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-7 shadow-sm">
          {mode === "login" && (
            <>
              <h2 className="text-lg font-semibold text-ink">Sign in</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Email and password. First time? Enter a new password — we&apos;ll verify your email
                once, then save it.
              </p>

              <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-ink">
                    Email
                  </label>
                  <div className="relative">
                    <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-action focus:ring-2 focus:ring-action/20"
                      placeholder="you@company.com"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="password" className="block text-xs font-medium text-ink">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setMode("forgot");
                      }}
                      className="text-xs font-medium text-action hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-11 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-action focus:ring-2 focus:ring-action/20"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg bg-critical-bg px-3 py-2 text-xs text-critical" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-action px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-action/90 disabled:opacity-60"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                  {loading ? "Signing in…" : "Sign in"}
                </button>
              </form>
            </>
          )}

          {mode === "forgot" && (
            <>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("login");
                }}
                className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-action"
              >
                <ArrowLeft size={14} /> Back to sign in
              </button>
              <h2 className="text-lg font-semibold text-ink">Reset password</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Enter your email and a new password. We&apos;ll send a one-time code to verify, then
                save the new password.
              </p>

              <form onSubmit={handleForgotPassword} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="reset-email" className="mb-1.5 block text-xs font-medium text-ink">
                    Email
                  </label>
                  <div className="relative">
                    <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-3.5 text-sm text-ink outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/20"
                      placeholder="you@company.com"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="new-password" className="mb-1.5 block text-xs font-medium text-ink">
                    New password
                  </label>
                  <div className="relative">
                    <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                    <input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-11 text-sm text-ink outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/20"
                      placeholder="At least 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
                {error && (
                  <p className="rounded-lg bg-critical-bg px-3 py-2 text-xs text-critical" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-action px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-action/90 disabled:opacity-60"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                  {loading ? "Sending code…" : "Send verification code"}
                </button>
              </form>
            </>
          )}

          {mode === "otp" && (
            <>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("login");
                  setSetPasswordAfterOtp(false);
                }}
                className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-action"
              >
                <ArrowLeft size={14} /> Back to sign in
              </button>
              <h2 className="text-lg font-semibold text-ink">Check your email</h2>
              <p className="mt-1 text-sm text-ink-soft">
                We sent a 6-digit code to <span className="font-medium text-ink">{email}</span>.
                {setPasswordAfterOtp
                  ? " After verifying, your password will be saved for next time."
                  : null}
              </p>

              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="otp" className="mb-1.5 block text-xs font-medium text-ink">
                    Verification code
                  </label>
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-center text-lg tracking-[0.3em] text-ink outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/20"
                    placeholder="000000"
                    maxLength={8}
                  />
                </div>

                {setPasswordAfterOtp && (
                  <div>
                    <label htmlFor="otp-password" className="mb-1.5 block text-xs font-medium text-ink">
                      Password to save
                    </label>
                    <div className="relative">
                      <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                      <input
                        id="otp-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-11 text-sm text-ink outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/20"
                        placeholder="At least 8 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                )}

                {error && (
                  <p className="rounded-lg bg-critical-bg px-3 py-2 text-xs text-critical" role="alert">
                    {error}
                  </p>
                )}
                {resent && (
                  <p className="text-xs text-strong">A new code was sent.</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-action px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-action/90 disabled:opacity-60"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                  {loading ? "Verifying…" : setPasswordAfterOtp ? "Verify & save password" : "Verify"}
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="w-full text-center text-xs font-medium text-action hover:underline disabled:opacity-60"
                >
                  Resend code
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-ink-soft">Access is restricted to authorized users only.</p>
      </div>
    </div>
  );
}
