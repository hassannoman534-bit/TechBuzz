import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import SmoothScrollProvider from "@/components/providers/SmoothScrollProvider";
import CustomCursor from "@/components/ui/CustomCursor";
import Navbar from "@/components/Navbar";
import { HideOnScroll } from "@/components/ui/hide-on-scroll";
import { AtmosphereController } from "@/components/atmosphere/atmosphere-controller";
import { pretendard, newsreader, caveat, lexendGiga, outfit, interTight, montserrat } from "./fonts";

/**
 * Self-hosted, through next/font/local rather than next/font/google — most of
 * these via @fontsource's variable woff2 files; Switzer below is the one
 * exception (see its own comment). See the long comment at the top of
 * ./fonts.ts for why next/font/google is avoided entirely: it depends on
 * Turbopack reaching Google's font CDN at build time, and on a host where
 * that fails the build dies with "Module not found: Can't resolve
 * '@vercel/turbopack-next/internal/font/google/font'".
 * Do not move any of these back to next/font/google.
 */
const geistSans = localFont({
  src: "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
});

const geistMono = localFont({
  src: "../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
});

const urbanist = localFont({
  src: "../node_modules/@fontsource-variable/urbanist/files/urbanist-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-urbanist",
});

/**
 * Switzer (Fontshare, ITF Free Font License — free for personal and
 * commercial use, no fees), replacing Syne as the sitewide display face.
 *
 * The CSS variable name stays --font-syne on purpose: ceo-message's
 * static-letter.tsx (3 places) and belief-letter.tsx ask for that exact
 * variable by name, and renaming it would mean touching both for no visible
 * benefit. Treat --font-syne as this slot's internal name, not a claim about
 * which typeface is in it.
 *
 * Switzer isn't on npm/@fontsource — that mirrors Google Fonts, not
 * Fontshare — so the file lives in ./fonts/switzer/ instead of
 * node_modules. Download the family from fontshare.com/fonts/switzer,
 * take the single variable woff2 file (under the zip's WEB/fonts folder),
 * and place it at app/fonts/switzer/Switzer-Variable.woff2 — renaming it to
 * that exact name if Fontshare's own filename differs.
 */
const syne = localFont({
  src: "./fonts/switzer/Switzer-Variable.woff2",
  weight: "100 900",
  variable: "--font-syne",
});

const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "TechBuzz — Award-Winning Digital Agency",
  description: "Designing brands and experiences worth remembering.",
};

/**
 * montserrat is in the html className rather than only on the team page.
 *
 * useResolvedFont appends its probe to document.body, so a font variable
 * scoped to a section is invisible to it. Montserrat was scoped to the team
 * showcase wrapper, which meant both liquid surfaces on the CEO page asked for
 * var(--font-montserrat), got an undefined variable, and rasterised their word
 * in the body fallback instead of the Montserrat 800 the config asks for.
 * Revert by deleting one token here if the extra face is not wanted site wide.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${urbanist.variable} ${syne.variable} ${inter.variable} ${pretendard.variable} ${newsreader.variable} ${caveat.variable} ${lexendGiga.variable} ${outfit.variable} ${interTight.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="bg-void text-ink antialiased" suppressHydrationWarning>
        <div aria-hidden className="atmosphere" />
        <AtmosphereController />
        <HideOnScroll>
          <Navbar />
        </HideOnScroll>
        <SmoothScrollProvider>
          <main className="relative overflow-x-clip">{children}</main>
        </SmoothScrollProvider>
        <CustomCursor />
      </body>
    </html>
  );
}
