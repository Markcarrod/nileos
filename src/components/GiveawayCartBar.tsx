"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { MAX_WIG_PICKS, useGiveawayCart } from "./GiveawayCartProvider";

export function GiveawayCartBar() {
  const { items, setDrawerOpen } = useGiveawayCart();

  if (items.length === 0) return null;

  const enterHref = `/enter?wigs=${items.map((i) => i.id).join(",")}`;

  return (
    <div className="fixed inset-x-0 bottom-4 z-30 mx-auto max-w-2xl px-4">
      <div className="flex items-center justify-between gap-3 rounded-full border border-[#C8A24A] bg-[#16654B] px-4 py-3 text-[#FAF6F0] shadow-2xl sm:px-6">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D4AF37] text-[#111111]">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-white sm:text-sm">
              {items.length}/{MAX_WIG_PICKS} Luxury Picks + $50 Unbox Wig
            </p>
            <p className="text-[11px] text-[#D4AF37] underline">
              View 3-Wig Seeding Box
            </p>
          </div>
        </button>

        <Link
          href={enterHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#C8A24A] px-5 py-2.5 text-xs font-bold text-[#111111] transition hover:bg-[#D4AF37] sm:text-sm"
        >
          Enter Reference Code
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
