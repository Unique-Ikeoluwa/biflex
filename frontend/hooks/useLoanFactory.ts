"use client";

import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
} from "wagmi";
import { parseEther } from "viem";
import { CONTRACT_ADDRESSES, LOAN_FACTORY_ABI } from "@/lib/contracts";
import { Loan, BorrowerProfile } from "@/types";

export function useLoanFactory() {
  const { address } = useAccount();
  const factoryAddr = CONTRACT_ADDRESSES.loanFactory;

  // ── Global loan list ───────────────────────────────────────────────────────

  const { data: allLoansRaw, refetch: refetchAll } = useReadContract({
    address:      factoryAddr,
    abi:          LOAN_FACTORY_ABI,
    functionName: "getAllLoans",
  });

  const allLoans: Loan[] = (allLoansRaw as Loan[] | undefined) ?? [];

  const { data: loanCount } = useReadContract({
    address:      factoryAddr,
    abi:          LOAN_FACTORY_ABI,
    functionName: "loanCount",
  });

  // ── Per-borrower data ──────────────────────────────────────────────────────

  const { data: borrowerLoanIds, refetch: refetchBorrowerIds } = useReadContract({
    address:      factoryAddr,
    abi:          LOAN_FACTORY_ABI,
    functionName: "getBorrowerLoans",
    args:         [address!],
    query:        { enabled: !!address },
  });

  const { data: borrowerProfileRaw, refetch: refetchProfile } = useReadContract({
    address:      factoryAddr,
    abi:          LOAN_FACTORY_ABI,
    functionName: "getBorrowerProfile",
    args:         [address!],
    query:        { enabled: !!address },
  });

  const borrowerProfile: BorrowerProfile | undefined = borrowerProfileRaw as BorrowerProfile | undefined;

  // Filter allLoans to only this borrower's loans
  const myLoans: Loan[] = allLoans.filter(
    (l) => address && l.borrower.toLowerCase() === address.toLowerCase()
  );

  // ── Score preview (reactive to inputs) ────────────────────────────────────

  function useScorePreview(collateralEth: string, principalEth: string) {
    const enabled =
      !!address &&
      !!collateralEth &&
      !!principalEth &&
      Number(collateralEth) > 0 &&
      Number(principalEth) > 0;

    return useReadContract({
      address:      factoryAddr,
      abi:          LOAN_FACTORY_ABI,
      functionName: "getScorePreview",
      args:         enabled
        ? [address!, parseEther(collateralEth), parseEther(principalEth)]
        : undefined,
      query: { enabled },
    });
  }

  // ── Write: requestLoan ─────────────────────────────────────────────────────

  const {
    writeContract: writeRequest,
    data:          requestTxHash,
    isPending:     isRequesting,
    error:         requestError,
  } = useWriteContract();

  const { isLoading: isRequestConfirming, isSuccess: isRequestSuccess } =
    useWaitForTransactionReceipt({ hash: requestTxHash });

  function requestLoan(principalEth: string, durationSeconds: number, collateralEth: string) {
    writeRequest({
      address:      factoryAddr,
      abi:          LOAN_FACTORY_ABI,
      functionName: "requestLoan",
      args:         [parseEther(principalEth), BigInt(durationSeconds)],
      value:        parseEther(collateralEth),
    });
  }

  function refetch() {
    refetchAll();
    refetchBorrowerIds();
    refetchProfile();
  }

  return {
    allLoans,
    myLoans,
    loanCount:      loanCount ?? 0n,
    borrowerLoanIds: borrowerLoanIds ?? [],
    borrowerProfile,
    // Score
    useScorePreview,
    // Request loan
    requestLoan,
    isRequesting:        isRequesting || isRequestConfirming,
    isRequestSuccess,
    requestError,
    // Refetch
    refetch,
  };
}
