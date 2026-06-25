"use client";

import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
} from "wagmi";
import { parseEther } from "viem";
import { CONTRACT_ADDRESSES, LENDER_POOL_ABI } from "@/lib/contracts";
import { PoolStats } from "@/types";

export function useLenderPool() {
  const { address } = useAccount();
  const poolAddr = CONTRACT_ADDRESSES.lenderPool;

  // ── Stats ──────────────────────────────────────────────────────────────────

  const { data: statsRaw, refetch: refetchStats } = useReadContract({
    address: poolAddr,
    abi:     LENDER_POOL_ABI,
    functionName: "getPoolStats",
  });

  const stats: PoolStats | undefined = statsRaw
    ? {
        totalDeposited: statsRaw[0],
        totalLoaned:    statsRaw[1],
        available:      statsRaw[2],
        totalInterest:  statsRaw[3],
      }
    : undefined;

  // ── Per-lender ─────────────────────────────────────────────────────────────

  const { data: myDeposit, refetch: refetchDeposit } = useReadContract({
    address:      poolAddr,
    abi:          LENDER_POOL_ABI,
    functionName: "depositedAmount",
    args:         [address!],
    query:        { enabled: !!address },
  });

  const { data: myRewards, refetch: refetchRewards } = useReadContract({
    address:      poolAddr,
    abi:          LENDER_POOL_ABI,
    functionName: "pendingReward",
    args:         [address!],
    query:        { enabled: !!address },
  });

  // ── Write: deposit ─────────────────────────────────────────────────────────

  const { writeContract: writeDeposit, data: depositTxHash, isPending: isDepositing } =
    useWriteContract();

  const { isLoading: isDepositConfirming, isSuccess: isDepositSuccess } =
    useWaitForTransactionReceipt({ hash: depositTxHash });

  function deposit(ethAmount: string) {
    writeDeposit({
      address:      poolAddr,
      abi:          LENDER_POOL_ABI,
      functionName: "deposit",
      value:        parseEther(ethAmount),
    });
  }

  // ── Write: withdraw ────────────────────────────────────────────────────────

  const { writeContract: writeWithdraw, data: withdrawTxHash, isPending: isWithdrawing } =
    useWriteContract();

  const { isLoading: isWithdrawConfirming, isSuccess: isWithdrawSuccess } =
    useWaitForTransactionReceipt({ hash: withdrawTxHash });

  function withdraw(ethAmount: string) {
    writeWithdraw({
      address:      poolAddr,
      abi:          LENDER_POOL_ABI,
      functionName: "withdraw",
      args:         [parseEther(ethAmount)],
    });
  }

  // ── Write: claimRewards ────────────────────────────────────────────────────

  const { writeContract: writeClaim, data: claimTxHash, isPending: isClaiming } =
    useWriteContract();

  const { isLoading: isClaimConfirming, isSuccess: isClaimSuccess } =
    useWaitForTransactionReceipt({ hash: claimTxHash });

  function claimRewards() {
    writeClaim({
      address:      poolAddr,
      abi:          LENDER_POOL_ABI,
      functionName: "claimRewards",
    });
  }

  // ── Refetch helper (call after tx success) ────────────────────────────────

  function refetch() {
    refetchStats();
    refetchDeposit();
    refetchRewards();
  }

  return {
    stats,
    myDeposit:  myDeposit  ?? 0n,
    myRewards:  myRewards  ?? 0n,
    // Deposit
    deposit,
    isDepositing:        isDepositing || isDepositConfirming,
    isDepositSuccess,
    // Withdraw
    withdraw,
    isWithdrawing:       isWithdrawing || isWithdrawConfirming,
    isWithdrawSuccess,
    // Claim
    claimRewards,
    isClaiming:          isClaiming || isClaimConfirming,
    isClaimSuccess,
    // Misc
    refetch,
  };
}
