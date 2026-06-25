import { formatEther, parseEther } from "viem";
import { LoanStatus, RiskTier } from "@/types";

export { parseEther, formatEther };

export function formatEth(wei: bigint, decimals = 4): string {
  const eth = Number(formatEther(wei));
  return eth.toFixed(decimals).replace(/\.?0+$/, "");
}

export function formatApr(bps: bigint | number): string {
  const n = typeof bps === "bigint" ? Number(bps) : bps;
  return (n / 100).toFixed(2) + " %";
}

export function formatScore(score: bigint | number): number {
  return typeof score === "bigint" ? Number(score) : score;
}

export function formatPercent(value: bigint, total: bigint): string {
  if (total === 0n) return "0.00 %";
  return ((Number(value) / Number(total)) * 100).toFixed(2) + " %";
}

export function formatDeadline(deadline: bigint): string {
  const ms = Number(deadline) * 1000;
  return new Date(ms).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function daysUntil(deadline: bigint): number {
  const remaining = Number(deadline) - Math.floor(Date.now() / 1000);
  return Math.max(0, Math.ceil(remaining / 86400));
}

export function isOverdue(deadline: bigint): boolean {
  return Number(deadline) < Math.floor(Date.now() / 1000);
}

export function loanStatusLabel(status: LoanStatus): string {
  switch (status) {
    case LoanStatus.Active:    return "Active";
    case LoanStatus.Repaid:    return "Repaid";
    case LoanStatus.Defaulted: return "Defaulted";
  }
}

export function loanStatusColor(status: LoanStatus): string {
  switch (status) {
    case LoanStatus.Active:    return "text-emerald-400 bg-emerald-400/10";
    case LoanStatus.Repaid:    return "text-blue-400 bg-blue-400/10";
    case LoanStatus.Defaulted: return "text-rose-400 bg-rose-400/10";
  }
}

export function riskColor(tier: RiskTier): string {
  switch (tier) {
    case "low":    return "text-emerald-400";
    case "medium": return "text-amber-400";
    case "high":   return "text-rose-400";
  }
}

export function riskBgColor(tier: RiskTier): string {
  switch (tier) {
    case "low":    return "bg-emerald-400/10 border-emerald-400/30";
    case "medium": return "bg-amber-400/10 border-amber-400/30";
    case "high":   return "bg-rose-400/10 border-rose-400/30";
  }
}

export function riskLabel(tier: RiskTier): string {
  switch (tier) {
    case "low":    return "Low Risk";
    case "medium": return "Medium Risk";
    case "high":   return "High Risk";
  }
}

export function collateralRatio(collateral: bigint, principal: bigint): string {
  if (principal === 0n) return "—";
  return ((Number(collateral) / Number(principal)) * 100).toFixed(0) + " %";
}

export function shortAddress(addr: string): string {
  return addr.slice(0, 6) + "…" + addr.slice(-4);
}

export function parseWalletError(error: unknown): string {
  if (!error) return "";
  const msg = String((error as Error).message ?? error);
  if (msg.includes("User rejected") || msg.includes("user rejected") || msg.includes("User denied"))
    return "Transaction cancelled.";
  if (msg.includes("Insufficient pool liquidity"))
    return "The pool doesn't have enough liquidity for this loan amount.";
  if (msg.includes("Collateral below 110"))
    return "Collateral must be at least 110% of the loan amount.";
  if (msg.includes("Invalid duration"))
    return "Loan duration must be between 7 and 90 days.";
  if (msg.includes("Repayment deadline passed"))
    return "The repayment deadline has passed.";
  if (msg.includes("Loan is not active"))
    return "This loan is no longer active.";
  if (msg.includes("No rewards to claim"))
    return "No rewards available to claim yet.";
  if (msg.includes("Insufficient deposit"))
    return "Withdrawal amount exceeds your deposit balance.";
  if (msg.includes("Amount currently loaned out"))
    return "These funds are currently backing a loan. Try a smaller amount.";
  if (msg.includes("Not the borrower"))
    return "Only the original borrower can repay this loan.";
  if (msg.includes("Deadline not yet passed"))
    return "The loan deadline has not passed yet.";
  return "Transaction failed. Please try again.";
}
