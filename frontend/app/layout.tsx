import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { Web3Provider } from "@/providers/Web3Provider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title:       "BiFlex — Decentralised P2P Lending",
  description: "Borrow and lend ETH peer-to-peer with on-chain credit scoring and automated interest distribution.",
  icons:       { icon: "/favicon.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-navy-900">
        <ThemeProvider>
          <Web3Provider>
            <Navbar />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
              {children}
            </main>
            <Footer />
          </Web3Provider>
        </ThemeProvider>
      </body>
    </html>
  );
}
