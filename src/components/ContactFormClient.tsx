"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to send message.");
      } else {
        setSent(true);
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-2xl border border-[#16654B]/30 bg-[#16654B]/5 p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-[#16654B]" />
        <h3 className="mt-3 font-serif text-2xl font-semibold text-[#111111]">
          Message Received
        </h3>
        <p className="mt-1 text-sm text-[#111111]/75">
          Thank you for reaching out to Nile &amp; Quill Beauty. Our concierge
          team will reply to your email shortly.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-4 rounded-full bg-[#16654B] px-5 py-2 text-xs font-semibold text-[#FAF6F0]"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
            Your Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
          Subject *
        </label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
          Message *
        </label>
        <textarea
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-[#111111]/20 bg-[#FAF6F0]/40 px-4 py-3 text-sm outline-none focus:border-[#16654B]"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-full bg-[#16654B] px-7 py-3.5 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#1E7D5E] disabled:opacity-60"
      >
        <Send className="h-4 w-4 text-[#D4AF37]" />
        {loading ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}
