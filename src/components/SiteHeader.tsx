"use client";

import Link from "next/link";
import { useState } from "react";
import { KeyRound, Menu, ShoppingBag, Sparkles, X } from "lucide-react";
import { MAX_WIG_PICKS, useGiveawayCart } from "./GiveawayCartProvider";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/collection", label: "Collection" },
  { href: "/#enter-campaign", label: "Enter Campaign" },
  { href: "/track", label: "Track Package" },
  { href: "/about", label: "Our House" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { items, setDrawerOpen } = useGiveawayCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[#C8A24A]/25 bg-[#FAF6F0]/95 backdrop-blur-md">
      <div className="bg-[#16654B] px-4 py-2 text-center text-xs font-medium tracking-wider text-[#FAF6F0]">
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>NILE &amp; QUILL BEAUTY · LUXURY VIRGIN HAIR &amp; HD LACE</span>
          <span className="hidden sm:inline text-[#D4AF37]">·</span>
          <Link
            href="/enter"
            className="font-semibold text-[#D4AF37] underline underline-offset-2 hover:text-white"
          >
            Have a Creator Reference Code? Enter Here
          </Link>
        </span>
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C8A24A] bg-[#16654B] font-serif text-lg font-bold text-[#D4AF37]">
            N&amp;Q
          </span>
          <div>
            <span className="block font-serif text-xl font-semibold tracking-wide text-[#111111]">
              Nile &amp; Quill
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.26em] text-[#16654B]">
              Beauty
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#111111]/80 transition-colors hover:text-[#16654B]"
            >
              {link.label}
            </Link>
          ))}
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A24A]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#16654B] transition hover:bg-[#F0E6D6]"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#C8A24A]" />
              Picks ({items.length}/{MAX_WIG_PICKS})
            </button>
          )}
          <Link
            href="/enter"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16654B] px-5 py-2.5 text-sm font-semibold text-[#FAF6F0] shadow-sm transition-all hover:bg-[#1E7D5E]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#D4AF37]" />
            Enter Reference Code
          </Link>
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open saved styles"
              className="inline-flex items-center gap-1 rounded-full border border-[#C8A24A]/50 bg-white px-3 py-2 text-xs font-semibold text-[#16654B]"
            >
              <ShoppingBag className="h-4 w-4 text-[#C8A24A]" />
              {items.length}/{MAX_WIG_PICKS}
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C8A24A]/40 text-[#111111]"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[#C8A24A]/20 bg-[#FAF6F0] px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-2.5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-base font-medium text-[#111111] hover:bg-[#F0E6D6]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/enter"
              onClick={() => setOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#16654B] px-5 py-3 text-center text-sm font-semibold text-[#FAF6F0]"
            >
              <KeyRound className="h-4 w-4 text-[#D4AF37]" />
              Enter Reference Code
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
