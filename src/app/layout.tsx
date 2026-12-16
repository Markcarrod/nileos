import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { GiveawayCartProvider } from "@/components/GiveawayCartProvider";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Nile & Quill Beauty | Luxury Virgin Hair & Creator Collaborations",
  description:
    "Nile & Quill Beauty — 100% unprocessed virgin hair, invisible HD lace crowns, and our official Paid Brand Collaboration & Creator Wig Seeding portal.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF6F0] text-[#111111]">
        <GiveawayCartProvider>{children}</GiveawayCartProvider>
      </body>
    </html>
  );
}
