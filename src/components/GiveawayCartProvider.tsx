"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ArrowRight, ShoppingBag, Trash2, X } from "lucide-react";
import type { Wig } from "@/lib/types";

export const MAX_WIG_PICKS = 3;
const STORAGE_KEY = "nq_giveaway_bag_v1";

export interface CartWigItem {
  id: number;
  name: string;
  image_url: string;
  length: string;
  texture: string;
  color: string;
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
      : "/giveaway";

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

      {/* Smart 3/3 Selection Complete Popup */}
      {completeModalOpen && items.length === MAX_WIG_PICKS && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#C8A24A] bg-[#FAF6F0] shadow-2xl animate-fade-up">
            <div className="bg-[#16654B] px-6 py-5 text-[#FAF6F0]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                  3 / 3 Styles Selected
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
                Ready to Enter Your Reference Code?
              </h2>
              <p className="mt-1 text-xs text-[#FAF6F0]/85">
                You have selected 3 style preferences for your creator seeding box.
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
                        Pick #{idx + 1}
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
                      Remove
                    </button>
                  </li>
                ))}
              </ul>

              <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950">
                <strong>One Entry Rule:</strong> You can only apply once. Multiple
                entries will be automatically cancelled.
              </p>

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
                  Edit Picks
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Giveaway Bag Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-md flex-col bg-[#FAF6F0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#C8A24A]/30 bg-[#16654B] px-5 py-4 text-[#FAF6F0]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#D4AF37]" />
                <div>
                  <h2 className="font-serif text-xl font-semibold">
                    Saved Style Preferences
                  </h2>
                  <p className="text-[11px] text-[#D4AF37]">
                    {items.length} of {MAX_WIG_PICKS} Lookbook Styles Tagged
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close bag"
                className="rounded-full p-2 text-[#FAF6F0]/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#C8A24A]/50 bg-white p-8 text-center">
                  <ShoppingBag className="mx-auto h-8 w-8 text-[#16654B]/50" />
                  <p className="mt-3 font-serif text-xl font-semibold text-[#111111]">
                    No Styles Tagged Yet
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#111111]/65">
                    Browse our 12 Bone Straight styles to tag up to 3 lookbook
                    preferences for your creator seeding box.
                  </p>
                  <Link
                    href="/giveaway"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-5 inline-block rounded-full bg-[#16654B] px-5 py-2.5 text-xs font-semibold text-[#FAF6F0]"
                  >
                    Browse 12 Bone Straight Wigs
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
                          Pick #{idx + 1}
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

            {items.length > 0 && (
              <div className="border-t border-[#C8A24A]/30 bg-white p-5">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111111]/70">
                    Shipping &amp; Pickup: <strong className="text-[#16654B]">$0.00 (Zero Cost)</strong>
                  </span>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="font-semibold text-red-700 hover:underline"
                  >
                    Clear Bag
                  </button>
                </div>
                <Link
                  href={enterHref}
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16654B] px-6 py-3.5 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#1E7D5E]"
                >
                  Continue to Seeding Form ({items.length}/3)
                  <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
                </Link>
              </div>
            )}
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
