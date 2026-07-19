"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

interface TurnstileRenderOptions {
  sitekey: string;
  action: string;
  theme: "dark";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
}

interface TurnstileBrowserApi {
  render(container: HTMLElement, options: TurnstileRenderOptions): string;
  remove(widgetIdentifier: string): void;
  reset(widgetIdentifier: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileBrowserApi;
  }
}

interface TurnstileChallengeProps {
  siteKey: string | null;
  resetSequence: number;
  onTokenChange: (token: string | null) => void;
}

export function TurnstileChallenge({
  siteKey,
  resetSequence,
  onTokenChange,
}: TurnstileChallengeProps) {
  const challengeContainerReference = useRef<HTMLDivElement>(null);
  const widgetIdentifierReference = useRef<string | null>(null);
  const [turnstileScriptIsReady, setTurnstileScriptIsReady] = useState(false);

  useEffect(() => {
    const challengeContainer = challengeContainerReference.current;
    const turnstileApi = window.turnstile;
    if (
      siteKey === null ||
      !turnstileScriptIsReady ||
      challengeContainer === null ||
      turnstileApi === undefined ||
      widgetIdentifierReference.current !== null
    ) {
      return;
    }

    widgetIdentifierReference.current = turnstileApi.render(challengeContainer, {
      sitekey: siteKey,
      action: "taskfence-demo-run",
      theme: "dark",
      callback: (token) => onTokenChange(token),
      "expired-callback": () => onTokenChange(null),
      "error-callback": () => onTokenChange(null),
    });

    return () => {
      const widgetIdentifier = widgetIdentifierReference.current;
      if (widgetIdentifier !== null) {
        window.turnstile?.remove(widgetIdentifier);
        widgetIdentifierReference.current = null;
      }
    };
  }, [onTokenChange, siteKey, turnstileScriptIsReady]);

  useEffect(() => {
    if (resetSequence === 0) return;
    const widgetIdentifier = widgetIdentifierReference.current;
    if (widgetIdentifier !== null) {
      window.turnstile?.reset(widgetIdentifier);
    }
    onTokenChange(null);
  }, [onTokenChange, resetSequence]);

  if (siteKey === null) {
    return (
      <div className="turnstile-development-note" role="note">
        BOT CHECK: LOCAL DEMOLAND BYPASS, HOSTED DEMO WILL REQUIRE CLOUDFLARE
      </div>
    );
  }

  return (
    <div className="turnstile-boundary" aria-label="Browser verification">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setTurnstileScriptIsReady(true)}
      />
      <div ref={challengeContainerReference} />
      <p>One single-use browser check protects the shared hackathon Ai budget.</p>
    </div>
  );
}
