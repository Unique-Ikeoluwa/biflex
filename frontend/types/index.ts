export enum LoanStatus {
  Active    = 0,
  Repaid    = 1,
  Defaulted = 2,
}

export interface Loan {
  id:             bigint;
  borrower:       `0x${string}`;
  principal:      bigint;
  collateral:     bigint;
  apr:            bigint;   // basis points
  totalRepayable: bigint;
  amountRepaid:   bigint;
  startTime:      bigint;
  deadline:       bigint;
  status:         LoanStatus;
  escrow:         `0x${string}`;
  creditScore:    bigint;
}

export interface BorrowerProfile {
  totalLoans:     bigint;
  repaidLoans:    bigint;
  defaultedLoans: bigint;
}

export interface PoolStats {
  totalDeposited: bigint;
  totalLoaned:    bigint;
  available:      bigint;
  totalInterest:  bigint;
}

export type RiskTier = "low" | "medium" | "high";

export function getRiskTier(score: bigint | number): RiskTier {
  const s = typeof score === "bigint" ? Number(score) : score;
  if (s >= 80) return "low";
  if (s >= 50) return "medium";
  return "high";
}

export function aprFromScore(score: bigint | number): number {
  const s = typeof score === "bigint" ? Number(score) : score;
  if (s >= 80) return 5;
  if (s >= 50) return 12;
  return 22;
}
