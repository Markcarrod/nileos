import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { KeyRound, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WigCard } from "@/components/WigCard";
import { GiveawayCartBar } from "@/components/GiveawayCartBar";
import { getCampaignSettings, getCampaignStatus, getPublicWigs } from "@/lib/data";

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
          Bone Straight HD Lace Collection
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#FAF6F0]/85 sm:text-base">
          Explore our 12 signature 100% virgin Bone Straight styles. Invited
          creators can tag up to 3 reference styles below or unlock the{" "}
          <strong>Creator Collaboration &amp; Wig Seeding Form</strong> directly
          with their Reference Code.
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
