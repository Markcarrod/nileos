import { Clock, Mail } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ContactFormClient } from "@/components/ContactFormClient";

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#C8A24A]/35 bg-white p-8 shadow-sm sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#16654B]">
            Brand &amp; Creator Concierge
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#111111]">
            Contact Nile &amp; Quill Beauty
          </h1>
          <p className="mt-2 text-sm text-[#111111]/70">
            Questions about our hair collection, reference codes, or your
            Creator Collaboration &amp; Wig Seeding package? Send our team a
            message below.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl bg-[#FAF6F0] p-4">
              <Mail className="h-5 w-5 text-[#16654B]" />
              <div>
                <p className="text-xs font-semibold uppercase text-[#111111]/55">
                  Partnerships &amp; Concierge Email
                </p>
                <p className="text-sm font-semibold text-[#111111]">
                  concierge@nileandquill.com
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-[#FAF6F0] p-4">
              <Clock className="h-5 w-5 text-[#16654B]" />
              <div>
                <p className="text-xs font-semibold uppercase text-[#111111]/55">
                  Concierge Hours
                </p>
                <p className="text-sm font-semibold text-[#111111]">
                  Mon–Sat · 9am–6pm
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <ContactFormClient />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
