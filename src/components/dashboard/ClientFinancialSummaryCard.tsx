"use client";

import Link from "next/link";
import { ArrowRight, IndianRupee, ShieldCheck, AlertCircle, Building2, User } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { ClientFinancialItem } from "@/app/actions/dashboard";

interface ClientFinancialSummaryCardProps {
  clients?: ClientFinancialItem[];
  totalAmount?: number;
  totalCollected?: number;
  paymentsReceived?: number;
  totalOutstanding?: number;
  paymentDue?: number;
  userRole?: string;
}

export function ClientFinancialSummaryCard({
  clients = [],
  totalAmount = 0,
  totalCollected = 0,
  paymentsReceived,
  totalOutstanding = 0,
  paymentDue = 0,
  userRole = "Administrator",
}: ClientFinancialSummaryCardProps) {
  const receivedAmount = paymentsReceived ?? totalCollected;
  const effectiveTotalAmount =
    totalAmount > 0
      ? totalAmount
      : clients.length > 0
      ? clients.reduce((sum, c) => sum + (c.totalInvoiced || c.totalContractValue || 0), 0)
      : receivedAmount + paymentDue;

  const getBadgeStyle = (status: ClientFinancialItem["paymentStatus"]) => {
    switch (status) {
      case "Paid":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Partially Paid":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "Unpaid":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "New Client":
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <IndianRupee size={15} />
              </div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Client Received &amp; Balance Summary
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {userRole === "Administrator"
                ? "Live reconciliation of payments collected and balance receivable per client"
                : "Financial summary for your assigned clients and service engagements"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/payments"
              className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] flex items-center gap-1"
            >
              <span>View Payments</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Aggregated Quick Metrics Row: Total Amount, Payment Received, Payment Due */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 py-3">
          <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200/80">
            <span className="text-[11px] font-semibold text-purple-800 block">Total Amount</span>
            <span className="text-base sm:text-lg font-black text-purple-950 block mt-0.5">
              {formatINR(effectiveTotalAmount)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-800 block">Payment Received</span>
            <span className="text-base sm:text-lg font-black text-emerald-950 block mt-0.5">
              {formatINR(receivedAmount)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-800 block">Payment Due</span>
            <span className="text-base sm:text-lg font-black text-amber-950 block mt-0.5">
              {formatINR(paymentDue)}
            </span>
          </div>
        </div>

        {/* Client Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-y border-slate-200 text-slate-500 font-semibold text-[10.5px] uppercase">
                <th className="py-2.5 px-3">Client / Company</th>
                <th className="py-2.5 px-2">Assigned Rep</th>
                <th className="py-2.5 px-2">Services</th>
                <th className="py-2.5 px-2 text-right">Total Amount</th>
                <th className="py-2.5 px-2 text-right">Payment Received</th>
                <th className="py-2.5 px-2 text-right">Payment Due</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No client records found.
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.clientId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3 min-w-0">
                      <Link
                        href={`/clients/${c.clientId}?tab=services`}
                        className="font-bold text-slate-900 hover:text-[#0481A2] hover:underline block truncate max-w-[170px]"
                      >
                        {c.companyName}
                      </Link>
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <User size={11} className="text-slate-400" />
                        <span>{c.assignedSalespersonName}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-slate-500 truncate max-w-[140px]" title={c.servicesPurchased}>
                      {c.servicesPurchased}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700 font-medium whitespace-nowrap">
                      {formatINR(c.totalInvoiced)}
                    </td>
                    <td className="py-2.5 px-2 text-right text-emerald-700 font-bold whitespace-nowrap">
                      {formatINR(c.totalReceived)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold whitespace-nowrap">
                      <span className={c.balanceDue > 0 ? "text-rose-700" : "text-slate-500"}>
                        {formatINR(c.balanceDue)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${getBadgeStyle(
                          c.paymentStatus
                        )}`}
                      >
                        {c.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
