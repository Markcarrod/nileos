"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";

export function CampaignReferenceWidget({ isOpen }: { isOpen: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setError("Please enter your Reference Code.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/reference-codes/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        alreadySubmitted?: boolean;
        applicationStatus?: string;
        code?: string;
        error?: string;
      };

      if (data.alreadySubmitted) {
        const params = new URLSearchParams({
          code: data.code || trimmed,
          fromRef: "1",
          state: data.applicationStatus || "under_review",
        });
        router.push(`/track?${params.toString()}`);
        return;
      }

      if (!res.ok || !data.valid || !data.code) {
        setError(
          data.error ||
            "Invalid or inactive reference code. Please check the invite sent to you."
        );
        setLoading(false);
        return;
      }

      router.push(`/enter?ref=${encodeURIComponent(data.code)}`);
    } catch {
      setError("Unable to verify code right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#C8A24A]/60 bg-[#FAF6F0] p-6 text-[#111111] shadow-2xl sm:p-8">
      <div className="flex items-center justify-between gap-2 border-b border-[#C8A24A]/30 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#16654B] text-[#FAF6F0]">
            <KeyRound className="h-4 w-4 text-[#D4AF37]" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#16654B]">
              Enter Campaign
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#111111]">
              Creator Reference Portal
            </h3>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
            isOpen
              ? "border border-[#16654B]/30 bg-[#16654B]/10 text-[#16654B]"
              : "border border-red-300 bg-red-50 text-red-800"
          }`}
        >
          {isOpen ? "Active" : "Closed"}
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-[#111111]/75">
        Invited to collaborate with Nile &amp; Quill Beauty? Enter your{" "}
        <strong className="text-[#111111]">Reference Code</strong> below to
        unlock the <em>Creator Collaboration &amp; Wig Seeding Form</em>.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleVerify} className="mt-5 space-y-3">
        <div>
          <label htmlFor="home-ref-code" className="sr-only">
            Enter Reference Code
          </label>
          <input
            id="home-ref-code"
            type="text"
            required
            disabled={!isOpen || loading}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ENTER REFERENCE CODE (e.g. NQ-COLLAB-2026)"
            className="w-full rounded-xl border border-[#16654B]/30 bg-white px-4 py-3.5 font-mono text-sm uppercase tracking-wider text-[#111111] placeholder:text-[#111111]/40 outline-none focus:border-[#16654B] focus:ring-2 focus:ring-[#16654B]/15 disabled:opacity-50"
          />
        </div>

        <button
          type="submit"
          disabled={!isOpen || loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] shadow-md transition hover:bg-[#1E7D5E] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Verifying Code…" : "Unlock Creator Seeding Form"}
          <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
        </button>
      </form>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-[#111111]/65">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#16654B]" />
        Zero shipping or return fees · Dispatch rider delivery &amp; pickup included.
      </p>
    </div>
  );
}
