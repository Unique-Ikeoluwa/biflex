"use client";

import { useState, useEffect } from "react";
import { useAccount, useReadContract } from "wagmi";
import { Lock } from "lucide-react";
import { useLoanFactory } from "@/hooks/useLoanFactory";
import { useRepaymentManager } from "@/hooks/useRepaymentManager";
import { LoanCard } from "@/components/LoanCard";
import { ScoreGauge } from "@/components/ScoreGauge";
import { Loan } from "@/types";
import { formatEth, formatApr, formatEther, parseWalletError, parseEther } from "@/lib/utils";
import { CONTRACT_ADDRESSES, LENDER_POOL_ABI } from "@/lib/contracts";

const DURATION_OPTIONS = [
  { label: "7 days",  value: 7  * 86400 },
  { label: "14 days", value: 14 * 86400 },
  { label: "30 days", value: 30 * 86400 },
  { label: "60 days", value: 60 * 86400 },
  { label: "90 days", value: 90 * 86400 },
];

export default function BorrowPage() {
  const { address, isConnected } = useAccount();

  const {
    myLoans,
    borrowerProfile,
    useScorePreview,
    requestLoan,
    isRequesting,
    isRequestSuccess,
    requestError,
    refetch,
  } = useLoanFactory();

  const { repay, isRepaying, isRepaySuccess, liquidate, isLiquidating, isLiquidateSuccess } =
    useRepaymentManager();

  // Form state
  const [principal,   setPrincipal]   = useState("");
  const [collateral,  setCollateral]  = useState("");
  const [duration,    setDuration]    = useState(DURATION_OPTIONS[2].value); // 30 days default
  const [repayLoan,   setRepayLoan]   = useState<Loan | null>(null);
  const [repayAmount, setRepayAmount] = useState("");

  // Derived repay modal values
  const repayRemainingWei = repayLoan
    ? repayLoan.totalRepayable - repayLoan.amountRepaid
    : 0n;
  const repayMaxEth   = formatEther(repayRemainingWei);
  const repayOverpaying = !!repayAmount && Number(repayAmount) > Number(repayMaxEth);

  // Pool liquidity check
  const { data: availableLiquidity } = useReadContract({
    address:      CONTRACT_ADDRESSES.lenderPool,
    abi:          LENDER_POOL_ABI,
    functionName: "availableLiquidity",
  });
  const poolLiquidity = (availableLiquidity as bigint | undefined) ?? 0n;
  const insufficientLiquidity =
    !!principal && Number(principal) > 0 && poolLiquidity < parseEther(principal);

  // Live score preview
  const { data: previewRaw } = useScorePreview(collateral, principal);
  const previewScore = previewRaw ? Number(previewRaw[0]) : null;
  const previewApr   = previewRaw ? Number(previewRaw[1]) : null;

  // Collateral ratio display
  const colRatio =
    principal && collateral && Number(principal) > 0
      ? ((Number(collateral) / Number(principal)) * 100).toFixed(0)
      : null;

  const colRatioOk = colRatio ? Number(colRatio) >= 110 : false;

  // Estimated interest
  const estInterest =
    principal && previewApr && duration
      ? (Number(principal) * (previewApr / 10000) * (duration / (365 * 86400))).toFixed(6)
      : null;

  useEffect(() => {
    if (isRequestSuccess || isRepaySuccess || isLiquidateSuccess) {
      refetch();
      setRepayLoan(null);
      setRepayAmount("");
    }
  }, [isRequestSuccess, isRepaySuccess, isLiquidateSuccess]);

  function handleSubmitLoan(e: React.FormEvent) {
    e.preventDefault();
    if (!principal || !collateral || !duration) return;
    requestLoan(principal, duration, collateral);
  }

  function handleRepay(loan: Loan) {
    setRepayLoan(loan);
    const remaining = loan.totalRepayable - loan.amountRepaid;
    // Full 18-decimal precision so the input always shows the exact amount owed
    setRepayAmount(formatEther(remaining));
  }

  function handleRepaySubmit() {
    if (!repayLoan || !repayAmount) return;
    // If the user hasn't changed the pre-filled value, send the exact bigint
    // (avoids float parsing errors leaving a dust remainder that keeps the loan Active)
    const wei = repayAmount === repayMaxEth
      ? repayRemainingWei
      : parseEther(repayAmount as `${number}`);
    repay(repayLoan.id, wei);
  }

  if (!isConnected) {
    return (
      <NotConnected
        title="Connect to Borrow"
        body="Connect your wallet to see your credit score, request a loan, and manage repayments."
      />
    );
  }

  return (
    <div className="animate-fade-in space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">Borrow ETH</h1>
        <p className="text-sm md:text-base text-gray-400">Your interest rate is calculated on-chain from your repayment history and collateral.</p>
      </div>

      {/* Borrower profile */}
      {borrowerProfile && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl border border-white/8 bg-white/4 px-4 py-3 text-center">
            <div className="text-xl font-bold text-white">{Number(borrowerProfile.totalLoans)}</div>
            <div className="text-xs text-gray-500">Total Loans</div>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/4 px-4 py-3 text-center">
            <div className="text-xl font-bold text-emerald-400">{Number(borrowerProfile.repaidLoans)}</div>
            <div className="text-xs text-gray-500">Repaid</div>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/4 px-4 py-3 text-center">
            <div className="text-xl font-bold text-rose-400">{Number(borrowerProfile.defaultedLoans)}</div>
            <div className="text-xs text-gray-500">Defaulted</div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left: Loan form */}
        <div className="rounded-2xl border border-white/8 bg-navy-800/60 p-6">
          <h2 className="text-lg font-bold text-white mb-5">Request a Loan</h2>
          <form onSubmit={handleSubmitLoan} className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Loan amount (ETH)</label>
              <input
                type="number" min="0" step="any" placeholder="0.00"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-brand/60 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1.5">
                Collateral (ETH) — minimum 110 %
                {colRatio && (
                  <span className={`ml-2 font-medium ${colRatioOk ? "text-emerald-400" : "text-rose-400"}`}>
                    ({colRatio}%)
                  </span>
                )}
              </label>
              <input
                type="number" min="0" step="any" placeholder="0.00"
                value={collateral}
                onChange={(e) => setCollateral(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-brand/60 transition-colors"
              />
              <p className="text-xs text-gray-600 mt-1">
                Collateral is locked in escrow until the loan is fully repaid.
              </p>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Loan duration</label>
              <div className="flex flex-wrap gap-2">
                {DURATION_OPTIONS.map(({ label, value }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setDuration(value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      duration === value
                        ? "bg-brand border-brand text-white"
                        : "border-white/15 text-gray-400 hover:text-white hover:border-white/30"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary */}
            {principal && collateral && estInterest && previewApr !== null && (
              <div className="rounded-xl bg-white/4 border border-white/8 p-4 space-y-2 text-sm">
                <Row label="Principal"     value={`${principal} ETH`} />
                <Row label="APR"           value={formatApr(previewApr)} />
                <Row label="Duration"      value={DURATION_OPTIONS.find(d => d.value === duration)?.label ?? ""} />
                <Row label="Interest"      value={`${estInterest} ETH`} />
                <div className="border-t border-white/8 pt-2 mt-2">
                  <Row label="Total Repayable" value={`${(Number(principal) + Number(estInterest)).toFixed(6)} ETH`} bold />
                </div>
              </div>
            )}

            {insufficientLiquidity && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-400">
                The pool only has <span className="font-semibold">{formatEth(poolLiquidity, 6)} ETH</span> available.
                Deposit ETH on the <span className="font-semibold">Lend</span> page first, or request a smaller amount.
              </div>
            )}

            {requestError && (
              <p className="text-xs text-rose-400">
                {parseWalletError(requestError)}
              </p>
            )}
            {isRequestSuccess && (
              <p className="text-xs text-emerald-400">Loan created successfully!</p>
            )}

            <button
              type="submit"
              disabled={isRequesting || !principal || !collateral || !colRatioOk || insufficientLiquidity}
              className="w-full rounded-xl bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isRequesting ? "Submitting…" : "Request Loan"}
            </button>
          </form>
        </div>

        {/* Right: Score preview */}
        <div className="rounded-2xl border border-white/8 bg-navy-800/60 p-6 flex flex-col items-center justify-center gap-6">
          <h2 className="text-lg font-bold text-white self-start">Credit Score Preview</h2>
          {previewScore !== null && previewApr !== null ? (
            <ScoreGauge score={previewScore} apr={previewApr} size="lg" />
          ) : (
            <div className="flex flex-col items-center gap-3 text-center py-6">
              <div className="h-28 w-28 rounded-full border-4 border-dashed border-white/10 flex items-center justify-center">
                <span className="text-3xl font-bold text-gray-700">?</span>
              </div>
              <p className="text-sm text-gray-500">Enter loan amount and collateral to see your score</p>
            </div>
          )}

          {/* Tier legend */}
          <div className="w-full space-y-2">
            {[
              { label: "Low Risk   (80–100)", apr: "5%",  color: "bg-emerald-400" },
              { label: "Med Risk   (50–79)",  apr: "12%", color: "bg-amber-400"   },
              { label: "High Risk  (0–49)",   apr: "22%", color: "bg-rose-400"    },
            ].map(({ label, apr, color }) => (
              <div key={label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${color}`} />
                  <span className="text-gray-400 font-mono">{label}</span>
                </div>
                <span className="font-semibold text-white">{apr} APR</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* My loans */}
      {myLoans.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-white mb-4">My Loans</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {myLoans.map((loan) => (
              <LoanCard
                key={loan.id.toString()}
                loan={loan}
                onRepay={handleRepay}
              />
            ))}
          </div>
        </div>
      )}

      {/* Repay modal */}
      {repayLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-navy-800 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Repay Loan #{repayLoan.id.toString()}</h3>
            <p className="text-sm text-gray-400 mb-5">
              Outstanding:{" "}
              <span className="text-white font-semibold font-mono">
                {repayMaxEth} ETH
              </span>
            </p>
            <div className="mb-4">
              <label className="block text-xs text-gray-400 mb-1.5">Amount to repay (ETH)</label>
              <input
                type="number" min="0" step="any" max={repayMaxEth}
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white focus:outline-none focus:border-brand/60"
              />
              {repayOverpaying && (
                <p className="text-xs text-rose-400 mt-1">
                  Amount exceeds outstanding balance. Max: {repayMaxEth} ETH
                </p>
              )}
              <p className="text-xs text-gray-600 mt-1">
                You may pay less to make a partial payment.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setRepayLoan(null)}
                className="flex-1 rounded-xl border border-white/15 py-2.5 text-sm text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRepaySubmit}
                disabled={isRepaying || !repayAmount || Number(repayAmount) <= 0 || repayOverpaying}
                className="flex-1 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
              >
                {isRepaying ? "Confirming…" : "Send Repayment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-400">{label}</span>
      <span className={bold ? "font-bold text-white" : "text-white"}>{value}</span>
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
