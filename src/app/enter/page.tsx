import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { EntryFormClient } from "@/components/EntryFormClient";
import { getCampaignSettings, getCampaignStatus, getPublicWigs } from "@/lib/data";

async function EnterContent({
  searchParams,
}: {
  searchParams: Promise<{ wig?: string; wigs?: string; ref?: string; code?: string }>;
}) {
  await connection();
  const [params, wigs, campaign] = await Promise.all([
    searchParams,
    getPublicWigs(),
    getCampaignSettings(),
  ]);

  const rawIds = params.wigs
    ? params.wigs.split(",").map((v) => Number(v.trim()))
    : params.wig
      ? [Number(params.wig)]
      : [];
  const validIds = Array.from(
    new Set(rawIds.filter((id) => wigs.some((w) => w.id === id)))
  ).slice(0, 3);

  const initialRefCode = (params.ref || params.code || "").trim().toUpperCase();
  const status = getCampaignStatus(campaign);

  const closedMessage =
    status.reason === "paused"
      ? "Creator campaign submissions are temporarily paused by the Nile & Quill Beauty team."
      : status.reason === "not_started"
        ? `This creator campaign opens on ${new Date(campaign.open_at).toLocaleString()}.`
        : status.reason === "closed"
          ? "This Nile & Quill Beauty Creator Seeding campaign has closed."
          : null;

  return (
    <EntryFormClient
      wigs={wigs}
      initialWigIds={validIds}
      initialRefCode={initialRefCode}
      isCampaignOpen={status.isOpen}
      closedMessage={closedMessage}
    />
  );
}

export default function EnterPage({
  searchParams,
}: {
  searchParams: Promise<{ wig?: string; wigs?: string; ref?: string; code?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm text-[#111111]/60">
              Loading Creator Collaboration Portal…
            </div>
          }
        >
          <EnterContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
