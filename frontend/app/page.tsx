"use client";

import Link from "next/link";
import { useReadContract } from "wagmi";
import { Coins, FileText, CheckCircle2, TrendingUp } from "lucide-react";
import { CONTRACT_ADDRESSES, LENDER_POOL_ABI, LOAN_FACTORY_ABI } from "@/lib/contracts";
import { formatEth } from "@/lib/utils";
import { LoanStatus } from "@/types";

export default function HomePage() {
  const { data: statsRaw } = useReadContract({
    address:      CONTRACT_ADDRESSES.lenderPool,
    abi:          LENDER_POOL_ABI,
    functionName: "getPoolStats",
  });

  const { data: loansRaw } = useReadContract({
    address:      CONTRACT_ADDRESSES.loanFactory,
    abi:          LOAN_FACTORY_ABI,
    functionName: "getAllLoans",
  });

  const loans      = (loansRaw as { status: number }[] | undefined) ?? [];
  const totalDeposited = statsRaw?.[0] ?? 0n;
  const totalInterest  = statsRaw?.[3] ?? 0n;
  const activeLoans    = loans.filter((l) => l.status === LoanStatus.Active).length;
  const repaidLoans    = loans.filter((l) => l.status === LoanStatus.Repaid).length;

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative pt-10 pb-16 text-center">
        <div className="absolute inset-0 -z-10 bg-hero-gradient" />
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs font-medium text-brand-light mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-light animate-pulse-slow" />
          Live on Sepolia Testnet
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight mb-4">
          Borrow &amp; Lend<br />
          <span className="text-brand-light">on Your Terms</span>
        </h1>
        <p className="mx-auto max-w-xl text-base md:text-lg text-gray-400 mb-10">
          Fully decentralised P2P lending powered by on-chain credit scoring.
          No banks. No intermediaries. Rates personalised to your on-chain history.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            href="/borrow"
            className="rounded-xl bg-brand px-7 py-3 text-sm font-semibold text-white hover:bg-brand-dark shadow-lg shadow-brand/25 transition-all hover:shadow-brand/40 hover:-translate-y-0.5"
          >
            Get a Loan
          </Link>
          <Link
            href="/lend"
            className="rounded-xl border border-white/15 bg-white/5 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
          >
            Start Lending
          </Link>
        </div>
      </section>

      {/* Live stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
        {[
          { label: "Total Deposited", value: `${formatEth(totalDeposited)} ETH`, Icon: Coins,        color: "text-brand-light" },
          { label: "Active Loans",    value: activeLoans.toString(),              Icon: FileText,     color: "text-blue-400"    },
          { label: "Loans Repaid",    value: repaidLoans.toString(),              Icon: CheckCircle2, color: "text-emerald-400" },
          { label: "Interest Paid",   value: `${formatEth(totalInterest)} ETH`,  Icon: TrendingUp,   color: "text-amber-400"   },
        ].map(({ label, value, Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-white/8 bg-navy-800/60 px-5 py-4 text-center"
          >
            <Icon className={`h-6 w-6 mx-auto mb-1 ${color}`} />
            <div className="text-2xl font-bold text-white">{value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{label}</div>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="mb-16">
        <h2 className="text-2xl font-bold text-white text-center pt-0 sm:pt-7 md:pt-10 mb-8">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: "01",
              title: "On-Chain Credit Score",
              body: "Your score (0–100) is computed directly from your wallet's repayment history and collateral ratio — fully transparent and auditable on-chain.",
              color: "from-brand/20 to-brand/5",
            },
            {
              step: "02",
              title: "Personalised APR",
              body: "Score 80–100 → 5% APR. Score 50–79 → 12% APR. Below 50 → 22% APR. Your rate is locked into the smart contract at creation, immutable and verifiable.",
              color: "from-emerald/20 to-emerald/5",
            },
            {
              step: "03",
              title: "Automated Enforcement",
              body: "Collateral is held in a per-loan escrow. Full repayment releases it. A missed deadline triggers automatic liquidation — protecting lenders at all times.",
              color: "from-amber/20 to-amber/5",
            },
          ].map(({ step, title, body, color }) => (
            <div
              key={step}
              className={`rounded-2xl border border-white/8 bg-gradient-to-br ${color} p-6`}
            >
              <div className="text-xs font-mono font-bold text-gray-600 mb-3">STEP {step}</div>
              <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* APR tiers */}
      <section className="mb-16">
        <h2 className="text-2xl font-bold text-white text-center mb-8">Interest Rate Tiers</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { tier: "Low Risk",    score: "80 – 100", apr: "5%",  bg: "bg-emerald-400/10 border-emerald-400/30", txt: "text-emerald-400" },
            { tier: "Medium Risk", score: "50 – 79",  apr: "12%", bg: "bg-amber-400/10 border-amber-400/30",     txt: "text-amber-400"   },
            { tier: "High Risk",   score: "0 – 49",   apr: "22%", bg: "bg-rose-400/10 border-rose-400/30",       txt: "text-rose-400"    },
          ].map(({ tier, score, apr, bg, txt }) => (
            <div key={tier} className={`rounded-2xl border ${bg} p-6 text-center`}>
              <div className={`text-4xl font-extrabold ${txt} mb-1`}>{apr}</div>
              <div className="text-sm text-gray-300 font-semibold mb-1">APR — {tier}</div>
              <div className="text-xs text-gray-500">Credit score {score}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Score breakdown */}
      <section className="rounded-2xl border border-white/8 bg-navy-800/60 p-8 mb-8">
        <h2 className="text-xl font-bold text-white mb-6">Credit Score Breakdown</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {[
            { factor: "Base Score",        pts: "+50",      desc: "Every borrower starts here"                                  },
            { factor: "Repayment History", pts: "up to +30", desc: "100% on-time → +30 pts; –10 pts per default"               },
            { factor: "Collateral Ratio",  pts: "up to +15", desc: "200%+ collateral → maximum bonus; 110% minimum required"    },
            { factor: "Loan Experience",   pts: "up to +5",  desc: "More completed loans demonstrate reliability"               },
          ].map(({ factor, pts, desc }) => (
            <div key={factor} className="flex gap-3 rounded-xl bg-white/4 p-4">
              <div className="shrink-0 w-20 text-brand-light font-bold text-sm font-mono">{pts}</div>
              <div>
                <div className="text-sm font-semibold text-white">{factor}</div>
                <div className="text-xs text-gray-500 mt-0.5">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
