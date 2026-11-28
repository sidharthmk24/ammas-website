import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteProviders } from "./components/providers";

const fraunces = localFont({
  src: "../public/fonts/fraunces-latin.woff2",
  variable: "--font-fraunces",
  weight: "400 700",
  display: "swap",
});

const instrumentSans = localFont({
  src: "../public/fonts/instrument-sans-latin.woff2",
  variable: "--font-instrument-sans",
  weight: "400 700",
  display: "swap",
});

const sora = localFont({
  src: "../public/fonts/sora-latin.woff2",
  variable: "--font-sora",
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Amma’s Recipes | Born From Home. Made For Every Home.",
    template: "%s | Amma’s Recipes",
  },
  description: "Bringing familiar flavours and the care of home cooking to everyday meals.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${instrumentSans.variable} ${sora.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SiteProviders>{children}</SiteProviders>
      </body>
    </html>
  );
}
