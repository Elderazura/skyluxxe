import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Navigation } from "@/components/ui/Navigation";
import { Footer } from "@/components/ui/Footer";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { Cursor } from "@/components/ui/Cursor";
import { Preloader, PRELOADER_BOOT_SCRIPT } from "@/components/ui/Preloader";
import { Analytics } from "@/components/ui/Analytics";
import { CookieConsent } from "@/components/ui/CookieConsent";
import { MobileActionBar } from "@/components/ui/MobileActionBar";
import { SITE_URL, siteSummary } from "@/content/site-discovery";
import { getSiteJsonLdScript } from "@/lib/json-ld";
import "./globals.css";

const italiana = localFont({
  src: "../public/fonts/Italiana-Regular.woff2",
  weight: "400",
  variable: "--font-display",
  display: "swap",
  preload: true,
});

const cormorantGaramond = localFont({
  src: [
    {
      path: "../public/fonts/CormorantGaramond-Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../public/fonts/CormorantGaramond-LightItalic.woff2",
      weight: "300",
      style: "italic",
    },
    {
      path: "../public/fonts/CormorantGaramond-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/CormorantGaramond-Italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "../public/fonts/CormorantGaramond-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../public/fonts/CormorantGaramond-SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-serif",
  display: "swap",
  preload: false,
});

const inter = localFont({
  src: [
    {
      path: "../public/fonts/Inter-Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../public/fonts/Inter-Regular.woff2",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-body",
  display: "swap",
  preload: false,
});

const NO_JS_CSS = `
.sk-preloader{display:none!important}
main [style*="opacity:0;"],main [style$="opacity:0"]{opacity:1!important}
main [style*="clip-path"]{clip-path:none!important}
main [style*="translate"],main [style*="scale"]{transform:none!important}
`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Skyluxxe Concierge Travel",
    template: "%s — Skyluxxe Concierge Travel",
  },
  description: siteSummary,
  applicationName: "Skyluxxe Concierge Travel",
  category: "Travel",
  /*
   * No `alternates.canonical` here. Metadata merges shallowly, so a canonical
   * set in the root layout is inherited by every page that does not override
   * it — which told search engines the whole site was a duplicate of "/".
   * Each page sets its own through lib/page-metadata.ts.
   */
  openGraph: {
    type: "website",
    locale: "en_AE",
    url: SITE_URL,
    siteName: "Skyluxxe Concierge Travel",
    title: "Skyluxxe Concierge Travel",
    description: siteSummary,
  },
  twitter: {
    card: "summary_large_image",
    title: "Skyluxxe Concierge Travel",
    description: siteSummary,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  /*
   * No `icons` block: app/favicon.ico, app/icon.png and app/apple-icon.png are
   * picked up by Next's file conventions, and those files carry the monogram
   * trimmed to a square on brand navy. Declaring icons here as well emitted a
   * second, competing set of links pointing at the untrimmed logo, which sat in
   * a tall transparent canvas and rendered as a speck at 16px.
   */
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the fixed mobile bar pad itself clear of the home indicator.
  viewportFit: "cover",
  themeColor: "#0D1B2A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${italiana.variable} ${cormorantGaramond.variable} ${inter.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="font-body bg-midnight-aviation-navy text-off-white" suppressHydrationWarning>
        {/* Before first paint: lets CSS skip the intro for returning visitors. */}
        <script dangerouslySetInnerHTML={{ __html: PRELOADER_BOOT_SCRIPT }} />
        {/*
          Scroll reveals start hidden (opacity 0, clipped, or shifted) and are
          shown by JS. Without JS they would stay hidden for good, and the
          intro overlay could never be dismissed — so undo both here.
        */}
        <noscript>
          <style>{NO_JS_CSS}</style>
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: getSiteJsonLdScript() }}
        />
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <Preloader />
        <SmoothScroll>
          <Cursor />
          <Navigation />
          <main id="main-content">{children}</main>
          <Footer />
          <MobileActionBar />
          <CookieConsent />
          <Analytics />
        </SmoothScroll>
      </body>
    </html>
  );
}
