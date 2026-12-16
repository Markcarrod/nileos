"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  openAt: string;
  closeAt: string;
  isPaused: boolean;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeParts(ms: number): TimeParts {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export function CountdownTimer({ openAt, closeAt, isPaused }: CountdownTimerProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const initial = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, []);

  if (isPaused) {
    return (
      <div className="rounded-2xl border border-[#C8A24A]/40 bg-[#111111] px-6 py-4 text-center text-sm font-medium text-[#D4AF37]">
        Campaign submissions are temporarily paused by the Nile &amp; Quill team.
      </div>
    );
  }

  const openMs = new Date(openAt).getTime();
  const closeMs = new Date(closeAt).getTime();

  if (now === null) {
    return (
      <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
        {["Days", "Hours", "Mins", "Secs"].map((label) => (
          <div
            key={label}
            className="rounded-xl border border-[#D4AF37]/45 bg-white/15 px-3 py-3 text-center text-[#FAF6F0] backdrop-blur-sm"
          >
            <div className="font-serif text-2xl font-bold text-[#D4AF37] sm:text-3xl">
              --
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-widest text-[#FAF6F0]/70">
              {label}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (now < openMs) {
    const parts = getTimeParts(openMs - now);
    return (
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
          Campaign Opens In
        </p>
        <TimerGrid parts={parts} />
      </div>
    );
  }

  if (now >= closeMs) {
    return (
      <div className="rounded-2xl border border-[#C8A24A]/40 bg-[#111111] px-6 py-4 text-center text-sm font-medium text-[#FAF6F0]">
        This creator collaboration window has closed. Track your existing submission anytime.
      </div>
    );
  }

  const parts = getTimeParts(closeMs - now);
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
        Campaign Window Closes In
      </p>
      <TimerGrid parts={parts} />
    </div>
  );
}

function TimerGrid({ parts }: { parts: TimeParts }) {
  const items = [
    { label: "Days", value: parts.days },
    { label: "Hours", value: parts.hours },
    { label: "Mins", value: parts.minutes },
    { label: "Secs", value: parts.seconds },
  ];

  return (
    <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-[#D4AF37]/45 bg-white/15 px-3 py-3 text-center text-[#FAF6F0] shadow-sm backdrop-blur-sm"
        >
          <div className="font-serif text-2xl font-bold tabular-nums text-[#D4AF37] sm:text-3xl">
            {String(item.value).padStart(2, "0")}
          </div>
          <div className="mt-0.5 text-[10px] uppercase tracking-widest text-[#FAF6F0]/70">
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
}
