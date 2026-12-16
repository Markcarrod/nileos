"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";

export interface CaptchaState {
  turnstileToken: string | null;
  challengeToken: string | null;
  challengeAnswer: string;
}

interface CaptchaWidgetProps {
  onChange: (state: CaptchaState) => void;
  refreshSignal?: number;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId: string) => void;
    };
  }
}

export function CaptchaWidget({ onChange, refreshSignal = 0 }: CaptchaWidgetProps) {
  const [mode, setMode] = useState<"loading" | "turnstile" | "challenge">("loading");
  const [siteKey, setSiteKey] = useState<string>("");
  const [question, setQuestion] = useState<string>("");
  const [challengeToken, setChallengeToken] = useState<string>("");
  const [answer, setAnswer] = useState<string>("");
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  const loadChallenge = useCallback(async () => {
    try {
      const res = await fetch("/api/captcha", { cache: "no-store" });
      const data = (await res.json()) as {
        mode: "turnstile" | "challenge";
        siteKey?: string;
        question?: string;
        token?: string;
      };
      setAnswer("");
      if (data.mode === "turnstile" && data.siteKey) {
        setSiteKey(data.siteKey);
        setMode("turnstile");
        onChange({ turnstileToken: null, challengeToken: null, challengeAnswer: "" });
      } else {
        setQuestion(data.question || "What is 3 + 4?");
        setChallengeToken(data.token || "");
        setMode("challenge");
        onChange({
          turnstileToken: null,
          challengeToken: data.token || null,
          challengeAnswer: "",
        });
      }
    } catch {
      setMode("challenge");
    }
  }, [onChange]);

  useEffect(() => {
    let active = true;
    fetch("/api/captcha", { cache: "no-store" })
      .then((res) => res.json())
      .then(
        (data: {
          mode: "turnstile" | "challenge";
          siteKey?: string;
          question?: string;
          token?: string;
        }) => {
          if (!active) return;
          setAnswer("");
          if (data.mode === "turnstile" && data.siteKey) {
            setSiteKey(data.siteKey);
            setMode("turnstile");
            onChange({
              turnstileToken: null,
              challengeToken: null,
              challengeAnswer: "",
            });
          } else {
            setQuestion(data.question || "What is 3 + 4?");
            setChallengeToken(data.token || "");
            setMode("challenge");
            onChange({
              turnstileToken: null,
              challengeToken: data.token || null,
              challengeAnswer: "",
            });
          }
        }
      )
      .catch(() => {
        if (active) setMode("challenge");
      });
    return () => {
      active = false;
    };
  }, [onChange, refreshSignal]);

  useEffect(() => {
    if (mode !== "turnstile" || !siteKey || !turnstileRef.current) return;

    const renderWidget = () => {
      if (!window.turnstile || !turnstileRef.current) return;
      if (widgetIdRef.current) {
        window.turnstile.reset(widgetIdRef.current);
        return;
      }
      widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: siteKey,
        theme: "light",
        callback: (token) => {
          onChange({
            turnstileToken: token,
            challengeToken: null,
            challengeAnswer: "",
          });
        },
        "expired-callback": () => {
          onChange({ turnstileToken: null, challengeToken: null, challengeAnswer: "" });
        },
        "error-callback": () => {
          onChange({ turnstileToken: null, challengeToken: null, challengeAnswer: "" });
        },
      });
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  }, [mode, siteKey, onChange]);

  return (
    <div className="rounded-xl border border-[#C8A24A]/35 bg-[#FAF6F0] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#16654B]">
          <ShieldCheck className="h-4 w-4 text-[#C8A24A]" />
          Security Verification
        </span>
        {mode === "challenge" && (
          <button
            type="button"
            onClick={() => void loadChallenge()}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#16654B] hover:underline"
          >
            <RefreshCw className="h-3 w-3" />
            New Question
          </button>
        )}
      </div>

      {mode === "loading" && (
        <p className="mt-2 text-xs text-[#111111]/60">Loading verification…</p>
      )}

      {mode === "turnstile" && <div ref={turnstileRef} className="mt-3" />}

      {mode === "challenge" && (
        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label
            htmlFor="captcha-answer"
            className="text-sm font-medium text-[#111111]"
          >
            {question}
          </label>
          <input
            id="captcha-answer"
            type="text"
            inputMode="numeric"
            required
            value={answer}
            onChange={(e) => {
              const val = e.target.value;
              setAnswer(val);
              onChange({
                turnstileToken: null,
                challengeToken,
                challengeAnswer: val,
              });
            }}
            placeholder="Your answer"
            className="w-full rounded-lg border border-[#111111]/20 bg-white px-3 py-2 text-sm text-[#111111] outline-none focus:border-[#16654B] sm:w-36"
          />
        </div>
      )}
    </div>
  );
}
