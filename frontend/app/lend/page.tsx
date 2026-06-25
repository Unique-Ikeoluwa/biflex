"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Lock } from "lucide-react";
import { useLenderPool } from "@/hooks/useLenderPool";
import { formatEth, formatPercent } from "@/lib/utils";

export default function LendPage() {
  const { address, isConnected } = useAccount();
  const {
    stats,
    myDeposit,
    myRewards,
    deposit,
    isDepositing,
    isDepositSuccess,
    withdraw,
    isWithdrawing,
    isWithdrawSuccess,
    claimRewards,
    isClaiming,
    isClaimSuccess,
    refetch,
  } = useLenderPool();

  const [depositAmt,  setDepositAmt]  = useState("");
  const [withdrawAmt, setWithdrawAmt] = useState("");
  const [tab,         setTab]         = useState<"deposit" | "withdraw">("deposit");

  // Refetch after any successful transaction
  useEffect(() => {
    if (isDepositSuccess || isWithdrawSuccess || isClaimSuccess) refetch();
  }, [isDepositSuccess, isWithdrawSuccess, isClaimSuccess]);

  const apy = stats && stats.totalInterest > 0n && stats.totalDeposited > 0n
    ? ((Number(stats.totalInterest) / Number(stats.totalDeposited)) * 100).toFixed(2)
    : "—";

  if (!isConnected) {
    return (
      <NotConnected
        title="Connect to Start Lending"
        body="Connect your wallet to deposit ETH into the lending pool and earn interest from borrower repayments."
      />
    );
  }

  return (
    <div className="animate-fade-in space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">Lending Pool</h1>
        <p className="text-sm md:text-base text-gray-400">Deposit ETH, earn interest from borrower repayments.</p>
      </div>

      {/* Pool stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Deposited" value={`${formatEth(stats?.totalDeposited ?? 0n)} ETH`} />
        <StatCard label="Currently Loaned" value={`${formatEth(stats?.totalLoaned ?? 0n)} ETH`} />
        <StatCard label="Available Liquidity" value={`${formatEth(stats?.available ?? 0n)} ETH`} />
        <StatCard label="Total Interest Paid" value={`${formatEth(stats?.totalInterest ?? 0n)} ETH`} />
      </div>

      {/* My position */}
      <div className="rounded-2xl border border-white/8 bg-navy-800/60 p-6">
        <h2 className="text-lg font-bold text-white mb-5">My Position</h2>
        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <PositionCard label="My Deposit"       value={`${formatEth(myDeposit)} ETH`}  />
          <PositionCard label="Pending Rewards"  value={`${formatEth(myRewards)} ETH`}  />
          <PositionCard label="Pool Share"       value={formatPercent(myDeposit, stats?.totalDeposited ?? 0n)} />
        </div>
        {myRewards > 0n && (
          <button
            onClick={claimRewards}
            disabled={isClaiming}
            className="w-full sm:w-auto rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-6 py-2.5 text-sm font-semibold text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isClaiming ? "Claiming…" : `Claim ${formatEth(myRewards)} ETH`}
          </button>
        )}
      </div>

      {/* Deposit / Withdraw form */}
      <div className="rounded-2xl border border-white/8 bg-navy-800/60 p-6">
        {/* Tabs */}
        <div className="flex gap-1 rounded-xl bg-white/5 p-1 mb-6 w-fit">
          {(["deposit", "withdraw"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                tab === t ? "bg-brand text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "deposit" ? (
          <div className="space-y-4 max-w-sm">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Amount to deposit (ETH)</label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0.00"
                value={depositAmt}
                onChange={(e) => setDepositAmt(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-brand/60 transition-colors"
              />
            </div>
            <button
              onClick={() => { deposit(depositAmt); setDepositAmt(""); }}
              disabled={isDepositing || !depositAmt || Number(depositAmt) <= 0}
              className="w-full rounded-xl bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isDepositing ? "Depositing…" : "Deposit ETH"}
            </button>
            {isDepositSuccess && (
              <p className="text-xs text-emerald-400">Deposit confirmed!</p>
            )}
          </div>
        ) : (
          <div className="space-y-4 max-w-sm">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Amount to withdraw (ETH)</label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0.00"
                value={withdrawAmt}
                onChange={(e) => setWithdrawAmt(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-brand/60 transition-colors"
              />
              <p className="text-xs text-gray-600 mt-1">
                Max withdrawable: {formatEth(myDeposit)} ETH (subject to pool liquidity)
              </p>
            </div>
            <button
              onClick={() => { withdraw(withdrawAmt); setWithdrawAmt(""); }}
              disabled={isWithdrawing || !withdrawAmt || Number(withdrawAmt) <= 0}
              className="w-full rounded-xl bg-white/10 border border-white/15 py-3 text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isWithdrawing ? "Withdrawing…" : "Withdraw ETH"}
            </button>
            {isWithdrawSuccess && (
              <p className="text-xs text-emerald-400">Withdrawal confirmed!</p>
            )}
          </div>
        )}
      </div>

      {/* Info callout */}
      <div className="rounded-xl border border-brand/20 bg-brand/5 p-4 text-sm text-gray-400">
        <strong className="text-white">How earnings work: </strong>
        When a borrower repays, interest is distributed proportionally across all active depositors using a reward-per-share model.
        Rewards accumulate in real time and can be claimed at any time.
        Principal can be withdrawn unless it is currently backing an active loan.
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 px-4 py-4">
      <div className="text-xs text-gray-500 mb-1">{label}</div>
      <div className="text-xl font-bold text-white">{value}</div>
    </div>
  );
}

function PositionCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/4 border border-white/8 px-4 py-3">
      <div className="text-xs text-gray-500 mb-0.5">{label}</div>
      <div className="text-lg font-bold text-white">{value}</div>
    </div>
  );
}

function NotConnected({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/5">
        <Lock className="h-8 w-8 text-gray-500" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
      <p className="text-gray-400 max-w-md">{body}</p>
    </div>
  );
}
