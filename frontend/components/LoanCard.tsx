"use client";

import { Loan, LoanStatus, getRiskTier } from "@/types";
import { Clock } from "lucide-react";
import {
  formatEth,
  formatApr,
  formatDeadline,
  daysUntil,
  isOverdue,
  loanStatusLabel,
  loanStatusColor,
  riskColor,
  riskLabel,
  collateralRatio,
  shortAddress,
} from "@/lib/utils";

interface LoanCardProps {
  loan:         Loan;
  onRepay?:     (loan: Loan) => void;
  onLiquidate?: (loan: Loan) => void;
  showBorrower?: boolean;
}

export function LoanCard({ loan, onRepay, onLiquidate, showBorrower = false }: LoanCardProps) {
  const tier     = getRiskTier(loan.creditScore);
  const overdue  = isOverdue(loan.deadline);
  const days     = daysUntil(loan.deadline);
  const progress = loan.totalRepayable > 0n
    ? Number((loan.amountRepaid * 100n) / loan.totalRepayable)
    : 0;

  const canRepay     = loan.status === LoanStatus.Active && !overdue;
  const canLiquidate = loan.status === LoanStatus.Active && overdue;

  return (
    <div className="rounded-2xl border border-white/8 bg-navy-800/60 p-5 flex flex-col gap-4 hover:border-white/15 transition-colors animate-fade-in">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${loanStatusColor(loan.status)}`}>
              {loanStatusLabel(loan.status)}
            </span>
            <span className={`text-xs font-medium ${riskColor(tier)}`}>
              {riskLabel(tier)}
            </span>
          </div>
          <div className="text-[20px] md:text-2xl font-bold text-white">
            {formatEth(loan.principal)} ETH
          </div>
          {showBorrower && (
            <div className="text-xs text-gray-500 mt-0.5 font-mono">
              {shortAddress(loan.borrower)}
            </div>
          )}
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs text-gray-500 mb-0.5">APR</div>
          <div className={`text-xl font-bold ${riskColor(tier)}`}>
            {formatApr(loan.apr)}
          </div>
        </div>
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Credit Score" value={`${loan.creditScore} / 100`} />
        <Stat label="Collateral"   value={`${formatEth(loan.collateral)} ETH`} />
        <Stat label="Col. Ratio"   value={collateralRatio(loan.collateral, loan.principal)} />
        <Stat label="To Repay"     value={`${formatEth(loan.totalRepayable)} ETH`} />
      </div>

      {/* Progress bar (for active loans) */}
      {loan.status === LoanStatus.Active && (
        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Repaid</span>
            <span>{formatEth(loan.amountRepaid)} / {formatEth(loan.totalRepayable)} ETH</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10">
            <div
              className="h-1.5 rounded-full bg-brand transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Deadline */}
      <div className={`flex items-center gap-1.5 text-xs ${overdue ? "text-rose-400" : "text-gray-500"}`}>
        <Clock className="h-3.5 w-3.5 shrink-0" />
        {loan.status === LoanStatus.Active
          ? overdue
            ? "Overdue — eligible for liquidation"
            : `Due in ${days} day${days !== 1 ? "s" : ""} · ${formatDeadline(loan.deadline)}`
          : formatDeadline(loan.deadline)
        }
      </div>

      {/* Actions */}
      {(canRepay && onRepay) || (canLiquidate && onLiquidate) ? (
        <div className="flex gap-2 pt-1">
          {canRepay && onRepay && (
            <button
              onClick={() => onRepay(loan)}
              className="flex-1 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark transition-colors"
            >
              Repay Loan
            </button>
          )}
          {canLiquidate && onLiquidate && (
            <button
              onClick={() => onLiquidate(loan)}
              className="flex-1 rounded-xl bg-rose-500/20 border border-rose-500/40 px-4 py-2 text-sm font-semibold text-rose-400 hover:bg-rose-500/30 transition-colors"
            >
              Liquidate
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/4 px-3 py-2">
      <div className="text-xs text-gray-500 mb-0.5">{label}</div>
      <div className="text-sm font-semibold text-white">{value}</div>
    </div>
  );
}
