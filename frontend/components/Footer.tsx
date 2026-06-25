import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5 bg-navy-900/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">

          {/* Brand */}
          <div>
            <p className="text-sm font-bold text-white mb-1">
              Bi<span className="text-brand-light">Flex</span>
            </p>
            <p className="text-xs text-gray-500">
              Decentralised P2P lending · on-chain credit scoring · Sepolia testnet
            </p>
          </div>

          {/* Nav */}
          <div className="flex flex-col gap-1.5">
            <p className="text-xs text-gray-600 uppercase tracking-wider mb-0.5">Navigate</p>
            {[
              { href: "/",       label: "Overview"  },
              { href: "/lend",   label: "Lend"      },
              { href: "/borrow", label: "Borrow"    },
              { href: "/loans",  label: "All Loans" },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-xs text-gray-500 hover:text-white transition-colors"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-8 border-t border-white/5 pt-6 text-center text-xs text-gray-600">
          © {new Date().getFullYear()} BiFlex · Built on Ethereum · Smart contracts are unaudited — use on testnet only
        </div>
      </div>
    </footer>
  );
}
