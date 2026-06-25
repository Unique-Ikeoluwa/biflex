"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Sun, Moon } from "lucide-react";
import { useState, useEffect } from "react";

const NAV_LINKS = [
  { href: "/",       label: "Overview"  },
  { href: "/lend",   label: "Lend"      },
  { href: "/borrow", label: "Borrow"    },
  { href: "/loans",  label: "All Loans" },
];

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-navy-900/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">

        {/* Logo */}
        <Link href="/" className="flex items-center shrink-0">
          {mounted ? (
            <img
              src={isDark ? "/logo-dark.png" : "/logo-light.png"}
              alt="BiFlex"
              className="h-14 w-auto"
            />
          ) : (
            /* SSR placeholder — same size, invisible */
            <div className="h-14 w-28" aria-hidden="true" />
          )}
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand/20 text-brand-light"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right side: theme toggle + wallet */}
        <div className="flex items-center gap-2 shrink-0">

          {/* Theme toggle */}
          {mounted ? (
            <button
              onClick={() => setTheme(isDark ? "light" : "dark")}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="h-9 w-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              {isDark
                ? <Sun  className="h-4 w-4 text-gray-400" />
                : <Moon className="h-4 w-4 text-gray-400" />
              }
            </button>
          ) : (
            <div className="h-9 w-9 rounded-lg bg-white/5" aria-hidden="true" />
          )}

          {/* Wallet */}
          <ConnectButton.Custom>
            {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted: walletMounted }) => {
              if (!walletMounted) {
                return <div className="h-9 w-24 rounded-xl bg-white/5" aria-hidden="true" />;
              }
              const connected = !!account && !!chain;
              if (!connected) {
                return (
                  <button
                    onClick={openConnectModal}
                    className="rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-dark transition-colors sm:px-4 sm:text-sm"
                  >
                    Connect
                  </button>
                );
              }
              return (
                <div className="flex items-center gap-2">
                  {chain.hasIcon && chain.iconUrl && (
                    <button
                      onClick={openChainModal}
                      className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                      title={chain.name}
                    >
                      <img src={chain.iconUrl} alt={chain.name ?? "chain"} className="h-4 w-4 rounded-full" />
                    </button>
                  )}
                  <button
                    onClick={openAccountModal}
                    className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10 transition-colors sm:text-sm"
                  >
                    <div className="h-5 w-5 shrink-0 rounded-full bg-gradient-to-br from-brand-light to-brand" />
                    <span className="max-w-[80px] truncate sm:max-w-[120px]">{account.displayName}</span>
                  </button>
                </div>
              );
            }}
          </ConnectButton.Custom>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex md:hidden border-t border-white/5 overflow-x-auto">
        {NAV_LINKS.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 py-2 text-center text-xs font-medium transition-colors ${
                active ? "text-brand-light border-b-2 border-brand" : "text-gray-500"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
