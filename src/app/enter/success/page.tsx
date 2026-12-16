import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SuccessClient } from "@/components/SuccessClient";

async function SuccessContent({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    email?: string;
    wig?: string;
    emailSent?: string;
  }>;
}) {
  const params = await searchParams;
  const code = params.code?.trim();
  const email = params.email?.trim() || "";
  const wigName =
    params.wig?.trim() || "3-Wig Creator Seeding Package (2 Luxury + 1 $50 Unit)";
  const emailSent = params.emailSent === "1";

  if (!code) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[#C8A24A]/35 bg-white p-8 text-center">
        <h1 className="font-serif text-2xl font-semibold">
          No Submission Found
        </h1>
        <p className="mt-2 text-sm text-[#111111]/70">
          Enter your Creator Reference Code to unlock the collaboration seeding
          form.
        </p>
        <Link
          href="/enter"
          className="mt-5 inline-block rounded-full bg-[#16654B] px-6 py-3 text-sm font-semibold text-[#FAF6F0]"
        >
          Enter Reference Code
        </Link>
      </div>
    );
  }

  return (
    <SuccessClient
      code={code}
      email={email}
      wigName={wigName}
      emailSent={emailSent}
    />
  );
}

export default function EntrySuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    email?: string;
    wig?: string;
    emailSent?: string;
  }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <Suspense
          fallback={<div className="py-20 text-center text-sm">Loading…</div>}
        >
          <SuccessContent searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
