"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Lock } from "lucide-react";
import { CaptchaWidget, type CaptchaState } from "./CaptchaWidget";

export function AdminLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState<CaptchaState>({
    turnstileToken: null,
    challengeToken: null,
    challengeAnswer: "",
  });
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          turnstileToken: captcha.turnstileToken,
          challengeToken: captcha.challengeToken,
          challengeAnswer: captcha.challengeAnswer,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setCaptchaRefresh((n) => n + 1);
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-[#C8A24A]/40 bg-white p-8 shadow-lg">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#16654B] text-[#D4AF37]">
        <Lock className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-center font-serif text-3xl font-semibold text-[#111111]">
        Admin Portal Sign In
      </h1>
      <p className="mt-1 text-center text-xs text-[#111111]/65">
        Nile &amp; Quill Beauty · Authorized Staff Only
      </p>

      {error && (
        <div className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
            Admin Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@nileandquill.com"
            className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
          />
        </div>

        <CaptchaWidget onChange={setCaptcha} refreshSignal={captchaRefresh} />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#1E7D5E] disabled:opacity-60"
        >
          {loading ? "Signing In…" : "Sign In to Admin"}
        </button>
      </form>
    </div>
  );
}
