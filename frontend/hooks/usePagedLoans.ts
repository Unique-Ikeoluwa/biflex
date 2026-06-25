"use client";

import { useState } from "react";
import { useReadContract } from "wagmi";
import { CONTRACT_ADDRESSES, LOAN_FACTORY_ABI } from "@/lib/contracts";
import { Loan } from "@/types";

export const PAGE_SIZE = 20;

/**
 * Paginated loan list using the on-chain getLoans(offset, limit) function.
 * Keeps RPC response sizes bounded regardless of total loan count.
 */
export function usePagedLoans() {
  const [page, setPage] = useState(0);

  const { data: loanCountRaw } = useReadContract({
    address:      CONTRACT_ADDRESSES.loanFactory,
    abi:          LOAN_FACTORY_ABI,
    functionName: "loanCount",
  });

  const totalLoans  = Number(loanCountRaw ?? 0n);
  const totalPages  = Math.max(1, Math.ceil(totalLoans / PAGE_SIZE));
  const safePage    = Math.min(page, totalPages - 1);

  const { data: pageRaw, refetch, isFetching } = useReadContract({
    address:      CONTRACT_ADDRESSES.loanFactory,
    abi:          LOAN_FACTORY_ABI,
    functionName: "getLoans",
    args:         [BigInt(safePage * PAGE_SIZE), BigInt(PAGE_SIZE)],
    query:        { enabled: totalLoans > 0 },
  });

  const loans: Loan[] = (pageRaw as Loan[] | undefined) ?? [];

  function prevPage() { setPage((p) => Math.max(0, p - 1)); }
  function nextPage() { setPage((p) => Math.min(totalPages - 1, p + 1)); }
  function goToPage(n: number) { setPage(Math.max(0, Math.min(totalPages - 1, n))); }

  return {
    loans,
    page: safePage,
    totalPages,
    totalLoans,
    hasPrev: safePage > 0,
    hasNext: safePage < totalPages - 1,
    prevPage,
    nextPage,
    goToPage,
    isFetching,
    refetch,
  };
}
