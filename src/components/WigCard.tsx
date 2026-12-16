"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Plus, ShoppingBag, Sparkles } from "lucide-react";
import { MAX_WIG_PICKS, useGiveawayCart } from "./GiveawayCartProvider";
import type { Wig } from "@/lib/types";

interface WigCardProps {
  wig: Wig;
  isCampaignOpen?: boolean;
}

export function WigCard({ wig, isCampaignOpen = true }: WigCardProps) {
  const { hasWig, toggleWig, isFull, setDrawerOpen } = useGiveawayCart();
  const inBag = hasWig(wig.id);

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
        inBag
          ? "border-[#16654B] ring-2 ring-[#16654B]"
          : "border-[#C8A24A]/30"
      }`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F0E6D6]">
        <Image
          src={wig.image_url}
          alt={wig.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          unoptimized={wig.image_url.startsWith("data:")}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#16654B]/90 px-3 py-1 text-[11px] font-semibold text-[#FAF6F0] backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-[#D4AF37]" />
          {wig.lace_type}
        </div>
        {inBag && (
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-bold text-[#111111] shadow">
            <Check className="h-3.5 w-3.5" />
            Selected
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-2xl font-semibold text-[#111111]">
            {wig.name}
          </h3>
          {wig.price_worth && (
            <span className="shrink-0 rounded-full border border-[#C8A24A]/60 bg-[#FAF6F0] px-3 py-1 text-xs font-bold text-[#16654B]">
              Worth {wig.price_worth}
            </span>
          )}
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#111111]/70">
          {wig.description}
        </p>

        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#FAF6F0] p-3 text-xs">
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#111111]/55">
              Length
            </dt>
            <dd className="mt-0.5 font-semibold text-[#111111]">{wig.length}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#111111]/55">
              Texture
            </dt>
            <dd className="mt-0.5 font-semibold text-[#111111]">{wig.texture}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-[#111111]/55">
              Color
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-[#111111]" title={wig.color}>
              {wig.color}
            </dd>
          </div>
        </dl>

        <div className="mt-5 pt-1">
          {!isCampaignOpen ? (
            <Link
              href="/track"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-5 py-3 text-sm font-semibold text-[#FAF6F0]"
            >
              Track Existing Entry
            </Link>
          ) : inBag ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => toggleWig(wig)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#16654B] bg-[#16654B]/10 px-4 py-3 text-sm font-semibold text-[#16654B] transition hover:bg-red-50 hover:border-red-600 hover:text-red-700"
              >
                <Check className="h-4 w-4" />
                Added (Remove)
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="View bag"
                className="inline-flex items-center justify-center rounded-full bg-[#16654B] px-4 py-3 text-[#D4AF37] transition hover:bg-[#1E7D5E]"
              >
                <ShoppingBag className="h-4 w-4" />
              </button>
            </div>
          ) : isFull ? (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#C8A24A] bg-[#FAF6F0] px-5 py-3 text-sm font-semibold text-[#111111] transition hover:bg-[#F0E6D6]"
            >
              2/{MAX_WIG_PICKS} Luxury Picks Selected · Edit Box
            </button>
          ) : (
            <button
              type="button"
              onClick={() => toggleWig(wig)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-5 py-3 text-sm font-semibold text-[#FAF6F0] transition-colors hover:bg-[#1E7D5E]"
            >
              <Plus className="h-4 w-4 text-[#D4AF37]" />
              Select Luxury Pick ({MAX_WIG_PICKS} Max)
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
