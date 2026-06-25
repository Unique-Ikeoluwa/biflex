// Contract addresses — populated automatically by scripts/deploy.ts into .env.local
export const CONTRACT_ADDRESSES = {
  lenderPool:       (process.env.NEXT_PUBLIC_LENDER_POOL_ADDRESS       ?? "0x") as `0x${string}`,
  loanFactory:      (process.env.NEXT_PUBLIC_LOAN_FACTORY_ADDRESS      ?? "0x") as `0x${string}`,
  repaymentManager: (process.env.NEXT_PUBLIC_REPAYMENT_MANAGER_ADDRESS ?? "0x") as `0x${string}`,
} as const;

// ── ABIs ─────────────────────────────────────────────────────────────────────

export const LENDER_POOL_ABI = [
  // Write
  { name: "deposit",       type: "function", stateMutability: "payable",     inputs: [],                                        outputs: [] },
  { name: "withdraw",      type: "function", stateMutability: "nonpayable",  inputs: [{ name: "amount", type: "uint256" }],     outputs: [] },
  { name: "claimRewards",  type: "function", stateMutability: "nonpayable",  inputs: [],                                        outputs: [] },
  // Read
  { name: "depositedAmount",   type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalDeposited",    type: "function", stateMutability: "view", inputs: [],                              outputs: [{ name: "", type: "uint256" }] },
  { name: "totalLoaned",       type: "function", stateMutability: "view", inputs: [],                              outputs: [{ name: "", type: "uint256" }] },
  { name: "availableLiquidity",type: "function", stateMutability: "view", inputs: [],                              outputs: [{ name: "", type: "uint256" }] },
  { name: "pendingReward",     type: "function", stateMutability: "view", inputs: [{ name: "lender", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  {
    name: "getPoolStats",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "_totalDeposited", type: "uint256" },
      { name: "_totalLoaned",    type: "uint256" },
      { name: "_available",      type: "uint256" },
      { name: "_totalInterest",  type: "uint256" },
    ],
  },
  // Events
  { name: "Deposited",     type: "event", inputs: [{ name: "lender", type: "address", indexed: true }, { name: "amount", type: "uint256" }] },
  { name: "Withdrawn",     type: "event", inputs: [{ name: "lender", type: "address", indexed: true }, { name: "amount", type: "uint256" }] },
  { name: "RewardsClaimed",type: "event", inputs: [{ name: "lender", type: "address", indexed: true }, { name: "amount", type: "uint256" }] },
] as const;

// Shared Loan struct components (used in both getLoan and getAllLoans outputs)
const LOAN_COMPONENTS = [
  { name: "id",             type: "uint256" },
  { name: "borrower",      type: "address" },
  { name: "principal",     type: "uint256" },
  { name: "collateral",    type: "uint256" },
  { name: "apr",           type: "uint256" },
  { name: "totalRepayable",type: "uint256" },
  { name: "amountRepaid",  type: "uint256" },
  { name: "startTime",     type: "uint256" },
  { name: "deadline",      type: "uint256" },
  { name: "status",        type: "uint8"   },
  { name: "escrow",        type: "address" },
  { name: "creditScore",   type: "uint256" },
] as const;

export const LOAN_FACTORY_ABI = [
  // Write
  { name: "requestLoan", type: "function", stateMutability: "payable", inputs: [{ name: "principal", type: "uint256" }, { name: "duration", type: "uint256" }], outputs: [] },
  // Read
  {
    name: "getLoan",
    type: "function",
    stateMutability: "view",
    inputs:  [{ name: "loanId", type: "uint256" }],
    outputs: [{ name: "", type: "tuple", components: LOAN_COMPONENTS }],
  },
  {
    name: "getAllLoans",
    type: "function",
    stateMutability: "view",
    inputs:  [],
    outputs: [{ name: "loans", type: "tuple[]", components: LOAN_COMPONENTS }],
  },
  {
    name: "getLoans",
    type: "function",
    stateMutability: "view",
    inputs:  [{ name: "offset", type: "uint256" }, { name: "limit", type: "uint256" }],
    outputs: [{ name: "loans", type: "tuple[]", components: LOAN_COMPONENTS }],
  },
  {
    name: "getBorrowerLoans",
    type: "function",
    stateMutability: "view",
    inputs:  [{ name: "borrower", type: "address" }],
    outputs: [{ name: "", type: "uint256[]" }],
  },
  {
    name: "getBorrowerProfile",
    type: "function",
    stateMutability: "view",
    inputs:  [{ name: "borrower", type: "address" }],
    outputs: [{ name: "", type: "tuple", components: [
      { name: "totalLoans",     type: "uint256" },
      { name: "repaidLoans",    type: "uint256" },
      { name: "defaultedLoans", type: "uint256" },
    ] }],
  },
  {
    name: "getScorePreview",
    type: "function",
    stateMutability: "view",
    inputs:  [{ name: "borrower", type: "address" }, { name: "collateral", type: "uint256" }, { name: "principal", type: "uint256" }],
    outputs: [{ name: "score", type: "uint256" }, { name: "apr", type: "uint256" }],
  },
  {
    name: "computeCreditScore",
    type: "function",
    stateMutability: "view",
    inputs:  [{ name: "borrower", type: "address" }, { name: "collateral", type: "uint256" }, { name: "principal", type: "uint256" }],
    outputs: [{ name: "score", type: "uint256" }],
  },
  { name: "scoreToAPR",  type: "function", stateMutability: "pure", inputs: [{ name: "score", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "loanCount",   type: "function", stateMutability: "view", inputs: [],                                   outputs: [{ name: "", type: "uint256" }] },
  // Events
  { name: "LoanCreated",  type: "event", inputs: [
    { name: "loanId",      type: "uint256", indexed: true  },
    { name: "borrower",    type: "address", indexed: true  },
    { name: "principal",   type: "uint256", indexed: false },
    { name: "apr",         type: "uint256", indexed: false },
    { name: "creditScore", type: "uint256", indexed: false },
    { name: "deadline",    type: "uint256", indexed: false },
  ]},
  { name: "LoanRepaid",   type: "event", inputs: [{ name: "loanId", type: "uint256", indexed: true }, { name: "borrower", type: "address", indexed: true }] },
  { name: "LoanDefaulted",type: "event", inputs: [{ name: "loanId", type: "uint256", indexed: true }, { name: "borrower", type: "address", indexed: true }] },
] as const;

export const REPAYMENT_MANAGER_ABI = [
  // Write
  { name: "repay",     type: "function", stateMutability: "payable",    inputs: [{ name: "loanId", type: "uint256" }], outputs: [] },
  { name: "liquidate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "loanId", type: "uint256" }], outputs: [] },
  // Read
  { name: "remaining",        type: "function", stateMutability: "view", inputs: [{ name: "loanId", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  // Events
  { name: "PaymentReceived",  type: "event", inputs: [
    { name: "loanId",    type: "uint256", indexed: true  },
    { name: "borrower",  type: "address", indexed: true  },
    { name: "amount",    type: "uint256", indexed: false },
    { name: "remaining", type: "uint256", indexed: false },
  ]},
  { name: "LoanFullyRepaid",  type: "event", inputs: [
    { name: "loanId",        type: "uint256", indexed: true  },
    { name: "borrower",      type: "address", indexed: true  },
    { name: "totalRepayable",type: "uint256", indexed: false },
  ]},
  { name: "LoanLiquidated",   type: "event", inputs: [
    { name: "loanId",    type: "uint256", indexed: true  },
    { name: "liquidator",type: "address", indexed: true  },
    { name: "borrower",  type: "address", indexed: false },
  ]},
] as const;
