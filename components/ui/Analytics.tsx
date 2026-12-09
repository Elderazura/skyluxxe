"use client";

import Script from "next/script";
import { useEffect } from "react";

// Public GA4 measurement ID (Skyluxxe Website stream). Production only, so local dev never pollutes reports.
const GA_ID =
  process.env.NODE_ENV === "production"
    ? process.env.NEXT_PUBLIC_GA_ID || "G-FQY6HV22J7"
    : process.env.NEXT_PUBLIC_GA_ID;
const STORAGE_KEY = "skyluxxe-cookie-consent";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function send(..._args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  // gtag.js expects the `arguments` object, not an array.
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

/**
 * Google Analytics 4 with Consent Mode v2. Everything is denied by default and
 * analytics storage is granted only after the visitor accepts in the cookie banner.
 */
export function Analytics() {
  useEffect(() => {
    if (!GA_ID) return;

    const onConsent = (e: Event) => {
      const analytics = (e as CustomEvent<{ analytics: boolean }>).detail?.analytics === true;
      send("consent", "update", { analytics_storage: analytics ? "granted" : "denied" });
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const lower = href.toLowerCase();
      let name: string | null = null;
      if (lower.includes("wa.me") || lower.includes("whatsapp")) name = "click_whatsapp";
      else if (lower.startsWith("tel:")) name = "click_phone";
      else if (lower.startsWith("mailto:")) name = "click_email";
      if (!name) return;
      send("event", name, { link_url: href, page_path: window.location.pathname });
    };

    window.addEventListener("skyluxxe:consent", onConsent);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("skyluxxe:consent", onConsent);
      document.removeEventListener("click", onClick);
    };
  }, []);

  if (!GA_ID) return null;

  return (
    <>
      <Script id="ga-consent-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});
try { var c = JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) || 'null'); if (c && c.analytics === true) gtag('consent','update',{analytics_storage:'granted'}); } catch (e) {}
gtag('js', new Date());
gtag('config', ${JSON.stringify(GA_ID)});`}
      </Script>
      <Script
        id="ga-gtag"
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
        strategy="afterInteractive"
        onLoad={() => {
          try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
            if (stored?.analytics === true) {
              send("consent", "update", { analytics_storage: "granted" });
            }
          } catch {
            /* ignore */
          }
        }}
      />
    </>
  );
}
