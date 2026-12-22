import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { CopyInkScripts } from "copy-ink/server";

import "~/copy-ink.setup";
import "./globals.css";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RecordPlayer, { type Track } from "@/components/RecordPlayer";
import Stage from "@/components/stage/Stage";
import { goudy, pinyon } from "@/lib/fonts";
import { getGlobal, objectList, type NavLink } from "@/lib/content";
import { site } from "@/lib/site";
import { tokens } from "@/design/tokens.generated";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Software Engineer`,
    template: `%s | ${site.name}`,
  },
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  alternates: { canonical: "/" },
  verification: { google: site.googleSiteVerification },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  // The one place a raw colour reaches the browser outside CSS. Sourced from
  // the generated mirror so it still tracks theme.css.
  themeColor: tokens.surface,
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const global = await getGlobal();
  const navLinks = objectList<NavLink>(global, "nav");

  return (
    <html lang="en" suppressHydrationWarning className={`${goudy.variable} ${pinyon.variable}`}>
      <body>
        {/* Content only hides itself when there is JS to bring it back. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />

        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:bg-ink focus:px-4 focus:py-2 focus:text-ink-inverse"
        >
          Skip to content
        </a>

        <Stage />

        <Header links={navLinks} siteName={global.get("siteName")} />

        <main id="main">{children}</main>

        <Footer />

        <RecordPlayer tracks={objectList<Track>(global, "music")} />

        {/* Renders nothing at all for a visitor. The editor bundle only loads
            once a copy-ink session exists. */}
        <CopyInkScripts />

        <Script
          src="https://cloud.umami.is/script.js"
          data-website-id={site.umamiId}
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
