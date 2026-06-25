"use client";

import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from "wagmi";
import { CONTRACT_ADDRESSES, REPAYMENT_MANAGER_ABI } from "@/lib/contracts";

export function useRepaymentManager() {
  const rmAddr = CONTRACT_ADDRESSES.repaymentManager;

  // ── Write: repay ───────────────────────────────────────────────────────────

  const {
    writeContract: writeRepay,
    data:          repayTxHash,
    isPending:     isRepaying,
    error:         repayError,
  } = useWriteContract();

  const { isLoading: isRepayConfirming, isSuccess: isRepaySuccess } =
    useWaitForTransactionReceipt({ hash: repayTxHash });

  function repay(loanId: bigint, valueWei: bigint) {
    writeRepay({
      address:      rmAddr,
      abi:          REPAYMENT_MANAGER_ABI,
      functionName: "repay",
      args:         [loanId],
      value:        valueWei,
    });
  }

  // ── Write: liquidate ───────────────────────────────────────────────────────

  const {
    writeContract: writeLiquidate,
    data:          liquidateTxHash,
    isPending:     isLiquidating,
    error:         liquidateError,
  } = useWriteContract();

  const { isLoading: isLiquidateConfirming, isSuccess: isLiquidateSuccess } =
    useWaitForTransactionReceipt({ hash: liquidateTxHash });

  function liquidate(loanId: bigint) {
    writeLiquidate({
      address:      rmAddr,
      abi:          REPAYMENT_MANAGER_ABI,
      functionName: "liquidate",
      args:         [loanId],
    });
  }

  // ── Read: remaining ────────────────────────────────────────────────────────

  function useRemaining(loanId: bigint | undefined) {
    return useReadContract({
      address:      rmAddr,
      abi:          REPAYMENT_MANAGER_ABI,
      functionName: "remaining",
      args:         loanId !== undefined ? [loanId] : undefined,
      query:        { enabled: loanId !== undefined },
    });
  }

  return {
    repay,
    isRepaying:          isRepaying || isRepayConfirming,
    isRepaySuccess,
    repayError,

    liquidate,
    isLiquidating:       isLiquidating || isLiquidateConfirming,
    isLiquidateSuccess,
    liquidateError,

    useRemaining,
  };
}
