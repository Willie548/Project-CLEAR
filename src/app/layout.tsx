import type { Metadata } from "next";
import { JetBrains_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { BASE_PATH } from "@/lib/base-path";
import "./globals.css";

const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://willie548.github.io"
)
  .trim()
  .replace(/\/+$/, "");
const CANONICAL_URL = `${SITE_ORIGIN}${BASE_PATH || "/"}`;
const OG_IMAGE_URL = `${SITE_ORIGIN}${BASE_PATH}/images/og-preview.png`;

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_URL),
  title: "Project CLEAR — Canadian Landscape of E-cigarette Awareness & Research | Willie Wu",
  description:
    "Project CLEAR: Interactive 40,000-particle scientific observatory examining Canadian youth vaping surveillance, inhalation toxicology, residential radon, and lung cancer in never-smokers (LCINS). Author: Willie Wu. Supported by GLOCAL CANConnect Micro-grant Program (2026–27).",
  authors: [{ name: "Willie Wu" }],
  creator: "Willie Wu",
  keywords: [
    "Project CLEAR",
    "CLEAR",
    "Willie Wu",
    "GLOCAL CANConnect",
    "Canadian youth vaping",
    "CTNS",
    "LCINS",
    "EGFR",
    "residential radon",
    "inhalation toxicology",
    "mucociliary clearance",
  ],
  openGraph: {
    type: "website",
    locale: "en_CA",
    url: CANONICAL_URL,
    siteName: "Project CLEAR",
    title: "Project CLEAR — Canadian Landscape of E-cigarette Awareness & Research",
    description:
      "Interactive 40,000-particle scientific observatory examining Canadian youth vaping surveillance, inhalation toxicology, residential radon, and never-smoker lung cancer (LCINS), supported by the GLOCAL CANConnect Micro-grant Program (2026–27).",
    images: [
      {
        url: OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: "Project CLEAR — Canadian Landscape of E-cigarette Awareness & Research",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Project CLEAR — Canadian Landscape of E-cigarette Awareness & Research",
    description:
      "Interactive 40,000-particle scientific observatory by Willie Wu, supported by the GLOCAL CANConnect Micro-grant Program (2026–27).",
    images: [OG_IMAGE_URL],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8F6F1] text-[#15181E] selection:bg-[#A9B8EE]/35 selection:text-[#15181E]">
        {children}
      </body>
    </html>
  );
}
