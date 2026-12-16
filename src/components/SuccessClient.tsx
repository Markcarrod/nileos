"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Clock, Copy, Download, Mail } from "lucide-react";
import { downloadGiveawayReceiptPdf } from "@/lib/pdfReceipt";

interface SuccessClientProps {
  code: string;
  email?: string;
  wigName: string;
  emailSent: boolean;
}

export function SuccessClient({
  code,
  email = "",
  wigName,
  emailSent,
}: SuccessClientProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  }

  function handleDownloadPdf() {
    downloadGiveawayReceiptPdf({
      trackingCode: code,
      email: email || undefined,
      wigNames: wigName
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
  }

  const trackHref = `/track?code=${encodeURIComponent(code)}${
    email ? `&email=${encodeURIComponent(email)}` : ""
  }`;

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-[#C8A24A]/45 bg-white p-8 text-center shadow-lg sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16654B] text-[#D4AF37]">
        <Clock className="h-7 w-7" />
      </div>

      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
        Collaboration Form Submitted
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#111111] sm:text-4xl">
        Check Back Within 24 Hours for Approval
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#111111]/75">
        Your Creator Collaboration &amp; Wig Seeding submission for{" "}
        <strong>{wigName}</strong> has been received. Our partnerships team
        reviews submissions within <strong>24 hours</strong>.
      </p>

      <div className="mt-6 rounded-2xl border border-[#C8A24A] bg-[#16654B] p-6 text-[#FAF6F0]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
          Your Unique Tracking ID
        </p>
        <p className="mt-2 font-mono text-2xl font-bold tracking-widest text-white sm:text-3xl">
          {code}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-full bg-[#C8A24A] px-5 py-2.5 text-xs font-bold text-[#111111] transition hover:bg-[#D4AF37]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied to Clipboard
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Tracking ID
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#111111]/40 px-5 py-2.5 text-xs font-bold text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-[#111111]"
          >
            <Download className="h-4 w-4" />
            Download PDF Receipt
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0] p-4 text-left text-xs leading-relaxed text-[#111111]/80">
        <p className="font-bold uppercase tracking-wider text-[#16654B]">
          How Approval &amp; Package Tracking Works
        </p>
        <ol className="mt-2 list-decimal space-y-1.5 pl-4">
          <li>
            <strong>Check Back in 24 Hours:</strong> Open the{" "}
            <Link
              href={trackHref}
              className="font-semibold text-[#16654B] underline"
            >
              Tracking Page
            </Link>{" "}
            and enter your Tracking ID + email.
          </li>
          <li>
            <strong>If Approved:</strong> You will see your{" "}
            <strong>3-wig seeding details, full styling/shot brief</strong>, and
            your <strong>live dispatch rider / courier tracking link</strong>.
          </li>
          <li>
            <strong>Zero Cost:</strong> Delivery and return pickup are handled
            100% free by our dispatch rider.
          </li>
        </ol>
      </div>

      {emailSent && (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#FAF6F0] px-4 py-3 text-xs text-[#111111]/80">
          <Mail className="h-4 w-4 text-[#16654B]" />A confirmation email with
          your Tracking ID has also been sent to your inbox.
        </div>
      )}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href={trackHref}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16654B] px-7 py-3.5 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#1E7D5E]"
        >
          Check Status &amp; Track Package
          <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
        </Link>
        <Link
          href="/"
          className="rounded-full border border-[#111111]/20 px-7 py-3.5 text-sm font-semibold text-[#111111] transition hover:bg-[#FAF6F0]"
        >
          Return to Beauty Home
        </Link>
      </div>
    </div>
  );
}
