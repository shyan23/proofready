import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Footer, Header } from "@/components/chrome";
import "./globals.css";
const sans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500", "600"] });
export const metadata: Metadata = { title: { default: "ProofReady: security answers you can prove", template: "%s | ProofReady" }, description: "Turn scattered security evidence into readiness scores, ranked gaps and questionnaire answers that never claim more than the evidence proves." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${mono.variable} antialiased`}><body className="flex min-h-screen flex-col">
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-white">Skip to content</a>
    <Header /><main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 sm:pt-12">{children}</main><Footer /></body></html>;
}
