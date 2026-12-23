"use client";

import Script from "next/script";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { LocaleLink } from "@/components/locale-link";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { textLink } from "@/components/ui/link-styles";
import { useSiteTexts } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { GA_MEASUREMENT_ID } from "@/lib/analytics";

type Consent = "granted" | "denied";

const STORAGE_KEY = "pixelsynth:analytics-consent";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/* A tiny store: the saved choice (localStorage, with an in-memory fallback
   when storage is blocked) and whether the settings were reopened. */
const listeners = new Set<() => void>();
let memoryConsent: Consent | null = null;
let settingsOpen = false;
let returnFocus: HTMLElement | null = null;

function readConsent(): Consent | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "granted" || value === "denied") return value;
  } catch {
    // Storage blocked: fall back to this page view's choice.
  }
  return memoryConsent;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // The choice was changed in another tab: it is this one's too.
  const follow = ({ key }: StorageEvent) => {
    if (key !== STORAGE_KEY && key !== null) return;
    apply(readConsent());
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", follow);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", follow);
  };
}

const getSnapshot = () =>
  `${readConsent() ?? "unset"}:${settingsOpen ? "open" : "closed"}`;
// Nothing renders on the server: the choice only exists in the browser.
const getServerSnapshot = () => "pending";

/** Reopens the banner, e.g. from the footer; focus returns to `trigger`. */
export function openConsentSettings(trigger?: HTMLElement) {
  returnFocus = trigger ?? null;
  settingsOpen = true;
  emit();
}

/** Deletes the `_ga` cookies on this host and its parent domain. */
function clearAnalyticsCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host.split(".").slice(-2).join(".")}`];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (!name.startsWith("_ga")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

/** Turns GA on or off in this tab, where it may already be running. */
function apply(consent: Consent | null) {
  const granted = consent === "granted";
  const flags = window as unknown as Record<string, unknown>;
  flags[`ga-disable-${GA_MEASUREMENT_ID}`] = !granted;
  window.gtag?.("consent", "update", {
    analytics_storage: granted ? "granted" : "denied",
  });
  if (!granted) clearAnalyticsCookies();
}

function choose(consent: Consent) {
  memoryConsent = consent;
  try {
    localStorage.setItem(STORAGE_KEY, consent);
  } catch {
    // Kept in memory for this page view.
  }
  apply(consent);
  settingsOpen = false;
  // The button pressed goes with the banner: its focus goes to the page.
  const next = returnFocus ?? document.getElementById("main-content");
  next?.focus({ preventScroll: true });
  returnFocus = null;
  emit();
}

/**
 * Loads Google Analytics only after the visitor accepts, and asks once with a
 * non-blocking banner (decline is as easy as accept). Ad storage stays denied.
 */
export function AnalyticsConsent() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  if (snapshot === "pending") return null;
  const [consent, open] = snapshot.split(":");

  return (
    <>
      {consent === "granted" && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'granted'
});
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
          </Script>
        </>
      )}
      {(consent === "unset" || open === "open") && (
        <ConsentBanner reopened={open === "open"} />
      )}
    </>
  );
}

function ConsentBanner({ reopened }: { reopened: boolean }) {
  const { consent: t, locale } = useSiteTexts();
  const firstButton = useRef<HTMLButtonElement>(null);

  // Opened on request (not on page load): take focus to the choice.
  useEffect(() => {
    if (reopened) firstButton.current?.focus();
  }, [reopened]);

  return (
    <section
      aria-labelledby="consent-title"
      className="bg-raised text-fg shadow-panel fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 rounded-xl p-4 sm:left-auto sm:max-w-sm"
    >
      <h2 id="consent-title" className="text-label flex items-center gap-2.5">
        <LogoMark className="size-4" />
        {t.title}
      </h2>
      <p className="text-fg-muted text-sm leading-relaxed">{t.text}</p>
      {/* Two equal choices: neither is the filled one. The privacy link sits
          left of them, and under them on phones. */}
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <LocaleLink
          locale={locale}
          href="/privacy"
          className={cn(
            textLink,
            "text-sm max-sm:order-last max-sm:self-center",
          )}
        >
          {t.privacy}
        </LocaleLink>
        <div className="flex gap-2">
          <Button
            ref={firstButton}
            size="sm"
            variant="outline"
            className="max-sm:flex-1"
            onClick={() => choose("denied")}
          >
            {t.decline}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="max-sm:flex-1"
            onClick={() => choose("granted")}
          >
            {t.accept}
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Footer control that reopens the banner. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const { settings } = useSiteTexts().consent;
  return (
    <button
      type="button"
      className={className}
      onClick={(event) => openConsentSettings(event.currentTarget)}
    >
      {settings}
    </button>
  );
}
