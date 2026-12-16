import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { Gift, KeyRound, Lock, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WigCard } from "@/components/WigCard";
import { GiveawayCartBar } from "@/components/GiveawayCartBar";
import {
  DEFAULT_MYSTERY_WIG,
  getCampaignSettings,
  getCampaignStatus,
  getPublicWigs,
} from "@/lib/data";

async function CollectionContent() {
  await connection();
  const [wigs, campaign] = await Promise.all([
    getPublicWigs(),
    getCampaignSettings(),
  ]);
  const status = getCampaignStatus(campaign);

  return (
    <>
      <div className="rounded-3xl bg-[#16654B] px-6 py-10 text-center text-[#FAF6F0] sm:px-10">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
          <Sparkles className="h-4 w-4" />
          Nile &amp; Quill Beauty · Signature Lookbook
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold sm:text-5xl">
          Pick 2 Luxury Crowns + 1 Mystery $50 Wig
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#FAF6F0]/85 sm:text-base">
          Select up to <strong>2 luxury wigs</strong> from our {wigs.length}{" "}
          signature crowns below. Every creator seeding box also includes{" "}
          <strong>1 default $50 Mystery Wig (Need Unboxing to See)</strong>!
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/enter"
            className="inline-flex items-center gap-2 rounded-full bg-[#C8A24A] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#111111] transition hover:bg-[#D4AF37]"
          >
            <KeyRound className="h-4 w-4" />
            Enter Reference Code
          </Link>
        </div>
      </div>

      {!status.isOpen && (
        <div className="mt-6 rounded-2xl border border-amber-400/50 bg-amber-50 px-5 py-4 text-center text-sm font-medium text-amber-950">
          {status.reason === "paused"
            ? "Creator campaign submissions are temporarily paused."
            : status.reason === "not_started"
              ? `Campaign submissions open on ${new Date(campaign.open_at).toLocaleString()}.`
              : "The current creator seeding campaign window has closed."}
        </div>
      )}

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {wigs.map((wig) => (
          <WigCard key={wig.id} wig={wig} isCampaignOpen={status.isOpen} />
        ))}
      </div>

      {/* Auto-Included 3rd Wig: Default $50 Mystery Unboxing Card */}
      <div className="mt-10 overflow-hidden rounded-3xl border border-[#C8A24A]/60 bg-gradient-to-r from-[#16654B] via-[#1B7658] to-[#12523D] text-[#FAF6F0] shadow-lg">
        <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-12">
          <div className="md:col-span-3">
            <div className="relative mx-auto aspect-[4/5] max-w-[180px] overflow-hidden rounded-2xl border border-[#D4AF37]/50 bg-[#0E4432] shadow-md">
              <Image
                src={DEFAULT_MYSTERY_WIG.image_url}
                alt={DEFAULT_MYSTERY_WIG.name}
                fill
                sizes="180px"
                className="object-cover"
              />
            </div>
          </div>
          <div className="md:col-span-9">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#111111]">
              <Gift className="h-3.5 w-3.5" />
              Auto-Included 3rd Wig · Worth $50
            </div>
            <h2 className="mt-3 font-serif text-2xl font-semibold sm:text-3xl">
              {DEFAULT_MYSTERY_WIG.name}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#FAF6F0]/90">
              Alongside the <strong>2 luxury wigs</strong> you select above, your
              seeding box automatically includes a sealed{" "}
              <strong>$50 Nile &amp; Quill Mystery Wig</strong> — you&apos;ll
              need to unbox it on camera to reveal the style! Under{" "}
              <strong>Option A</strong>, this $50 wig is yours to keep for free.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#FAF6F0]/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-[#F5DF98]">
              <Lock className="h-3.5 w-3.5" />
              Automatically Added to Every Creator Seeding Box
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function CollectionPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm text-[#111111]/60">
              Loading collection…
            </div>
          }
        >
          <CollectionContent />
        </Suspense>
      </main>
      <SiteFooter />
      <GiveawayCartBar />
    </div>
  );
}
