import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#C8A24A]/30 bg-[#16654B] text-[#FAF6F0]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37] bg-[#111111] font-serif text-lg font-bold text-[#D4AF37]">
                N&amp;Q
              </span>
              <span className="font-serif text-2xl font-semibold tracking-wide">
                Nile &amp; Quill Beauty
              </span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#FAF6F0]/80">
              Luxury 100% unprocessed virgin hair and ultra-thin HD lace crowns,
              crafted for effortless confidence and partnered with creators
              through our official wig seeding program.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#111111]/40 px-4 py-2 text-xs font-medium text-[#D4AF37]">
              <ShieldCheck className="h-4 w-4" />
              Zero shipping or return costs on all creator seeding packages.
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              Creator Campaign
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FAF6F0]/85">
              <li>
                <Link href="/enter" className="hover:text-[#D4AF37]">
                  Enter Reference Code
                </Link>
              </li>
              <li>
                <Link href="/collection" className="hover:text-[#D4AF37]">
                  Hair Collection
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-[#D4AF37]">
                  Track Approval &amp; Package
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#D4AF37]">
                  Collaboration Terms
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              The House
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FAF6F0]/85">
              <li>
                <Link href="/about" className="hover:text-[#D4AF37]">
                  About Nile &amp; Quill
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#D4AF37]">
                  Concierge Support
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#D4AF37]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#D4AF37]">
                  Partner Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#FAF6F0]/15 pt-6 text-xs text-[#FAF6F0]/65 sm:flex-row">
          <p>&copy; 2026 Nile &amp; Quill Beauty. All rights reserved.</p>
          <p>Invite-Only Brand Collaboration &amp; Creator Seeding Portal.</p>
        </div>
      </div>
    </footer>
  );
}
