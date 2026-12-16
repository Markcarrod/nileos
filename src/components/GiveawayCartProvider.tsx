"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ArrowRight, Gift, Lock, ShoppingBag, Trash2, X } from "lucide-react";
import type { Wig } from "@/lib/types";

export const MAX_WIG_PICKS = 2;
const STORAGE_KEY = "nq_giveaway_bag_v2";

export const MYSTERY_UNBOX_ITEM = {
  name: "Mystery $50 Wig — Need Unboxing to See",
  price_worth: "$50",
  image_url: "/images/wigs/mystery-unbox.svg",
  subtitle: "Auto-included 3rd wig · Sealed surprise style for your unboxing!",
};

export interface CartWigItem {
  id: number;
  name: string;
  image_url: string;
  length: string;
  texture: string;
  color: string;
  price_worth?: string | null;
}

interface GiveawayCartContextValue {
  items: CartWigItem[];
  isFull: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  hasWig: (id: number) => boolean;
  addWig: (wig: Wig | CartWigItem) => void;
  removeWig: (id: number) => void;
  toggleWig: (wig: Wig | CartWigItem) => void;
  clearCart: () => void;
}

const GiveawayCartContext = createContext<GiveawayCartContextValue | null>(null);

export function GiveawayCartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartWigItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartWigItem[];
        if (Array.isArray(parsed)) {
          const valid = parsed
            .filter((item) => item && typeof item.id === "number")
            .slice(0, MAX_WIG_PICKS);
          setTimeout(() => setItems(valid), 0);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persist = useCallback((next: CartWigItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const hasWig = useCallback(
    (id: number) => items.some((item) => item.id === id),
    [items]
  );

  const addWig = useCallback(
    (wig: Wig | CartWigItem) => {
      if (items.some((i) => i.id === wig.id)) return;
      if (items.length >= MAX_WIG_PICKS) return;
      const next = [
        ...items,
        {
          id: wig.id,
          name: wig.name,
          image_url: wig.image_url,
          length: wig.length,
          texture: wig.texture,
          color: wig.color,
          price_worth: wig.price_worth || null,
        },
      ];
      persist(next);
      if (next.length === MAX_WIG_PICKS) {
        setCompleteModalOpen(true);
      }
    },
    [items, persist]
  );

  const removeWig = useCallback(
    (id: number) => {
      persist(items.filter((i) => i.id !== id));
    },
    [items, persist]
  );

  const toggleWig = useCallback(
    (wig: Wig | CartWigItem) => {
      if (items.some((i) => i.id === wig.id)) {
        removeWig(wig.id);
      } else {
        addWig(wig);
      }
    },
    [items, addWig, removeWig]
  );

  const clearCart = useCallback(() => {
    persist([]);
  }, [persist]);

  const enterHref =
    items.length > 0
      ? `/enter?wigs=${items.map((i) => i.id).join(",")}`
      : "/collection";

  return (
    <GiveawayCartContext.Provider
      value={{
        items,
        isFull: items.length >= MAX_WIG_PICKS,
        drawerOpen,
        setDrawerOpen,
        hasWig,
        addWig,
        removeWig,
        toggleWig,
        clearCart,
      }}
    >
      {children}

      {/* Smart 2/2 Luxury Picks + 1 Default $50 Unbox Popup */}
      {completeModalOpen && items.length === MAX_WIG_PICKS && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#C8A24A] bg-[#FAF6F0] shadow-2xl animate-fade-up">
            <div className="bg-[#16654B] px-6 py-5 text-[#FAF6F0]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                  2 Luxury Picks + 1 $50 Bonus = 3 Wigs
                </span>
                <button
                  type="button"
                  onClick={() => setCompleteModalOpen(false)}
                  aria-label="Close popup"
                  className="rounded-full p-1.5 text-[#FAF6F0]/80 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <h2 className="mt-3 font-serif text-2xl font-semibold sm:text-3xl">
                Your 3-Wig Seeding Box Is Complete!
              </h2>
              <p className="mt-1 text-xs text-[#FAF6F0]/85">
                You picked your 2 luxury wigs — plus your default $50 Mystery
                Unboxing Wig is included automatically.
              </p>
            </div>

            <div className="p-6">
              <ul className="space-y-2.5">
                {items.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#C8A24A]/35 bg-white p-2.5"
                  >
                    <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F0E6D6]">
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        sizes="48px"
                        unoptimized={item.image_url.startsWith("data:")}
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#16654B]">
                        Luxury Pick #{idx + 1}
                        {item.price_worth ? ` · Worth ${item.price_worth}` : ""}
                      </p>
                      <p className="truncate font-serif text-base font-semibold text-[#111111]">
                        {item.name}
                      </p>
                      <p className="truncate text-[11px] text-[#111111]/65">
                        {item.length} · {item.color}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeWig(item.id);
                        setCompleteModalOpen(false);
                      }}
                      className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                    >
                      Swap
                    </button>
                  </li>
                ))}

                {/* Auto-Included 3rd Wig: Default $50 Mystery Unboxing Wig */}
                <li className="flex items-center gap-3 rounded-2xl border border-[#16654B]/40 bg-[#16654B]/10 p-2.5">
                  <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-[#16654B]">
                    <Image
                      src={MYSTERY_UNBOX_ITEM.image_url}
                      alt={MYSTERY_UNBOX_ITEM.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#16654B]">
                      <Gift className="h-3 w-3" />
                      Default Wig #3 · Worth $50 (Included)
                    </p>
                    <p className="truncate font-serif text-base font-semibold text-[#111111]">
                      {MYSTERY_UNBOX_ITEM.name}
                    </p>
                    <p className="truncate text-[11px] text-[#111111]/70">
                      {MYSTERY_UNBOX_ITEM.subtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#16654B] px-2.5 py-1 text-[10px] font-bold text-[#FAF6F0]">
                    <Lock className="h-3 w-3 text-[#D4AF37]" />
                    Default
                  </span>
                </li>
              </ul>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href={enterHref}
                  onClick={() => setCompleteModalOpen(false)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#1E7D5E]"
                >
                  Continue With Reference Code
                  <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
                </Link>
                <button
                  type="button"
                  onClick={() => setCompleteModalOpen(false)}
                  className="rounded-full border border-[#111111]/20 bg-white px-5 py-3.5 text-xs font-semibold text-[#111111] hover:bg-[#F0E6D6]"
                >
                  Change Luxury Picks
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Seeding Box Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-md flex-col bg-[#FAF6F0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#C8A24A]/30 bg-[#16654B] px-5 py-4 text-[#FAF6F0]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#D4AF37]" />
                <div>
                  <h2 className="font-serif text-xl font-semibold">
                    Your 3-Wig Seeding Box
                  </h2>
                  <p className="text-[11px] text-[#D4AF37]">
                    {items.length} of {MAX_WIG_PICKS} Luxury Picks + 1 Default $50 Wig
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="rounded-full p-2 text-[#FAF6F0]/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Always-Included Default $50 Mystery Unboxing Wig */}
              <div className="rounded-2xl border border-[#16654B]/40 bg-[#16654B]/10 p-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="relative h-18 w-14 shrink-0 overflow-hidden rounded-xl bg-[#16654B]">
                    <Image
                      src={MYSTERY_UNBOX_ITEM.image_url}
                      alt={MYSTERY_UNBOX_ITEM.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#16654B]">
                      <Gift className="h-3 w-3" />
                      Auto-Included · Worth $50
                    </span>
                    <p className="font-serif text-base font-semibold text-[#111111]">
                      {MYSTERY_UNBOX_ITEM.name}
                    </p>
                    <p className="text-[11px] text-[#111111]/70">
                      {MYSTERY_UNBOX_ITEM.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#C8A24A]/50 bg-white p-6 text-center">
                  <ShoppingBag className="mx-auto h-7 w-7 text-[#16654B]/50" />
                  <p className="mt-2 font-serif text-lg font-semibold text-[#111111]">
                    Pick Your 2 Luxury Wigs
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#111111]/65">
                    Select up to 2 luxury crowns from our 3 signature styles to
                    complete your 3-wig seeding box.
                  </p>
                  <Link
                    href="/collection"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-4 inline-block rounded-full bg-[#16654B] px-5 py-2.5 text-xs font-semibold text-[#FAF6F0]"
                  >
                    Browse Signature Wigs
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {items.map((item, idx) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-2xl border border-[#C8A24A]/30 bg-white p-3 shadow-sm"
                    >
                      <div className="relative h-18 w-14 shrink-0 overflow-hidden rounded-xl bg-[#F0E6D6]">
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          fill
                          sizes="56px"
                          unoptimized={item.image_url.startsWith("data:")}
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#16654B]">
                          Luxury Pick #{idx + 1}
                          {item.price_worth ? ` · Worth ${item.price_worth}` : ""}
                        </span>
                        <p className="truncate font-serif text-lg font-semibold text-[#111111]">
                          {item.name}
                        </p>
                        <p className="truncate text-xs text-[#111111]/65">
                          {item.length} · {item.texture} · {item.color}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeWig(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-full p-2 text-[#111111]/50 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-[#C8A24A]/30 bg-white p-5">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium text-[#111111]/70">
                  Shipping &amp; Pickup:{" "}
                  <strong className="text-[#16654B]">$0.00 (Zero Cost)</strong>
                </span>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="font-semibold text-red-700 hover:underline"
                  >
                    Reset Picks
                  </button>
                )}
              </div>
              <Link
                href={items.length > 0 ? enterHref : "/enter"}
                onClick={() => setDrawerOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#1E7D5E]"
              >
                Continue to Seeding Form ({items.length}/{MAX_WIG_PICKS} + $50 Bonus)
                <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </GiveawayCartContext.Provider>
  );
}

export function useGiveawayCart() {
  const ctx = useContext(GiveawayCartContext);
  if (!ctx) {
    throw new Error("useGiveawayCart must be used inside GiveawayCartProvider");
  }
  return ctx;
}
