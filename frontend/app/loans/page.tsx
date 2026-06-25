"use client";

import { useState } from "react";
import { AlertTriangle, Inbox, ChevronLeft, ChevronRight } from "lucide-react";
import { usePagedLoans, PAGE_SIZE } from "@/hooks/usePagedLoans";
import { useRepaymentManager } from "@/hooks/useRepaymentManager";
import { LoanCard } from "@/components/LoanCard";
import { Loan, LoanStatus } from "@/types";
import { isOverdue } from "@/lib/utils";

type Filter = "all" | "active" | "repaid" | "defaulted" | "overdue";

export default function LoansPage() {
  const {
    loans,
    page,
    totalPages,
    totalLoans,
    hasPrev,
    hasNext,
    prevPage,
    nextPage,
    isFetching,
    refetch,
  } = usePagedLoans();

  const { liquidate, isLiquidating, isLiquidateSuccess } = useRepaymentManager();
  const [filter, setFilter] = useState<Filter>("all");

  if (isLiquidateSuccess) refetch();

  // Counts and filtering are applied to the loaded page.
  const filtered = loans.filter((loan) => {
    switch (filter) {
      case "active":    return loan.status === LoanStatus.Active && !isOverdue(loan.deadline);
      case "overdue":   return loan.status === LoanStatus.Active && isOverdue(loan.deadline);
      case "repaid":    return loan.status === LoanStatus.Repaid;
      case "defaulted": return loan.status === LoanStatus.Defaulted;
      default:          return true;
    }
  });

  const counts = {
    all:       loans.length,
    active:    loans.filter((l) => l.status === LoanStatus.Active && !isOverdue(l.deadline)).length,
    overdue:   loans.filter((l) => l.status === LoanStatus.Active && isOverdue(l.deadline)).length,
    repaid:    loans.filter((l) => l.status === LoanStatus.Repaid).length,
    defaulted: loans.filter((l) => l.status === LoanStatus.Defaulted).length,
  };

  const FILTERS: { key: Filter; label: string; count: number }[] = [
    { key: "all",       label: "All",       count: counts.all       },
    { key: "active",    label: "Active",    count: counts.active    },
    { key: "overdue",   label: "Overdue",   count: counts.overdue   },
    { key: "repaid",    label: "Repaid",    count: counts.repaid    },
    { key: "defaulted", label: "Defaulted", count: counts.defaulted },
  ];

  const startIdx = page * PAGE_SIZE + 1;
  const endIdx   = page * PAGE_SIZE + loans.length;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">All Loans</h1>
          <p className="text-sm md:text-base text-gray-400">
            {totalLoans} loan{totalLoans !== 1 ? "s" : ""} on-chain — fully transparent and auditable.
          </p>
        </div>

        {/* Page indicator */}
        {totalPages > 1 && (
          <p className="text-sm text-gray-500 mt-1">
            Showing {startIdx}–{endIdx} of {totalLoans}
          </p>
        )}
      </div>

      {/* Overdue callout */}
      {counts.overdue > 0 && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-rose-400 mt-0.5 shrink-0" />
          <div className="text-sm">
            <span className="font-semibold text-rose-300">
              {counts.overdue} loan{counts.overdue > 1 ? "s are" : " is"} overdue on this page.
            </span>{" "}
            <span className="text-gray-400">
              Anyone can trigger liquidation — the borrower&apos;s collateral will be sent to the lending pool.
            </span>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(({ key, label, count }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              filter === key
                ? "bg-brand border-brand text-white"
                : "border-white/15 text-gray-400 hover:text-white hover:border-white/30"
            }`}
          >
            {label}
            <span className={`rounded-full px-1.5 py-0.5 text-xs ${filter === key ? "bg-white/20" : "bg-white/8"}`}>
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* Loan grid */}
      {isFetching ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Inbox className="h-10 w-10 text-gray-600 mb-3" />
          <div className="text-gray-400">No loans match this filter.</div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((loan: Loan) => (
            <LoanCard
              key={loan.id.toString()}
              loan={loan}
              showBorrower
              onLiquidate={(l) => liquidate(l.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={prevPage}
            disabled={!hasPrev}
            className="flex items-center gap-1 px-4 py-2 rounded-lg border border-white/15 text-sm text-gray-400 hover:text-white hover:border-white/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="text-sm text-gray-500">
            Page {page + 1} / {totalPages}
          </span>
          <button
            onClick={nextPage}
            disabled={!hasNext}
            className="flex items-center gap-1 px-4 py-2 rounded-lg border border-white/15 text-sm text-gray-400 hover:text-white hover:border-white/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {isLiquidating && (
        <div className="fixed bottom-4 right-4 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
          Liquidating… please wait
        </div>
      )}
    </div>
  );
}
