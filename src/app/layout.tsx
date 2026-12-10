import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Montserrat,
  Pinyon_Script,
  Source_Sans_3,
} from "next/font/google";
import "./globals.css";
import { BriefProvider } from "@/engine/store/BriefProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { AppShell } from "@/components/AppShell";

// Luna type system. Variables are named per face; globals.css maps them to
// the font-display / font-accent / font-sub / font-sans utilities.
// Display (headlines): Cormorant Garamond. Accent (script): Pinyon Script.
// Sub (labels, h3/h4): Montserrat. UI/body: Source Sans 3. Code: JetBrains Mono.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-pinyon",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-source-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BriefReady",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#011C40",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${pinyon.variable} ${montserrat.variable} ${sourceSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-background text-foreground">
        <BriefProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </BriefProvider>
      </body>
    </html>
  );
}
