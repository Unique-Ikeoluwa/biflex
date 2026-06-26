"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { useReadContract } from "wagmi";
import {
  Coins, FileText, CheckCircle2, TrendingUp,
  Shield, Users, Box, Zap, ChevronDown,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CONTRACT_ADDRESSES, LENDER_POOL_ABI, LOAN_FACTORY_ABI } from "@/lib/contracts";
import { formatEth } from "@/lib/utils";
import { LoanStatus } from "@/types";

const FEATURES = [
  { Icon: Shield, title: "Non-Custodial", desc: "You stay in control of your assets."       },
  { Icon: Users,  title: "Peer to Peer",  desc: "Lend and borrow directly with others."     },
  { Icon: Box,    title: "On-Chain",      desc: "Transparent, secure and verifiable."        },
  { Icon: Zap,    title: "Efficient",     desc: "Lower fees. Better rates."                  },
];

const FAQS = [
  {
    q: "What is BiFlex?",
    a: "BiFlex is a fully decentralised peer-to-peer lending protocol on Ethereum. Borrowers and lenders transact directly through smart contracts — no banks, no intermediaries, no approval gatekeepers.",
  },
  {
    q: "How is my interest rate determined?",
    a: "Your rate is driven by your on-chain credit score (0–100), calculated from repayment history, collateral ratio, and loan experience. Scores above 80 qualify for 5% APR, 50–79 attract 12% APR, and below 50 attract 22% APR.",
  },
  {
    q: "How much collateral do I need to borrow?",
    a: "A minimum of 110% of the loan value in ETH is required. Providing 200% or more earns bonus credit score points, helping you unlock lower rates on future loans.",
  },
  {
    q: "What happens if I miss a repayment?",
    a: "Missing the repayment deadline triggers automatic liquidation of your collateral by the smart contract, protecting the lender at all times. Your credit score also takes a –10 point penalty, pushing you toward a higher APR tier.",
  },
  {
    q: "How do I earn as a lender?",
    a: "Deposit ETH into the shared lending pool. Interest accrues on-chain as borrowers repay their loans. Withdraw your principal plus earned interest at any time — there are no lock-up periods.",
  },
  {
    q: "Are the smart contracts audited?",
    a: "BiFlex is currently deployed on Sepolia testnet and the contracts are unaudited. Only use testnet ETH. A full independent audit is planned before any mainnet deployment.",
  },
];

function FAQItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.07, ease: "easeOut" }}
      viewport={{ once: true, amount: 0.3 }}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-4 text-left py-4 group"
      >
        {/* gradient number ring */}
        <div className="shrink-0 w-9 h-9 rounded-full p-[2px] bg-gradient-to-bl from-brand-light via-purple-400 to-brand">
          <div className="w-full h-full rounded-full bg-[#eef0ff] dark:bg-[#010315] flex items-center justify-center">
            <span className="text-xs font-extrabold text-brand-light">{index + 1}</span>
          </div>
        </div>
        <span className="flex-1 text-sm font-semibold text-white group-hover:text-brand-light transition-colors">
          {q}
        </span>
        <ChevronDown
          className={`shrink-0 h-4 w-4 text-brand-light transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="answer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="ml-13 pb-4 flex gap-3">
              <div className="w-px shrink-0 bg-gradient-to-b from-brand-light/60 to-transparent rounded" />
              <p className="text-sm text-gray-400 leading-relaxed pl-3">{a}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-px bg-gradient-to-r from-brand/20 via-purple-400/10 to-transparent" />
    </motion.div>
  );
}

export default function HomePage() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = !mounted || resolvedTheme === "dark";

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

  const loans          = (loansRaw as { status: number }[] | undefined) ?? [];
  const totalDeposited = statsRaw?.[0] ?? 0n;
  const totalInterest  = statsRaw?.[3] ?? 0n;
  const activeLoans    = loans.filter((l) => l.status === LoanStatus.Active).length;
  const repaidLoans    = loans.filter((l) => l.status === LoanStatus.Repaid).length;

  return (
    <div className="animate-fade-in">

      {/* ── Dark mode hero ── */}
      {isDark && (
        <section className="relative pt-10 pb-16">
          <div className="grid md:grid-cols-[44%_56%] gap-8 lg:gap-6 items-start">
            <div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight mb-5">
                Borrow &amp; Lend<br />
                <span className="text-brand-light">on Your Terms</span>
              </h1>
              <p className="text-base md:text-lg text-gray-400 mb-10 max-w-lg">
                Fully decentralised P2P lending powered by on-chain credit scoring.
                No banks. No intermediaries. Rates personalised to your on-chain history.
              </p>
              <div className="flex flex-wrap gap-4 mb-12">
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
              {/* Feature blocks */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-white/10">
                {FEATURES.map(({ Icon, title, desc }) => (
                  <div key={title} className="flex flex-col gap-1.5">
                    <Icon className="h-6 w-6 text-brand-light mb-1" />
                    <div className="text-sm font-bold text-white">{title}</div>
                    <div className="text-xs text-gray-400 leading-relaxed">{desc}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden sm:flex items-start justify-center md:-mt-6 lg:-mt-10">
              <img
                src="/hero.png"
                alt="BiFlex P2P Lending — lender and borrower"
                className="w-full"
              />
            </div>
          </div>
        </section>
      )}

      {/* ── Light mode hero ── */}
      {!isDark && (
        <section className="pt-8 pb-14">
          <div className="grid md:grid-cols-[44%_56%] gap-8 lg:gap-6 items-start">

            {/* Left: text + features */}
            <div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight mb-5">
                Borrow &amp; Lend<br />
                <span className="text-brand">on Your Terms</span>
              </h1>

              <p className="text-base md:text-lg text-gray-400 mb-10 max-w-lg">
                Fully decentralised P2P lending powered by on-chain credit scoring.
                No banks. No intermediaries. Rates personalised to your on-chain history.
              </p>

              <div className="flex flex-wrap gap-4 mb-12">
                <Link
                  href="/borrow"
                  className="rounded-xl bg-brand px-7 py-3.5 text-sm font-semibold text-white hover:bg-brand-dark shadow-lg shadow-brand/30 transition-all hover:-translate-y-0.5"
                >
                  Get a Loan
                </Link>
                <Link
                  href="/lend"
                  className="rounded-xl border-2 border-gray-800 px-7 py-3.5 text-sm font-semibold text-gray-800 hover:bg-gray-800/5 transition-colors"
                >
                  Start Lending
                </Link>
              </div>

              {/* Feature blocks */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-brand/10">
                {FEATURES.map(({ Icon, title, desc }) => (
                  <div key={title} className="flex flex-col gap-1.5">
                    <Icon className="h-6 w-6 text-brand mb-1" />
                    <div className="text-sm font-bold text-gray-900">{title}</div>
                    <div className="text-xs text-gray-500 leading-relaxed">{desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: hero image — blends with lavender bg via multiply */}
            <div className="hidden sm:flex items-start justify-center md:-mt-4">
              <img
                src="/herolight.png"
                alt="BiFlex P2P Lending — lender and borrower"
                className="w-full mix-blend-multiply"
              />
            </div>

          </div>
        </section>
      )}

      {/* ── Live stats ── */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 sm:mb-16 sm:mt-16">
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

      {/* ── How it works ── */}
      <section className="mb-16">
        <h2 className="text-2xl font-bold text-white text-center pt-0 sm:pt-7 md:pt-10 mb-8">How it works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: "01",
              title: "On-Chain Credit Score",
              body: "An algorithmic score bounded from 0 to 100, evaluated seamlessly on-chain using your real-time performance profiles and historic escrow parameters.",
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

      {/* ── APR tiers ── */}
      <section className="mb-4 sm:mb-10 md:mb-16">
        <h2 className="text-2xl font-bold text-white text-center mb-8">Interest rate tiers</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { tier: "Low Risk",    score: "80 – 100", apr: "5%",  bg: "bg-emerald-400/10 border-emerald-400/30", txt: "text-emerald-400" },
            { tier: "Medium Risk", score: "50 – 79",  apr: "12%", bg: "bg-amber-400/10 border-amber-400/30",     txt: "text-amber-400"   },
            { tier: "High Risk",   score: "0 – 49",   apr: "22%", bg: "bg-rose-400/10 border-rose-400/30",       txt: "text-rose-400"    },
          ].map(({ tier, score, apr, bg, txt }) => (
            <div key={tier} className={`rounded-2xl border ${bg} p-6 text-center hover:-translate-y-1 transition-all duration-300 cursor-default`}>
              <div className={`text-4xl font-extrabold ${txt} mb-1`}>{apr}</div>
              <div className="text-sm text-gray-300 font-semibold mb-1">APR — {tier}</div>
              <div className="text-xs text-gray-500">Credit score {score}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="my-24">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          viewport={{ once: true, amount: 0.4 }}
          className="text-3xl sm:text-4xl font-bold text-center text-white mb-10"
        >
          Frequently Asked Questions
        </motion.h2>
        <div className="max-w-2xl mx-auto">
          {FAQS.map(({ q, a }, i) => (
            <FAQItem key={i} q={q} a={a} index={i} />
          ))}
        </div>
      </section>

      {/* ── Score breakdown ── */}
      <section className="rounded-2xl border border-white/8 bg-navy-800/60 p-8 mb-8">
        <h2 className="text-xl font-bold text-white mb-6">Credit score breakdown</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {[
            { factor: "Base Score",        pts: "+50",       desc: "Every borrower starts here"                                 },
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
