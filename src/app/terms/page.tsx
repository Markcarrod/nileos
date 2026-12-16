import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#C8A24A]/35 bg-white p-8 shadow-sm sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
            Official Campaign Terms
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#111111]">
            Creator Collaboration &amp; Wig Seeding Terms
          </h1>
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#111111]/80">
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                1. Zero Shipping or Entry Costs
              </h2>
              <p className="mt-1">
                Participation in the Nile &amp; Quill Beauty Creator
                Collaboration &amp; Wig Seeding campaign is 100% free with a
                valid Reference Code. Our dispatch rider delivers the seeding
                package and collects returnable wigs at zero cost to the
                creator.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                2. Seeding Package &amp; Video Deliverable
              </h2>
              <p className="mt-1">
                Approved creators receive 3 wigs (2 luxury units valued at
                $300–$400 each + 1 unit valued at $50) and agree to film and
                submit 1 video showcasing all 3 wigs according to the campaign
                brief.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                3. Creator Compensation Options
              </h2>
              <p className="mt-1">
                Creators select either <strong>Option A</strong> (keep the $50
                wig for free and return the 2 luxury units via free dispatch
                pickup) or <strong>Option B</strong> (return all 3 wigs in good
                condition via free dispatch pickup and receive $60 payment upon
                confirmed pickup).
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                4. Product Care &amp; 48-Hour Return Pickup
              </h2>
              <p className="mt-1">
                Returnable luxury units must be handled with care during
                filming—no cutting, dyeing, bleaching, or heavy glue damage—and
                packed in their original packaging within 48 hours of completing
                the video for free dispatch rider collection.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
