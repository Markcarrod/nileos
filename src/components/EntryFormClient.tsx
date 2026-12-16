"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Gift,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
  Video,
  X,
} from "lucide-react";
import { CaptchaWidget, type CaptchaState } from "./CaptchaWidget";
import {
  MAX_WIG_PICKS,
  MYSTERY_UNBOX_ITEM,
  useGiveawayCart,
} from "./GiveawayCartProvider";
import { downloadGiveawayReceiptPdf } from "@/lib/pdfReceipt";
import type { Wig } from "@/lib/types";

interface EntryFormClientProps {
  wigs: Wig[];
  initialWigIds: number[];
  initialRefCode?: string;
  isCampaignOpen: boolean;
  closedMessage: string | null;
}

export function EntryFormClient({
  wigs,
  initialWigIds,
  initialRefCode = "",
  isCampaignOpen,
  closedMessage,
}: EntryFormClientProps) {
  const router = useRouter();
  const { items: cartItems, toggleWig, removeWig, clearCart } = useGiveawayCart();

  // Reference Code Gate State
  const [refInput, setRefInput] = useState(initialRefCode);
  const [verifiedCode, setVerifiedCode] = useState<string | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(Boolean(initialRefCode));
  const [refError, setRefError] = useState<string | null>(null);

  // Optional catalog picker modal
  const [pickerOpen, setPickerOpen] = useState(false);

  // Section 1: Creator Information
  const [fullName, setFullName] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [primarySocial, setPrimarySocial] = useState("");
  const [secondarySocial, setSecondarySocial] = useState("");

  // Section 2: Delivery & Free Dispatch Pickup Details
  const [addressLine, setAddressLine] = useState("");
  const [cityState, setCityState] = useState("");
  const [nearestLandmark, setNearestLandmark] = useState("");
  const [dispatchPhone, setDispatchPhone] = useState("");
  const [deliveryWindow, setDeliveryWindow] = useState("");

  // Section 3: Wig Selection & Reward Preference
  const [wigPreferences, setWigPreferences] = useState("");
  const [compensationOption, setCompensationOption] = useState<
    "option_a" | "option_b" | ""
  >("");
  const [paymentDetails, setPaymentDetails] = useState("");

  // Section 4: Content Timeline & Usage
  const [canDeliver5Days, setCanDeliver5Days] = useState<
    "yes_5_days" | "need_more_time" | ""
  >("");
  const [earliestSubmissionDate, setEarliestSubmissionDate] = useState("");
  const [contentUsageRights, setContentUsageRights] = useState<
    "organic_and_paid" | "organic_only" | ""
  >("");

  // Section 5: Return Logistics & Product Care Agreement (Must select all 5)
  const [agreed3WigDeliverable, setAgreed3WigDeliverable] = useState(false);
  const [agreedZeroCostPickup, setAgreedZeroCostPickup] = useState(false);
  const [agreedWigCare, setAgreedWigCare] = useState(false);
  const [agreedPickupReadiness, setAgreedPickupReadiness] = useState(false);
  const [agreedPayoutRelease, setAgreedPayoutRelease] = useState(false);

  // Security & Submission State
  const [captcha, setCaptcha] = useState<CaptchaState>({
    turnstileToken: null,
    challengeToken: null,
    challengeAnswer: "",
  });
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [submittedResult, setSubmittedResult] = useState<{
    trackingCode: string;
    referenceCode: string;
    wigNames: string[];
    fullName: string;
    creatorName: string;
    email: string;
    compensationOption: string;
    emailSent: boolean;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const effectiveIds =
    cartItems.length > 0
      ? cartItems.map((i) => i.id)
      : initialWigIds.length > 0
        ? initialWigIds
        : [];
  const selectedWigs = effectiveIds
    .map((id) => wigs.find((w) => w.id === id))
    .filter((w): w is Wig => Boolean(w))
    .slice(0, MAX_WIG_PICKS);

  // Auto-verify initialRefCode when passed via URL (?ref=...)
  useEffect(() => {
    if (!initialRefCode) return;
    let active = true;
    fetch("/api/reference-codes/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: initialRefCode }),
    })
      .then((res) => res.json())
      .then(
        (data: {
          valid?: boolean;
          alreadySubmitted?: boolean;
          applicationStatus?: string;
          code?: string;
          creatorName?: string | null;
          creatorEmail?: string | null;
          error?: string;
        }) => {
          if (!active) return;
          if (data.alreadySubmitted) {
            const params = new URLSearchParams({
              code: data.code || initialRefCode,
              fromRef: "1",
              state: data.applicationStatus || "under_review",
            });
            router.replace(`/track?${params.toString()}`);
            return;
          }
          if (data.valid && data.code) {
            setVerifiedCode(data.code);
            if (data.creatorName) {
              setCreatorName((prev) => prev || data.creatorName || "");
            }
            if (data.creatorEmail) {
              setEmail((prev) => prev || data.creatorEmail || "");
            }
            setRefError(null);
          } else {
            setVerifiedCode(null);
            setRefError(data.error || "Invalid reference code.");
          }
          setVerifyingCode(false);
        }
      )
      .catch(() => {
        if (active) {
          setRefError("Could not verify reference code. Please try again.");
          setVerifyingCode(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initialRefCode, router]);

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    if (!refInput.trim()) {
      setRefError("Please enter your Reference Code.");
      return;
    }
    setRefError(null);
    setVerifyingCode(true);

    try {
      const res = await fetch("/api/reference-codes/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: refInput.trim() }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        alreadySubmitted?: boolean;
        applicationStatus?: string;
        code?: string;
        creatorName?: string | null;
        creatorEmail?: string | null;
        error?: string;
      };

      if (data.alreadySubmitted) {
        const params = new URLSearchParams({
          code: data.code || refInput.trim().toUpperCase(),
          fromRef: "1",
          state: data.applicationStatus || "under_review",
        });
        router.push(`/track?${params.toString()}`);
        return;
      }

      if (!res.ok || !data.valid || !data.code) {
        setRefError(
          data.error || "Invalid or expired reference code. Please check your invite."
        );
        setVerifyingCode(false);
        return;
      }

      setVerifiedCode(data.code);
      if (data.creatorName && !creatorName) setCreatorName(data.creatorName);
      if (data.creatorEmail && !email) setEmail(data.creatorEmail);
    } catch {
      setRefError("Network error verifying reference code. Please try again.");
    } finally {
      setVerifyingCode(false);
    }
  }

  const allAgreementsChecked =
    agreed3WigDeliverable &&
    agreedZeroCostPickup &&
    agreedWigCare &&
    agreedPickupReadiness &&
    agreedPayoutRelease;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!verifiedCode) {
      setError("Please verify your Reference Code first.");
      return;
    }
    if (!compensationOption) {
      setError("Please select your Compensation Option in Section 3.");
      return;
    }
    if (!canDeliver5Days || !contentUsageRights) {
      setError("Please complete all timeline and content usage choices in Section 4.");
      return;
    }
    if (!allAgreementsChecked) {
      setError(
        "Please check all 5 boxes in Section 5 (Return Logistics & Product Care Agreement)."
      );
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceCode: verifiedCode,
          wigIds: selectedWigs.map((w) => w.id),
          fullName,
          creatorName,
          email,
          phone,
          primarySocial,
          secondarySocial,
          addressLine,
          cityState,
          nearestLandmark,
          dispatchPhone,
          deliveryWindow,
          wigPreferences,
          compensationOption,
          paymentDetails: compensationOption === "option_b" ? paymentDetails : "",
          canDeliver5Days,
          earliestSubmissionDate,
          contentUsageRights,
          agreed3WigDeliverable,
          agreedZeroCostPickup,
          agreedWigCare,
          agreedPickupReadiness,
          agreedPayoutRelease,
          turnstileToken: captcha.turnstileToken,
          challengeToken: captcha.challengeToken,
          challengeAnswer: captcha.challengeAnswer,
        }),
      });

      const data = (await res.json()) as {
        trackingCode?: string;
        wigName?: string;
        wigNames?: string[];
        emailSent?: boolean;
        error?: string;
      };

      if (!res.ok || !data.trackingCode) {
        setError(data.error || "Unable to submit your form. Please review all fields.");
        setCaptchaRefresh((n) => n + 1);
        setSubmitting(false);
        return;
      }

      const finalWigNames =
        data.wigNames && data.wigNames.length > 0
          ? data.wigNames
          : selectedWigs.length > 0
            ? selectedWigs.map((w) => w.name)
            : ["3-Wig Creator Seeding Package (2 Luxury + 1 $50 Unit)"];

      const compLabel =
        compensationOption === "option_a"
          ? "Option A: Keep $50 wig + return 2 luxury wigs"
          : "Option B: Return all 3 wigs + receive $60 payment";

      clearCart();
      setSubmitting(false);
      setSubmittedResult({
        trackingCode: data.trackingCode,
        referenceCode: verifiedCode,
        wigNames: finalWigNames,
        fullName,
        creatorName,
        email,
        compensationOption: compLabel,
        emailSent: Boolean(data.emailSent),
      });

      downloadGiveawayReceiptPdf({
        trackingCode: data.trackingCode,
        referenceCode: verifiedCode,
        fullName,
        creatorName,
        email,
        compensationOption: compLabel,
        wigNames: finalWigNames,
      });
    } catch {
      setError("Network error while submitting your form. Please retry.");
      setSubmitting(false);
    }
  }

  if (!isCampaignOpen) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[#C8A24A]/40 bg-white p-8 text-center shadow-sm">
        <h1 className="font-serif text-3xl font-semibold text-[#111111]">
          Campaign Submissions Closed
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#111111]/75">
          {closedMessage ||
            "The Nile & Quill Beauty Creator Collaboration & Wig Seeding campaign is not currently accepting new forms."}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/track"
            className="rounded-full bg-[#16654B] px-6 py-3 text-sm font-semibold text-[#FAF6F0]"
          >
            Track Existing Submission
          </Link>
          <Link
            href="/"
            className="rounded-full border border-[#111111]/20 px-6 py-3 text-sm font-semibold text-[#111111]"
          >
            Back to Beauty Home
          </Link>
        </div>
      </div>
    );
  }

  // STEP 1: REFERENCE CODE GATE
  if (!verifiedCode) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="overflow-hidden rounded-3xl border border-[#C8A24A]/45 bg-white shadow-lg">
          <div className="bg-[#16654B] px-6 py-8 text-center text-[#FAF6F0] sm:px-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#111111]/40 text-[#D4AF37]">
              <KeyRound className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
              Invite-Only Creator Portal
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
              Enter Your Reference Code
            </h1>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#FAF6F0]/80 sm:text-sm">
              Enter the official Nile &amp; Quill Beauty reference code shared
              with you via DM or email to unlock the{" "}
              <strong>Creator Collaboration &amp; Wig Seeding Form</strong>.
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {refError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
              >
                {refError}
              </div>
            )}

            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div>
                <label
                  htmlFor="reference-code-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75"
                >
                  Creator Reference Code *
                </label>
                <input
                  id="reference-code-input"
                  type="text"
                  required
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                  placeholder="e.g. NQ-COLLAB-2026"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/25 bg-[#FAF6F0]/50 px-4 py-3.5 font-mono text-base uppercase tracking-wider text-[#111111] outline-none focus:border-[#16654B]"
                />
              </div>

              <button
                type="submit"
                disabled={verifyingCode}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-4 text-sm font-bold text-[#FAF6F0] shadow-md transition hover:bg-[#1E7D5E] disabled:opacity-60"
              >
                <Lock className="h-4 w-4 text-[#D4AF37]" />
                {verifyingCode
                  ? "Verifying Reference Code…"
                  : "Verify Code & Open Seeding Form"}
              </button>
            </form>

            <div className="mt-6 rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0] p-4 text-xs leading-relaxed text-[#111111]/75">
              <p className="font-semibold text-[#16654B]">
                Don&apos;t have a Reference Code yet?
              </p>
              <p className="mt-1">
                Reference codes are issued directly by our creator partnerships
                team. Reach out via our{" "}
                <Link href="/contact" className="font-semibold text-[#16654B] underline">
                  Contact Concierge
                </Link>{" "}
                page with your social media links to request an invite.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: UNLOCKED 5-SECTION CREATOR COLLABORATION & WIG SEEDING FORM
  return (
    <div className="mx-auto max-w-4xl">
      {/* Verified Reference Code Banner */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#16654B]/25 bg-[#16654B]/5 px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-xs font-semibold text-[#16654B] sm:text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16654B]" />
          <span>
            Reference Code Verified:{" "}
            <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-[#111111]">
              {verifiedCode}
            </code>
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setVerifiedCode(null);
            setRefError(null);
          }}
          className="text-xs font-semibold text-[#16654B] underline hover:text-[#1E7D5E]"
        >
          Use a Different Code
        </button>
      </div>

      {/* Form Title & Header Description Card */}
      <div className="overflow-hidden rounded-3xl border border-[#C8A24A]/45 bg-white shadow-sm">
        <div className="bg-[#16654B] px-6 py-8 text-[#FAF6F0] sm:px-10">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
            <Gift className="h-4 w-4" />
            Nile &amp; Quill Beauty · Official Campaign Brief
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
            Creator Collaboration &amp; Wig Seeding Form
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#FAF6F0]/90 sm:text-base">
            Welcome! We’re excited to collaborate with you on our upcoming hair
            campaign. Here is how this seeding collaboration works:
          </p>
        </div>

        <div className="grid gap-4 border-b border-[#C8A24A]/25 bg-[#FAF6F0]/70 p-6 sm:grid-cols-2 sm:p-8">
          <div className="rounded-2xl border border-[#C8A24A]/35 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#16654B]">
              What You Receive
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#111111]/85">
              <strong>3 wigs shipped to your doorstep</strong> (2 luxury units
              valued at $300–$400 each + 1 unit valued at $50).
            </p>
          </div>

          <div className="rounded-2xl border border-[#C8A24A]/35 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#16654B]">
              What You Create
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#111111]/85">
              <strong>1 video showcasing all 3 wigs</strong> (full styling/shot
              brief will be shared once your form is approved).
            </p>
          </div>

          <div className="rounded-2xl border border-[#C8A24A]/35 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#16654B]">
              Your Reward (You Choose)
            </p>
            <ul className="mt-1.5 space-y-1 text-sm leading-relaxed text-[#111111]/85">
              <li>
                <strong>Option A:</strong> Keep the $50 wig for free and return
                the 2 luxury wigs.
              </li>
              <li>
                <strong>Option B:</strong> Return all 3 wigs and receive $60 in
                payment.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#16654B]/30 bg-[#16654B]/5 p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#16654B]">
              <Truck className="h-4 w-4" />
              Zero Shipping Costs
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#111111]/85">
              <strong>You spend nothing.</strong> Our dispatch rider will deliver
              the package to you and pick up the returnable wigs directly from
              your location at zero cost to you.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-10 p-6 sm:p-10">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-sm font-medium text-red-900"
            >
              {error}
            </div>
          )}

          {/* SECTION 1 */}
          <section className="space-y-5">
            <div className="border-b border-[#C8A24A]/30 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8A24A]">
                Section 1 of 5
              </span>
              <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#111111]">
                Section 1: Creator Information
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full legal name"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                  Creator / Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder="Your creator alias or brand name"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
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

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                  WhatsApp / Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Primary Social Media Handle &amp; Link (TikTok, Instagram, or YouTube) *
              </label>
              <input
                type="text"
                required
                value={primarySocial}
                onChange={(e) => setPrimarySocial(e.target.value)}
                placeholder="e.g. @yourhandle — https://tiktok.com/@yourhandle"
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Secondary Social Media Handle &amp; Link (Optional)
              </label>
              <input
                type="text"
                value={secondarySocial}
                onChange={(e) => setSecondarySocial(e.target.value)}
                placeholder="e.g. Instagram or YouTube link (optional)"
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
              />
            </div>
          </section>

          {/* SECTION 2 */}
          <section className="space-y-5">
            <div className="border-b border-[#C8A24A]/30 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8A24A]">
                Section 2 of 5
              </span>
              <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#111111]">
                Section 2: Delivery &amp; Free Dispatch Pickup Details
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Full Street Address (for Delivery &amp; Rider Pickup) *
              </label>
              <textarea
                rows={3}
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="House number, street name, estate/apartment details"
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                  City &amp; State *
                </label>
                <input
                  type="text"
                  required
                  value={cityState}
                  onChange={(e) => setCityState(e.target.value)}
                  placeholder="e.g. Lekki, Lagos"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                  Nearest Landmark / Bus Stop *
                </label>
                <input
                  type="text"
                  required
                  value={nearestLandmark}
                  onChange={(e) => setNearestLandmark(e.target.value)}
                  placeholder="To help our dispatch rider find you easily"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                  Active Phone Number for the Dispatch Rider *
                </label>
                <input
                  type="tel"
                  required
                  value={dispatchPhone}
                  onChange={(e) => setDispatchPhone(e.target.value)}
                  placeholder="Direct reachable number on delivery/pickup day"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                  Preferred Days / Time Window for Delivery &amp; Pickup (Optional)
                </label>
                <input
                  type="text"
                  value={deliveryWindow}
                  onChange={(e) => setDeliveryWindow(e.target.value)}
                  placeholder="e.g. Weekdays 10am – 4pm"
                  className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
                />
              </div>
            </div>
          </section>

          {/* SECTION 3 */}
          <section className="space-y-5">
            <div className="border-b border-[#C8A24A]/30 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8A24A]">
                Section 3 of 5
              </span>
              <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#111111]">
                Section 3: Wig Selection &amp; Reward Preference
              </h2>
            </div>

            {/* 3-Wig Box Selection: Pick 2 Luxury Wigs + 1 Default $50 Mystery Unbox Wig */}
            <div className="rounded-2xl border border-[#C8A24A]/35 bg-[#FAF6F0]/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#16654B]">
                    Your 3-Wig Seeding Box ({selectedWigs.length}/{MAX_WIG_PICKS} Luxury Picks + 1 Default $50 Wig)
                  </p>
                  <p className="text-xs text-[#111111]/65">
                    Pick up to 2 luxury wigs from our catalog — your 3rd wig is our default $50 Mystery Unboxing unit!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#16654B] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#16654B] hover:bg-[#16654B] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {selectedWigs.length > 0
                    ? `Change Luxury Picks (${selectedWigs.length}/2)`
                    : "Pick 2 Luxury Wigs"}
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {selectedWigs.map((w, idx) => (
                  <div
                    key={w.id}
                    className="flex items-center gap-2.5 rounded-xl border border-[#C8A24A]/35 bg-white p-2.5"
                  >
                    <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F0E6D6]">
                      <Image
                        src={w.image_url}
                        alt={w.name}
                        fill
                        sizes="40px"
                        unoptimized={w.image_url.startsWith("data:")}
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase text-[#16654B]">
                        Pick #{idx + 1} {w.price_worth ? `· ${w.price_worth}` : ""}
                      </p>
                      <p className="truncate text-xs font-semibold text-[#111111]">
                        {w.name}
                      </p>
                      <p className="truncate text-[10px] text-[#111111]/60">
                        {w.length}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWig(w.id)}
                      aria-label={`Remove ${w.name}`}
                      className="p-1 text-[#111111]/40 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {/* Always-Shown Default $50 Mystery Unboxing Wig */}
                <div className="flex items-center gap-2.5 rounded-xl border border-[#16654B]/40 bg-[#16654B]/10 p-2.5">
                  <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#16654B]">
                    <Image
                      src={MYSTERY_UNBOX_ITEM.image_url}
                      alt={MYSTERY_UNBOX_ITEM.name}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#16654B]">
                      <Lock className="h-2.5 w-2.5" />
                      Default · Worth $50
                    </p>
                    <p className="truncate text-xs font-semibold text-[#111111]">
                      Mystery $50 Wig
                    </p>
                    <p className="truncate text-[10px] text-[#111111]/70">
                      Need Unboxing to See
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Wig Style, Texture, or Length Preferences (Optional)
              </label>
              <p className="mt-1 text-xs text-[#111111]/60">
                Let us know your preferred lengths or textures, and we will match
                them as closely as possible based on available stock.
              </p>
              <textarea
                rows={3}
                value={wigPreferences}
                onChange={(e) => setWigPreferences(e.target.value)}
                placeholder="e.g. Prefer 22–26 inch Bone Straight in #1B Jet Black and a 14-inch blunt bob..."
                className="mt-2 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Choose Your Compensation Option *
              </span>
              <div className="mt-2.5 space-y-3">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    compensationOption === "option_a"
                      ? "border-[#16654B] bg-[#16654B]/5 ring-1 ring-[#16654B]"
                      : "border-[#111111]/15 bg-[#FAF6F0]/35 hover:border-[#16654B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="compensationOption"
                    required
                    checked={compensationOption === "option_a"}
                    onChange={() => setCompensationOption("option_a")}
                    className="mt-1 h-4 w-4 accent-[#16654B]"
                  />
                  <span className="text-sm font-medium text-[#111111]">
                    <strong>Option A:</strong> Keep the $50 wig + return the two
                    $300–$400 wigs via free dispatch pickup.
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    compensationOption === "option_b"
                      ? "border-[#16654B] bg-[#16654B]/5 ring-1 ring-[#16654B]"
                      : "border-[#111111]/15 bg-[#FAF6F0]/35 hover:border-[#16654B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="compensationOption"
                    required
                    checked={compensationOption === "option_b"}
                    onChange={() => setCompensationOption("option_b")}
                    className="mt-1 h-4 w-4 accent-[#16654B]"
                  />
                  <span className="text-sm font-medium text-[#111111]">
                    <strong>Option B:</strong> Return all 3 wigs via free dispatch
                    pickup + receive $60 payment.
                  </span>
                </label>
              </div>
            </div>

            <div
              className={`rounded-2xl border p-4 transition ${
                compensationOption === "option_b"
                  ? "border-[#C8A24A] bg-[#FAF6F0]"
                  : "border-[#111111]/15 bg-[#FAF6F0]/25"
              }`}
            >
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Payment Details (Fill this out ONLY if you selected Option B)
              </label>
              <p className="mt-1 text-xs text-[#111111]/60">
                Provide your Bank Name, Account Number, and Account Name (or
                preferred payment method/handle).
              </p>
              <textarea
                rows={2}
                value={paymentDetails}
                onChange={(e) => setPaymentDetails(e.target.value)}
                placeholder={
                  compensationOption === "option_b"
                    ? "Bank Name · Account Number · Account Name"
                    : "Leave blank if you selected Option A"
                }
                className="mt-2 w-full rounded-xl border border-[#111111]/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#16654B]"
              />
            </div>
          </section>

          {/* SECTION 4 */}
          <section className="space-y-5">
            <div className="border-b border-[#C8A24A]/30 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8A24A]">
                Section 4 of 5
              </span>
              <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#111111]">
                Section 4: Content Timeline &amp; Usage
              </h2>
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Can you film and submit the 3-wig video within 5 days of receiving your package? *
              </span>
              <div className="mt-2.5 space-y-3">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    canDeliver5Days === "yes_5_days"
                      ? "border-[#16654B] bg-[#16654B]/5 ring-1 ring-[#16654B]"
                      : "border-[#111111]/15 bg-[#FAF6F0]/35 hover:border-[#16654B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="canDeliver5Days"
                    required
                    checked={canDeliver5Days === "yes_5_days"}
                    onChange={() => setCanDeliver5Days("yes_5_days")}
                    className="mt-1 h-4 w-4 accent-[#16654B]"
                  />
                  <span className="text-sm font-medium text-[#111111]">
                    Yes, I can deliver within 5 days.
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    canDeliver5Days === "need_more_time"
                      ? "border-[#16654B] bg-[#16654B]/5 ring-1 ring-[#16654B]"
                      : "border-[#111111]/15 bg-[#FAF6F0]/35 hover:border-[#16654B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="canDeliver5Days"
                    required
                    checked={canDeliver5Days === "need_more_time"}
                    onChange={() => setCanDeliver5Days("need_more_time")}
                    className="mt-1 h-4 w-4 accent-[#16654B]"
                  />
                  <span className="text-sm font-medium text-[#111111]">
                    I need slightly more time (please specify your earliest
                    delivery date below).
                  </span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                If you need more time, what is your earliest submission date? (Optional)
              </label>
              <input
                type="text"
                value={earliestSubmissionDate}
                onChange={(e) => setEarliestSubmissionDate(e.target.value)}
                placeholder="e.g. Within 7 days of delivery / Dec 24, 2026"
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/80">
                Content Usage Rights *
              </span>
              <div className="mt-2.5 space-y-3">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    contentUsageRights === "organic_and_paid"
                      ? "border-[#16654B] bg-[#16654B]/5 ring-1 ring-[#16654B]"
                      : "border-[#111111]/15 bg-[#FAF6F0]/35 hover:border-[#16654B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="contentUsageRights"
                    required
                    checked={contentUsageRights === "organic_and_paid"}
                    onChange={() => setContentUsageRights("organic_and_paid")}
                    className="mt-1 h-4 w-4 accent-[#16654B]"
                  />
                  <span className="text-sm font-medium text-[#111111]">
                    I grant the brand rights to repost and use the video across
                    organic social media and paid ads.
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    contentUsageRights === "organic_only"
                      ? "border-[#16654B] bg-[#16654B]/5 ring-1 ring-[#16654B]"
                      : "border-[#111111]/15 bg-[#FAF6F0]/35 hover:border-[#16654B]/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="contentUsageRights"
                    required
                    checked={contentUsageRights === "organic_only"}
                    onChange={() => setContentUsageRights("organic_only")}
                    className="mt-1 h-4 w-4 accent-[#16654B]"
                  />
                  <span className="text-sm font-medium text-[#111111]">
                    I grant organic reposting rights only.
                  </span>
                </label>
              </div>
            </div>
          </section>

          {/* SECTION 5 */}
          <section className="space-y-4">
            <div className="border-b border-[#C8A24A]/30 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8A24A]">
                Section 5 of 5
              </span>
              <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#111111]">
                Section 5: Return Logistics &amp; Product Care Agreement
              </h2>
              <p className="mt-1 text-xs font-medium text-[#16654B]">
                Please check every box below to confirm you understand and agree
                to the terms (Required — Must select all 5):
              </p>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/55 p-4 text-sm leading-relaxed text-[#111111]/85">
                <input
                  type="checkbox"
                  required
                  checked={agreed3WigDeliverable}
                  onChange={(e) => setAgreed3WigDeliverable(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-[#16654B]"
                />
                <span>
                  <strong>3-Wig Deliverable:</strong> I agree to feature all 3
                  wigs in my video according to the campaign brief.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/55 p-4 text-sm leading-relaxed text-[#111111]/85">
                <input
                  type="checkbox"
                  required
                  checked={agreedZeroCostPickup}
                  onChange={(e) => setAgreedZeroCostPickup(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-[#16654B]"
                />
                <span>
                  <strong>Zero-Cost Dispatch Pickup:</strong> I understand a
                  dispatch rider will pick up the returnable wigs from my address
                  at no cost to me.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/55 p-4 text-sm leading-relaxed text-[#111111]/85">
                <input
                  type="checkbox"
                  required
                  checked={agreedWigCare}
                  onChange={(e) => setAgreedWigCare(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-[#16654B]"
                />
                <span>
                  <strong>Care of Returnable Wigs:</strong> I will handle the
                  returnable wigs ($300–$400 units) carefully during filming—no
                  cutting, dyeing, bleaching, or heavy glue damage—and return
                  them in their original packaging.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/55 p-4 text-sm leading-relaxed text-[#111111]/85">
                <input
                  type="checkbox"
                  required
                  checked={agreedPickupReadiness}
                  onChange={(e) => setAgreedPickupReadiness(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-[#16654B]"
                />
                <span>
                  <strong>Pickup Readiness:</strong> I will have the wigs packed
                  and ready for dispatch pickup within 48 hours of completing my
                  video.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/55 p-4 text-sm leading-relaxed text-[#111111]/85">
                <input
                  type="checkbox"
                  required
                  checked={agreedPayoutRelease}
                  onChange={(e) => setAgreedPayoutRelease(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 rounded accent-[#16654B]"
                />
                <span>
                  <strong>Payout Release (Option B):</strong> If I selected the
                  $60 payout, I understand payment will be sent immediately once
                  the dispatch rider confirms pickup of all 3 wigs in good
                  condition.
                </span>
              </label>
            </div>
          </section>

          <CaptchaWidget onChange={setCaptcha} refreshSignal={captchaRefresh} />

          <div className="space-y-3">
            <button
              type="submit"
              disabled={submitting || !allAgreementsChecked}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-4 text-sm font-bold text-[#FAF6F0] shadow-md transition hover:bg-[#1E7D5E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Video className="h-4 w-4 text-[#D4AF37]" />
              {submitting
                ? "Submitting Creator Seeding Form…"
                : "Submit Creator Collaboration & Wig Seeding Form"}
            </button>
            <p className="text-center text-xs text-[#111111]/60">
              <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#16654B]" />
              By submitting, you agree to our{" "}
              <Link href="/terms" className="font-semibold text-[#16654B] underline">
                Collaboration Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-[#16654B] underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </form>
      </div>

      {/* Unique Tracking Code Popup on Submit */}
      {submittedResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#C8A24A] bg-white p-6 text-center shadow-2xl sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#16654B] text-[#D4AF37]">
              <Clock className="h-6 w-6" />
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#16654B]">
              Application Received
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#111111]">
              Check Back Within 24 Hours for Approval
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#111111]/75 sm:text-sm">
              Our creator partnerships team is reviewing your submission. Save
              your <strong>Unique Tracking ID</strong> below (your PDF receipt
              was also downloaded automatically) and check back within{" "}
              <strong>24 hours</strong>.
            </p>

            <div className="mt-5 rounded-2xl border border-[#C8A24A] bg-[#16654B] p-5 text-[#FAF6F0]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                Your Unique Tracking ID
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold tracking-widest text-white sm:text-3xl">
                {submittedResult.trackingCode}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        submittedResult.trackingCode
                      );
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2500);
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C8A24A] px-4 py-2 text-xs font-bold text-[#111111] transition hover:bg-[#D4AF37]"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Tracking ID
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadGiveawayReceiptPdf({
                      trackingCode: submittedResult.trackingCode,
                      referenceCode: submittedResult.referenceCode,
                      fullName: submittedResult.fullName,
                      creatorName: submittedResult.creatorName,
                      email: submittedResult.email,
                      compensationOption: submittedResult.compensationOption,
                      wigNames: submittedResult.wigNames,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/60 bg-[#111111]/40 px-4 py-2 text-xs font-bold text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-[#111111]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF Receipt
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-[#C8A24A]/35 bg-[#FAF6F0] p-4 text-left text-xs leading-relaxed text-[#111111]/80">
              <p className="font-bold uppercase tracking-wider text-[#16654B]">
                What Happens Next
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  <strong>Within 24 Hours:</strong> Check your status on the
                  Tracking Page using your Tracking ID and email.
                </li>
                <li>
                  <strong>Once Approved:</strong> Your tracking page will unlock
                  your <strong>3-wig seeding details, full styling/shot brief</strong>,
                  and your <strong>live dispatch / courier tracking link</strong>.
                </li>
              </ul>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={`/track?code=${encodeURIComponent(submittedResult.trackingCode)}&email=${encodeURIComponent(submittedResult.email)}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#1E7D5E]"
              >
                Go to Tracking Page
                <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  const params = new URLSearchParams({
                    code: submittedResult.trackingCode,
                    email: submittedResult.email,
                    wig: submittedResult.wigNames.join(", "),
                    emailSent: submittedResult.emailSent ? "1" : "0",
                  });
                  router.push(`/enter/success?${params.toString()}`);
                }}
                className="rounded-full border border-[#111111]/20 px-5 py-3.5 text-xs font-semibold text-[#111111] hover:bg-[#FAF6F0]"
              >
                View Receipt Summary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional Lookbook Style Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#FAF6F0] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#C8A24A]/30 pb-4">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                  Pick Up to 2 Luxury Wigs
                </h3>
                <p className="text-xs font-semibold text-[#16654B]">
                  {selectedWigs.length} / {MAX_WIG_PICKS} Luxury Picks Selected (+ Default $50 Mystery Unboxing Wig Auto-Included)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-full p-2 text-[#111111]/70 hover:bg-[#F0E6D6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {wigs.map((wig) => {
                const isSelected = selectedWigs.some((w) => w.id === wig.id);
                const disabled = !isSelected && selectedWigs.length >= MAX_WIG_PICKS;
                return (
                  <button
                    key={wig.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleWig(wig)}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[#16654B] bg-[#16654B]/5 ring-2 ring-[#16654B]"
                        : disabled
                          ? "cursor-not-allowed border-[#111111]/10 bg-white/50 opacity-50"
                          : "border-[#C8A24A]/30 bg-white hover:border-[#16654B]"
                    }`}
                  >
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-[#F0E6D6]">
                      <Image
                        src={wig.image_url}
                        alt={wig.name}
                        fill
                        sizes="56px"
                        unoptimized={wig.image_url.startsWith("data:")}
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif text-lg font-semibold text-[#111111]">
                        {wig.name}
                      </p>
                      <p className="truncate text-xs text-[#111111]/65">
                        {wig.length} · {wig.texture}
                        {wig.price_worth ? ` · Worth ${wig.price_worth}` : ""}
                      </p>
                    </div>
                    {isSelected && <Check className="h-5 w-5 text-[#16654B]" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 text-right">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-full bg-[#16654B] px-6 py-2.5 text-xs font-semibold text-[#FAF6F0]"
              >
                Done ({selectedWigs.length}/{MAX_WIG_PICKS})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
