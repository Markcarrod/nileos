import Link from "next/link";
import { Award, Crown, Sparkles, Video } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#C8A24A]/35 bg-white p-8 shadow-sm sm:p-12">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
            <Sparkles className="h-4 w-4 text-[#C8A24A]" />
            The House of Nile &amp; Quill
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#111111]">
            About Nile &amp; Quill Beauty
          </h1>

          <div className="mt-6 space-y-4 text-base leading-relaxed text-[#111111]/80">
            <p>
              Nile &amp; Quill Beauty was founded on a singular standard: luxury
              hair should look undetectable, feel weightless, and move with
              effortless grace. Every crown in our atelier is crafted from 100%
              unprocessed, cuticle-aligned virgin hair paired with ultra-thin HD
              transparent lace engineered to melt seamlessly across complexions.
            </p>
            <p>
              Through our invite-only{" "}
              <strong>Paid Brand Collaboration &amp; Creator Wig Seeding Program</strong>,
              we partner with beauty, fashion, and lifestyle creators to film
              authentic styling content featuring our signature Bone Straight
              and luxury lace units.
            </p>
            <p>
              Approved creators receive a curated <strong>3-wig seeding box</strong>{" "}
              (two $300–$400 luxury units plus one $50 unit) delivered and
              collected by our dedicated dispatch riders at zero shipping cost,
              with the choice to keep the $50 unit or receive a direct $60
              creator payout upon return pickup.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/60 p-4">
              <Crown className="h-5 w-5 text-[#16654B]" />
              <h2 className="mt-2 font-serif text-lg font-semibold text-[#111111]">
                100% Virgin Hair
              </h2>
              <p className="mt-1 text-xs text-[#111111]/70">
                Double-drawn, silky strands with natural luster and longevity.
              </p>
            </div>
            <div className="rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/60 p-4">
              <Video className="h-5 w-5 text-[#16654B]" />
              <h2 className="mt-2 font-serif text-lg font-semibold text-[#111111]">
                Paid Creator Collabs
              </h2>
              <p className="mt-1 text-xs text-[#111111]/70">
                Structured seeding briefs with flexible product or cash rewards.
              </p>
            </div>
            <div className="rounded-2xl border border-[#C8A24A]/30 bg-[#FAF6F0]/60 p-4">
              <Award className="h-5 w-5 text-[#16654B]" />
              <h2 className="mt-2 font-serif text-lg font-semibold text-[#111111]">
                Zero-Cost Dispatch
              </h2>
              <p className="mt-1 text-xs text-[#111111]/70">
                Doorstep delivery and return pickup handled by our riders.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/enter"
              className="inline-block rounded-full bg-[#16654B] px-7 py-3.5 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#1E7D5E]"
            >
              Enter Creator Reference Code
            </Link>
            <Link
              href="/collection"
              className="inline-block rounded-full border border-[#16654B] px-7 py-3.5 text-sm font-semibold text-[#16654B] transition hover:bg-[#FAF6F0]"
            >
              Explore Hair Collection
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
