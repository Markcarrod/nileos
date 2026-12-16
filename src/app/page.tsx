import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Crown,
  Gift,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Truck,
  Video,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CountdownTimer } from "@/components/CountdownTimer";
import { WigCard } from "@/components/WigCard";
import { FaqAccordion } from "@/components/FaqAccordion";
import { GiveawayCartBar } from "@/components/GiveawayCartBar";
import { CampaignReferenceWidget } from "@/components/CampaignReferenceWidget";
import {
  DEFAULT_MYSTERY_WIG,
  getCampaignSettings,
  getCampaignStatus,
  getPublicWigs,
} from "@/lib/data";

async function CampaignPortalSection() {
  await connection();
  const campaign = await getCampaignSettings();
  const status = getCampaignStatus(campaign);

  return (
    <section
      id="enter-campaign"
      className="relative overflow-hidden bg-gradient-to-br from-[#1B7A5B] via-[#16654B] to-[#11503B] py-16 text-[#FAF6F0] sm:py-20"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(212,175,55,0.22),transparent_60%)]" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/55 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#F5D97E]">
            <Video className="h-3.5 w-3.5" />
            Creator Collaboration &amp; Wig Seeding
          </span>
          <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight sm:text-5xl">
            Invited to Our Hair Seeding Campaign?{" "}
            <span className="text-[#D4AF37]">Enter Your Reference Code</span>
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#FAF6F0]/85 sm:text-base">
            We partner with beauty, fashion, and lifestyle creators to showcase
            our signature crowns in motion. Unlock your official seeding brief
            and doorstep dispatch form using your personal Reference Code.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#FAF6F0]/15 bg-white/5 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                3-Wig Seeding Box
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#FAF6F0]/85">
                Receive 2 luxury wigs ($300–$400 each) + 1 $50 unit delivered
                free to your doorstep to film 1 showcase video.
              </p>
            </div>
            <div className="rounded-2xl border border-[#FAF6F0]/15 bg-white/5 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                Flexible Creator Reward
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#FAF6F0]/85">
                Keep the $50 wig for free (Option A) or return all 3 via our
                free dispatch rider and receive $60 payment (Option B).
              </p>
            </div>
          </div>

          <div className="mt-6 max-w-md">
            <CountdownTimer
              openAt={campaign.open_at}
              closeAt={campaign.close_at}
              isPaused={campaign.is_paused}
            />
          </div>
        </div>

        <div className="lg:col-span-5">
          <CampaignReferenceWidget isOpen={status.isOpen} />
        </div>
      </div>
    </section>
  );
}

async function WigsShowcase() {
  await connection();
  const [wigs, campaign] = await Promise.all([
    getPublicWigs(),
    getCampaignSettings(),
  ]);
  const status = getCampaignStatus(campaign);

  return (
    <div className="mt-10 space-y-8">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {wigs.map((wig) => (
          <WigCard key={wig.id} wig={wig} isCampaignOpen={status.isOpen} />
        ))}
      </div>

      {/* Auto-Included $50 Mystery Unboxing Banner */}
      <div className="overflow-hidden rounded-3xl border border-[#C8A24A]/55 bg-gradient-to-r from-[#16654B] via-[#1B7658] to-[#12523D] p-6 text-[#FAF6F0] shadow-md sm:p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-32 w-26 shrink-0 overflow-hidden rounded-2xl border border-[#D4AF37]/50 bg-[#0E4432]">
            <Image
              src={DEFAULT_MYSTERY_WIG.image_url}
              alt={DEFAULT_MYSTERY_WIG.name}
              fill
              sizes="104px"
              className="object-cover"
            />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#111111]">
              <Gift className="h-3 w-3" />
              Plus Auto-Included 3rd Wig · Worth $50
            </span>
            <h3 className="mt-2 font-serif text-2xl font-semibold text-white">
              {DEFAULT_MYSTERY_WIG.name}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#FAF6F0]/85">
              Pick up to <strong>2 luxury crowns</strong> above — every seeding
              box automatically includes our sealed <strong>$50 Mystery Wig</strong>{" "}
              (need unboxing on camera to see the style!).
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-white/10 px-4 py-2 text-xs font-semibold text-[#F5DF98]">
            <Lock className="h-3.5 w-3.5" />
            Default Included
          </span>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const pillars = [
    {
      icon: Crown,
      title: "100% Virgin Cuticle Hair",
      desc: "Double-drawn, silky strands sourced ethically for lasting luster, zero shedding, and effortless heat styling.",
    },
    {
      icon: Sparkles,
      title: "Invisible HD Lace Melt",
      desc: "Ultra-thin 13x4, 13x6, and 5x5 HD lace pre-plucked with natural density to disappear seamlessly into the skin.",
    },
    {
      icon: Award,
      title: "Glueless Atelier Fit",
      desc: "Engineered with breathable caps and adjustable elastic bands so your crown stays secure from morning to midnight.",
    },
    {
      icon: Truck,
      title: "White-Glove Dispatch",
      desc: "Carefully packaged in our signature silk dust bags with tracked doorstep courier and dispatch rider service.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Luxury Beauty House Editorial Hero */}
        <section className="relative overflow-hidden border-b border-[#C8A24A]/30 bg-gradient-to-b from-[#FAF6F0] via-[#F6EFE4] to-[#EFE4D2]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(11,59,46,0.08),transparent_55%)]" />
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 md:items-center md:py-20">
            <div className="animate-fade-up md:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C8A24A]/60 bg-white/80 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#16654B]">
                <Sparkles className="h-3.5 w-3.5 text-[#C8A24A]" />
                The House of Nile &amp; Quill Beauty
              </div>

              <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-[#111111] sm:text-5xl lg:text-6xl">
                Effortless Luxury Hair,{" "}
                <span className="text-[#16654B]">Crafted to Melt.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#111111]/75 sm:text-lg">
                Discover double-drawn 100% virgin crowns and invisible HD lace
                units tailored for women who wear confidence like a second skin.
              </p>

              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <Link
                  href="/collection"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16654B] px-7 py-4 text-sm font-bold text-[#FAF6F0] shadow-md transition hover:bg-[#1E7D5E]"
                >
                  Explore Hair Collection
                  <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
                </Link>
                <Link
                  href="#enter-campaign"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#16654B] bg-white/90 px-7 py-4 text-sm font-bold text-[#16654B] transition hover:bg-[#16654B] hover:text-[#FAF6F0]"
                >
                  <KeyRound className="h-4 w-4 text-[#C8A24A]" />
                  Enter Creator Campaign
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#111111]/70">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16654B]" />
                  100% Unprocessed Virgin Hair
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16654B]" />
                  13x4 &amp; 13x6 HD Lace
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#16654B]" />
                  Glueless Ready-to-Wear
                </span>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="relative mx-auto max-w-md">
                <div className="absolute -inset-2 rounded-[2rem] border border-[#C8A24A]/45" />
                <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-[#C8A24A]/40 bg-[#E6DAC2] shadow-2xl">
                  <Image
                    src="/images/wigs/nile-crown.jpg"
                    alt="Nile & Quill Beauty Signature Bone Straight HD Lace Wig"
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, 42vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-[#C8A24A]/40 bg-[#111111]/80 p-4 text-[#FAF6F0] backdrop-blur-md">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                      Signature Atelier Unit
                    </p>
                    <p className="mt-0.5 font-serif text-xl font-semibold">
                      Nile Crown 24&quot; Bone Straight
                    </p>
                    <p className="text-xs text-[#FAF6F0]/75">
                      13x4 Transparent HD Lace · #1B Jet Black
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Beauty Brand Craftsmanship Pillars */}
        <section className="border-b border-[#C8A24A]/20 bg-white py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {pillars.map((pillar) => (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-[#C8A24A]/25 bg-[#FAF6F0]/55 p-6"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#16654B] text-[#D4AF37]">
                    <pillar.icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-serif text-xl font-semibold text-[#111111]">
                    {pillar.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#111111]/70">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Enter Creator Campaign & Reference Code Portal */}
        <Suspense
          fallback={
            <section
              id="enter-campaign"
              className="bg-[#16654B] px-4 py-20 text-center text-[#FAF6F0]"
            >
              Loading Creator Campaign Portal…
            </section>
          }
        >
          <CampaignPortalSection />
        </Suspense>

        {/* Signature Collection Lookbook */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
                Signature Lookbook
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#111111] sm:text-4xl">
                Signature HD Lace Crowns
              </h2>
            </div>
            <Link
              href="/collection"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16654B] hover:underline"
            >
              View Full Collection <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <Suspense
            fallback={
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-96 animate-pulse rounded-2xl bg-[#F0E6D6]"
                  />
                ))}
              </div>
            }
          >
            <WigsShowcase />
          </Suspense>
        </section>

        {/* FAQ */}
        <section className="border-t border-[#C8A24A]/25 bg-[#F4ECE0] py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
                Client &amp; Creator Concierge
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#111111] sm:text-4xl">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="mt-8">
              <FaqAccordion />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <GiveawayCartBar />
    </div>
  );
}
