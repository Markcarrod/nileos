import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#C8A24A]/35 bg-white p-8 shadow-sm sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
            Data Protection
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#111111]">
            Privacy Policy
          </h1>
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#111111]/80">
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                1. Information We Collect
              </h2>
              <p className="mt-1">
                When you submit the Creator Collaboration &amp; Wig Seeding Form,
                we collect your legal and creator name, contact details,
                delivery/pickup address and landmark, dispatch phone number,
                reward preference, and optional payout details (if Option B is
                selected).
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                2. How We Use Your Data
              </h2>
              <p className="mt-1">
                Your information is used strictly to review your creator
                collaboration form, coordinate zero-cost dispatch rider delivery
                and pickup, process Option B payouts upon return confirmation,
                and send status updates. We never sell or rent your personal
                data.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                3. Status Tracking Privacy &amp; Security
              </h2>
              <p className="mt-1">
                Checking your collaboration status requires both your unique
                hard-to-guess Tracking ID and your matching email address so no
                other person can view your submission details.
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
