"use client";

import Image from "next/image";
import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  PackageCheck,
  Search,
  Sparkles,
  Truck,
  Video,
  XCircle,
} from "lucide-react";
import { CaptchaWidget, type CaptchaState } from "./CaptchaWidget";
import { ENTRY_STATUS_LABELS, type EntryStatus } from "@/lib/types";

interface TrackedEntry {
  trackingCode: string;
  referenceCode?: string | null;
  fullName: string;
  creatorName?: string | null;
  compensationOption?: string | null;
  wigPreferences?: string | null;
  canDeliver5Days?: string | null;
  status: EntryStatus;
  adminNote: string | null;
  logisticsCompany: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  wig: {
    name: string;
    imageUrl: string;
    length: string;
    texture: string;
    color: string;
  };
  wigs?: Array<{
    name: string;
    imageUrl: string;
    length: string;
    texture: string;
    color: string;
  }>;
  history: Array<{
    id: number;
    status: EntryStatus;
    note: string | null;
    created_at: string;
  }>;
}

const TIMELINE_ORDER: EntryStatus[] = [
  "received",
  "under_review",
  "approved",
  "shipped",
  "delivered",
];

function getStepIndex(status: EntryStatus): number {
  if (status === "not_approved") return 2;
  return TIMELINE_ORDER.indexOf(status);
}

export function TrackClient({
  initialCode = "",
  initialEmail = "",
  redirectedFromRef = false,
  redirectedState = "",
}: {
  initialCode?: string;
  initialEmail?: string;
  redirectedFromRef?: boolean;
  redirectedState?: string;
}) {
  const [trackingCode, setTrackingCode] = useState(initialCode);
  const [email, setEmail] = useState(initialEmail);
  const [captcha, setCaptcha] = useState<CaptchaState>({
    turnstileToken: null,
    challengeToken: null,
    challengeAnswer: "",
  });
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entry, setEntry] = useState<TrackedEntry | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingCode,
          email,
          turnstileToken: captcha.turnstileToken,
          challengeToken: captcha.challengeToken,
          challengeAnswer: captcha.challengeAnswer,
        }),
      });
      const data = (await res.json()) as {
        entry?: TrackedEntry;
        error?: string;
      };
      if (!res.ok || !data.entry) {
        setError(data.error || "Could not find a matching submission.");
        setEntry(null);
        setCaptchaRefresh((n) => n + 1);
      } else {
        setEntry(data.entry);
      }
    } catch {
      setError("Network error while looking up your collaboration status.");
    } finally {
      setLoading(false);
    }
  }

  const activeIdx = entry ? getStepIndex(entry.status) : -1;
  const safeTrackingUrl =
    entry?.trackingUrl && /^https?:\/\//i.test(entry.trackingUrl)
      ? entry.trackingUrl
      : null;

  const isApprovedFlow =
    entry?.status === "approved" ||
    entry?.status === "shipped" ||
    entry?.status === "delivered";

  return (
    <div className="mx-auto max-w-3xl">
      {redirectedFromRef && !entry && (
        <div
          className={`mb-6 rounded-3xl border p-5 shadow-sm ${
            redirectedState === "approved" ||
            redirectedState === "shipped" ||
            redirectedState === "delivered"
              ? "border-[#16654B] bg-[#16654B] text-[#FAF6F0]"
              : "border-[#C8A24A] bg-[#FAF6F0] text-[#111111]"
          }`}
        >
          <div className="flex items-start gap-3">
            {redirectedState === "approved" ||
            redirectedState === "shipped" ||
            redirectedState === "delivered" ? (
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#D4AF37]" />
            ) : (
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#16654B]" />
            )}
            <div>
              <h2 className="font-serif text-xl font-semibold">
                {redirectedState === "approved" ||
                redirectedState === "shipped" ||
                redirectedState === "delivered"
                  ? "Your Application Has Been Approved!"
                  : redirectedState === "not_approved"
                    ? "Application Decision Ready"
                    : "This Reference Code Application Is In Progress"}
              </h2>
              <p
                className={`mt-1 text-xs leading-relaxed sm:text-sm ${
                  redirectedState === "approved" ||
                  redirectedState === "shipped" ||
                  redirectedState === "delivered"
                    ? "text-[#FAF6F0]/90"
                    : "text-[#111111]/75"
                }`}
              >
                {redirectedState === "approved" ||
                redirectedState === "shipped" ||
                redirectedState === "delivered"
                  ? "Your Reference Code has already been submitted and approved! Enter the email address you applied with below to unlock your styling brief and live package tracking link."
                  : redirectedState === "not_approved"
                    ? "An application has already been submitted with this Reference Code. Enter your email address below to view your status details."
                    : "An application has already been submitted with this Reference Code and is currently under 24-hour review. Enter your email address below to view your live status timeline."}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-[#C8A24A]/35 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
          Creator Collaboration &amp; Seeding Portal
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#111111] sm:text-4xl">
          Check Approval &amp; Track Seeding Package
        </h1>
        <p className="mt-2 text-sm text-[#111111]/70">
          Enter your <strong>Tracking ID</strong> or{" "}
          <strong>Reference Code</strong> and the email address used on your
          form. Approvals are updated within <strong>24 hours</strong>.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
                Tracking ID or Reference Code *
              </label>
              <input
                type="text"
                required
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                placeholder="NQ-COLLAB-7K3F9Q"
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 font-mono text-sm uppercase outline-none focus:border-[#16654B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
              />
            </div>
          </div>

          <CaptchaWidget onChange={setCaptcha} refreshSignal={captchaRefresh} />

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#1E7D5E] disabled:opacity-60 sm:w-auto"
          >
            <Search className="h-4 w-4 text-[#D4AF37]" />
            {loading ? "Checking Status…" : "Check Collaboration Status"}
          </button>
        </form>
      </div>

      {entry && (
        <div className="mt-8 space-y-6 animate-fade-up">
          {/* 1. PENDING / UNDER REVIEW BANNER */}
          {(entry.status === "received" || entry.status === "under_review") && (
            <div className="rounded-3xl border border-[#C8A24A] bg-[#FAF6F0] p-6 text-[#111111] shadow-sm">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-6 w-6 shrink-0 text-[#16654B]" />
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#16654B]">
                    Application Under Review — Check Back Within 24 Hours
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#111111]/80">
                    {entry.adminNote ||
                      "Thank you for submitting your Creator Collaboration & Wig Seeding form! Our partnerships team is reviewing your profile and delivery details. Please check back within 24 hours—once approved, your full 3-wig seeding brief and live package tracking link will appear right here."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. APPROVED / SHIPPED / DELIVERED BANNER + SEEDING BRIEF & TRACK LINK */}
          {isApprovedFlow && (
            <>
              <div className="rounded-3xl border border-[#16654B]/30 bg-[#16654B] p-6 text-[#FAF6F0] shadow-md sm:p-8">
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-6 w-6 shrink-0 text-[#D4AF37]" />
                  <div className="flex-1">
                    <span className="inline-block rounded-full border border-[#D4AF37]/50 bg-[#111111]/30 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                      Approved Creator Partner
                    </span>
                    <h2 className="mt-2 font-serif text-2xl font-semibold text-white sm:text-3xl">
                      Congratulations, {entry.fullName}! Your Collaboration Is
                      Approved.
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#FAF6F0]/90">
                      Your 3-wig seeding box (two $300–$400 luxury units + one
                      $50 unit) has been approved for zero-cost dispatch. Review
                      your campaign deliverables and track your package below.
                    </p>
                  </div>
                </div>

                {/* Approved Seeding Details & Styling Brief */}
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#FAF6F0]/15 bg-white/10 p-4">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                      <Video className="h-3.5 w-3.5" />
                      Deliverable &amp; Reward
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#FAF6F0]/90">
                      <strong>Video:</strong> 1 video showcasing all 3 wigs (
                      {entry.canDeliver5Days || "within 5 days of delivery"}).
                    </p>
                    {entry.compensationOption && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#FAF6F0]/90">
                        <strong>Chosen Reward:</strong> {entry.compensationOption}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[#FAF6F0]/15 bg-white/10 p-4">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                      <FileText className="h-3.5 w-3.5" />
                      Styling Brief &amp; Return Care
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#FAF6F0]/90">
                      {entry.adminNote ||
                        "Showcase all 3 wigs in clear lighting (install/melt & styling look). Keep returnable $300–$400 units uncut/undyed in original packaging for free rider pickup within 48h of filming."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dispatch Rider / Courier Tracking Card + Link */}
              <div className="rounded-3xl border border-[#C8A24A] bg-[#FAF6F0] p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#16654B]">
                      <Truck className="h-4 w-4 text-[#C8A24A]" />
                      Dispatch Rider &amp; Package Tracking
                    </p>
                    <p className="mt-2 text-sm text-[#111111]">
                      <strong>Logistics / Dispatch:</strong>{" "}
                      {entry.logisticsCompany ||
                        "Nile & Quill Dispatch Rider (Preparing Box)"}
                    </p>
                    <p className="mt-1 text-sm text-[#111111]">
                      <strong>Tracking Number:</strong>{" "}
                      <code className="rounded bg-white px-2 py-0.5 font-mono text-xs">
                        {entry.trackingNumber || "Assigning shortly"}
                      </code>
                    </p>
                  </div>

                  {safeTrackingUrl ? (
                    <a
                      href={safeTrackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] shadow-md transition hover:bg-[#1E7D5E]"
                    >
                      Track Your Package
                      <ExternalLink className="h-4 w-4 text-[#D4AF37]" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16654B]/30 bg-white px-4 py-2 text-xs font-semibold text-[#16654B]">
                      <Clock className="h-3.5 w-3.5" />
                      Live Tracking Link Appears on Dispatch
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          {/* 3. NOT APPROVED BANNER */}
          {entry.status === "not_approved" && (
            <div className="rounded-3xl border border-red-300 bg-red-50 p-6 text-red-950 shadow-sm">
              <div className="flex items-start gap-3">
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-700" />
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-red-900">
                    Application Not Approved
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-red-900/85">
                    {entry.adminNote ||
                      "Thank you for your interest in collaborating with Nile & Quill Beauty. Unfortunately, we were unable to approve this application for the current seeding wave."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Selected Wigs + Status Timeline */}
          <div className="rounded-3xl border border-[#C8A24A]/35 bg-white p-6 shadow-sm sm:p-8">
            <div className="border-b border-[#FAF6F0] pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-[#16654B]/10 px-3 py-1 text-xs font-semibold text-[#16654B]">
                  {ENTRY_STATUS_LABELS[entry.status]}
                </span>
                <div className="text-right font-mono text-xs text-[#111111]/55">
                  <div>Tracking ID: {entry.trackingCode}</div>
                  {entry.referenceCode && (
                    <div>Ref Code: {entry.referenceCode}</div>
                  )}
                </div>
              </div>

              {entry.wigPreferences && (
                <p className="mt-3 rounded-xl bg-[#FAF6F0] px-3.5 py-2 text-xs text-[#111111]/80">
                  <strong>Style Preferences:</strong> {entry.wigPreferences}
                </p>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {(entry.wigs && entry.wigs.length > 0
                  ? entry.wigs
                  : [entry.wig]
                ).map((w, idx) => (
                  <div
                    key={`${w.name}-${idx}`}
                    className="flex items-center gap-3 rounded-2xl bg-[#FAF6F0]/60 p-3"
                  >
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F0E6D6]">
                      <Image
                        src={w.imageUrl}
                        alt={w.name}
                        fill
                        sizes="64px"
                        unoptimized={w.imageUrl.startsWith("data:")}
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-serif text-lg font-semibold text-[#111111]">
                        {w.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#111111]/65">
                        {w.length} · {w.texture}
                      </p>
                      <p className="truncate text-[11px] text-[#111111]/55">
                        {w.color}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <h4 className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#111111]/60">
              Collaboration Timeline
            </h4>
            <ol className="mt-4 space-y-4">
              {TIMELINE_ORDER.map((stepStatus, idx) => {
                const isNotApprovedStep =
                  idx === 2 && entry.status === "not_approved";
                const label = isNotApprovedStep
                  ? "Not Approved"
                  : ENTRY_STATUS_LABELS[stepStatus];
                const completed =
                  entry.status === "not_approved"
                    ? idx <= 2
                    : idx <= activeIdx;

                return (
                  <li key={stepStatus} className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {isNotApprovedStep ? (
                        <XCircle className="h-5 w-5 text-red-600" />
                      ) : completed ? (
                        stepStatus === "delivered" ? (
                          <PackageCheck className="h-5 w-5 text-[#16654B]" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5 text-[#16654B]" />
                        )
                      ) : (
                        <Clock className="h-5 w-5 text-[#111111]/25" />
                      )}
                    </div>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          isNotApprovedStep
                            ? "text-red-700"
                            : completed
                              ? "text-[#111111]"
                              : "text-[#111111]/40"
                        }`}
                      >
                        {label}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
