import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TrackClient } from "@/components/TrackClient";

async function TrackContent({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    email?: string;
    fromRef?: string;
    state?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <TrackClient
      initialCode={params.code?.toUpperCase() || ""}
      initialEmail={params.email || ""}
      redirectedFromRef={params.fromRef === "1"}
      redirectedState={params.state || ""}
    />
  );
}

export default function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    email?: string;
    fromRef?: string;
    state?: string;
  }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm">Loading tracker…</div>
          }
        >
          <TrackContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
