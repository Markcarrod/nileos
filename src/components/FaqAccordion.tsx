"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "What makes Nile & Quill Beauty hair different?",
    a: "Every Nile & Quill crown is crafted from 100% unprocessed, cuticle-aligned virgin hair paired with ultra-thin 13x4 and 13x6 HD transparent lace, pre-plucked hairlines, and breathable glueless caps.",
  },
  {
    q: "How do I enter the Creator Collaboration & Wig Seeding campaign?",
    a: "Invited creators receive a unique Reference Code from our partnerships team. Enter your Reference Code in the Creator Reference Portal on our home page (or at /enter) to unlock the Creator Collaboration & Wig Seeding Form.",
  },
  {
    q: "How does the 3-Wig Seeding Collaboration work?",
    a: "Approved creators receive 3 wigs delivered to their doorstep at zero cost (2 luxury units valued at $300–$400 each + 1 unit valued at $50) to film 1 video showcasing all 3 wigs. You choose Option A (keep the $50 wig and return the 2 luxury units) or Option B (return all 3 wigs and receive $60 payment).",
  },
  {
    q: "Do creators pay anything for delivery or return pickup?",
    a: "Never. There are zero shipping costs. Our dispatch rider delivers the 3-wig seeding package directly to your location and picks up the returnable wigs at zero cost to you.",
  },
  {
    q: "How do I track my collaboration approval and dispatch rider status?",
    a: "After submitting your form, you receive a unique Tracking ID (e.g. NQ-COLLAB-7K3F9Q) and a downloadable PDF receipt. Check back within 24 hours on the Track Package page with your Tracking ID and email address to view your approval status, styling brief, and live courier link.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-2xl border border-[#C8A24A]/30 bg-white"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-[#111111]"
            >
              <span className="text-base font-semibold">{item.q}</span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[#16654B] transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-[#FAF6F0] px-5 pb-4 pt-2 text-sm leading-relaxed text-[#111111]/75">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
