"use client";

import { useState, useMemo } from "react";
import {
  AlertTriangle,
  TrendingUp,
  Trophy,
  FileText,
  RefreshCw,
  Clock,
  ArrowRight,
  PieChart,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import {
  ReportInsightsSummary,
  ServiceProfitabilityItem,
} from "@/app/actions/reports";

interface ReportsInsightsSectionsProps {
  insightsSummary: ReportInsightsSummary;
  serviceProfitability: ServiceProfitabilityItem[];
  dateRange: string;
}

function formatCompactINR(val: number): string {
  if (val >= 100000) {
    return `₹${(val / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  }
  if (val >= 1000) {
    return `₹${Math.round(val / 1000)}K`;
  }
  return `₹${Math.round(val)}`;
}

export function ReportsInsightsSections({
  insightsSummary,
  serviceProfitability,
  dateRange,
}: ReportsInsightsSectionsProps) {
  const [showAllTop10, setShowAllTop10] = useState(false);
  const [demandTab, setDemandTab] = useState<"amount" | "revenue">("amount");

  const dateRangeLabel = useMemo(() => {
    switch (dateRange) {
      case "last-30-days":
        return "Last 30 days";
      case "this-month":
        return "This Month";
      case "last-month":
        return "Last Month";
      case "last-3-months":
        return "Last 3 Months";
      case "last-6-months":
        return "Last 6 Months";
      case "this-year":
        return "This Year";
      default:
        return "All Time";
    }
  }, [dateRange]);

  // Profit Breakdown from real serviceProfitability
  const profitBreakdown = useMemo(() => {
    const totals = serviceProfitability.reduce(
      (acc, r) => ({
        sales: acc.sales + r.invoicedAmount,
        profit: acc.profit + r.companyProfit,
        vendor: acc.vendor + r.vendorPayment,
        gstAndTax: acc.gstAndTax + r.gstAmount + r.taxAmount,
      }),
      { sales: 0, profit: 0, vendor: 0, gstAndTax: 0 }
    );
    const base = totals.sales > 0 ? totals.sales : 1;
    const profitClamped = Math.max(0, totals.profit);
    return {
      sales: totals.sales,
      items: [
        {
          label: "Company Benefit (Profit)",
          value: totals.profit,
          absValue: profitClamped,
          pct: totals.sales > 0 ? ((totals.profit / base) * 100).toFixed(1) : "0.0",
          color: "#0481A2",
        },
        {
          label: "Vendor Payments",
          value: totals.vendor,
          absValue: Math.max(0, totals.vendor),
          pct: totals.sales > 0 ? ((totals.vendor / base) * 100).toFixed(1) : "0.0",
          color: "#8CE2F7",
        },
        {
          label: "GST & Tax",
          value: totals.gstAndTax,
          absValue: Math.max(0, totals.gstAndTax),
          pct: totals.sales > 0 ? ((totals.gstAndTax / base) * 100).toFixed(1) : "0.0",
          color: "#F59E0B",
        },
      ],
    };
  }, [serviceProfitability]);

  // Donut geometry
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const totalAbs = profitBreakdown.items.reduce((s, i) => s + i.absValue, 0) || 1;
  let cumulativePct = 0;
  const donutSegments = profitBreakdown.items.map((item) => {
    const pct = item.absValue / totalAbs;
    const dash = pct * circumference;
    const offset = -cumulativePct * circumference;
    cumulativePct += pct;
    return {
      ...item,
      strokeDasharray: `${dash} ${circumference}`,
      strokeDashoffset: offset,
    };
  });

  // Bar chart scale
  const trend = insightsSummary.monthlyBenefitTrend || [];
  const maxTrendVal = Math.max(
    100000,
    ...trend.map((t) => Math.max(t.sales, t.benefit))
  );
  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((r) => Math.round(maxTrendVal * r));

  const problemRows = [
    {
      title: "Overdue Invoices",
      subtitle: `Invoices not yet paid (${formatINR(insightsSummary.problemAreas.overdueInvoicesAmount)})`,
      count: insightsSummary.problemAreas.overdueInvoicesCount,
      icon: FileText,
      iconBg: "bg-rose-50 text-rose-600 border-rose-100",
      badgeBg: "bg-rose-100/80 text-rose-700",
    },
    {
      title: "Overdue Renewals",
      subtitle: "Renewals past due date",
      count: insightsSummary.problemAreas.overdueRenewalsCount,
      icon: RefreshCw,
      iconBg: "bg-rose-50 text-rose-600 border-rose-100",
      badgeBg: "bg-rose-100/80 text-rose-700",
    },
    {
      title: "Delayed Services",
      subtitle: "Services past expected completion",
      count: insightsSummary.problemAreas.delayedServicesCount,
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600 border-amber-100",
      badgeBg: "bg-amber-100/80 text-amber-800",
    },
    {
      title: "Unresolved Follow-ups",
      subtitle: "Pending follow-ups (due today or earlier)",
      count: insightsSummary.problemAreas.unresolvedFollowupsCount,
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600 border-amber-100",
      badgeBg: "bg-amber-100/80 text-amber-800",
    },
  ];

  const allDemand =
    demandTab === "amount"
      ? insightsSummary.topServicesByDemand || []
      : insightsSummary.topServicesByProfit || [];
  const displayedDemand = showAllTop10 ? allDemand : allDemand.slice(0, 5);

  return (
    <div className="space-y-4">
      {/* Row 1: Monthly Company Benefit Trend (Left) + Profit Breakdown (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 1. Monthly Company Benefit Trend */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <TrendingUp size={16} className="text-[#0481A2] shrink-0" />
              <h3 className="font-bold text-sm text-[#1B3260]">
                Monthly Company Benefit Trend
              </h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0481A2]" />
                Sales (Revenue)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-[#7DD3E8]" />
                Benefit (Profit)
              </span>
            </div>
          </div>

          <div className="mt-4 flex gap-2 items-end h-48 pt-5">
            {/* Y-axis ticks */}
            <div className="flex flex-col justify-between h-full text-[10px] text-slate-400 font-number pr-1 pb-5 shrink-0">
              {yTicks.map((t, i) => (
                <span key={i}>{formatCompactINR(t)}</span>
              ))}
            </div>

            {/* Grouped Bars */}
            <div className="flex-1 grid grid-cols-5 gap-3 items-end h-full border-b border-slate-200 pb-5 relative">
              {trend.map((pt, idx) => {
                const salesH = Math.max(pt.sales > 0 ? 6 : 2, (pt.sales / maxTrendVal) * 100);
                const benefitH = Math.max(pt.benefit > 0 ? 6 : 2, (pt.benefit / maxTrendVal) * 100);
                return (
                  <div key={idx} className="flex flex-col items-center justify-end h-full relative">
                    <div className="w-full flex items-end justify-center gap-1.5 h-full">
                      <div className="flex flex-col items-center justify-end h-full w-6 sm:w-7">
                        {pt.sales > 0 && (
                          <span className="text-[10px] font-bold text-slate-700 mb-0.5 font-number whitespace-nowrap">
                            {formatCompactINR(pt.sales)}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-[#036985] to-[#0481A2] transition-all"
                          style={{ height: `${Math.min(100, salesH)}%` }}
                          title={`Sales: ${formatINR(pt.sales)}`}
                        />
                      </div>
                      <div className="flex flex-col items-center justify-end h-full w-6 sm:w-7">
                        {pt.benefit > 0 && (
                          <span className="text-[10px] font-bold text-slate-600 mb-0.5 font-number whitespace-nowrap">
                            {formatCompactINR(pt.benefit)}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-md bg-[#7DD3E8] transition-all"
                          style={{ height: `${Math.min(100, benefitH)}%` }}
                          title={`Benefit: ${formatINR(pt.benefit)}`}
                        />
                      </div>
                    </div>
                    <span className="absolute -bottom-5 text-[10px] font-medium text-slate-500 whitespace-nowrap">
                      {pt.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 2. Profit Breakdown */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <PieChart size={16} className="text-emerald-600 shrink-0" />
            <h3 className="font-bold text-sm text-[#1B3260]">
              {dateRangeLabel} Profit Breakdown
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto py-3">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
                <circle
                  cx="65"
                  cy="65"
                  r={radius}
                  fill="transparent"
                  stroke="#F1F5F9"
                  strokeWidth="16"
                />
                {profitBreakdown.sales > 0 &&
                  donutSegments.map((seg, idx) => (
                    <circle
                      key={idx}
                      cx="65"
                      cy="65"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                    />
                  ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
                <span className="text-sm font-extrabold text-slate-900 font-number leading-tight">
                  {formatINR(profitBreakdown.sales)}
                </span>
                <span className="text-[10px] font-semibold text-slate-500">Sales</span>
              </div>
            </div>

            <div className="space-y-3 flex-1 min-w-0 w-full">
              {profitBreakdown.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-600 font-medium truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-number">
                    <span className="font-bold text-slate-900">{formatINR(item.value)}</span>
                    <span className="text-[11px] text-slate-400">({item.pct}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Key Problem Areas (Left) + Top 10 Services by Client Demand (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 3. Key Problem Areas */}
        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <AlertTriangle size={17} className="text-rose-500 shrink-0" />
            <h3 className="font-bold text-sm text-[#1B3260]">
              Key Problem Areas{" "}
              <span className="font-normal text-slate-500">({dateRangeLabel})</span>
            </h3>
          </div>

          <div className="divide-y divide-slate-100 mt-1 flex-1 flex flex-col justify-around">
            {problemRows.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${item.iconBg}`}
                    >
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <span
                    className={`min-w-[34px] text-center px-2 py-1 rounded-lg text-xs font-extrabold font-number shrink-0 ${item.badgeBg}`}
                  >
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Top 10 Services by Client Demand (Tab Switch: By Amount / By Revenue Profit) */}
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Trophy size={17} className="text-[#0481A2]" />
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Top 10 Services by Client Demand{" "}
                  <span className="font-normal text-slate-500">({dateRangeLabel})</span>
                </h3>
              </div>

              <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setDemandTab("amount")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    demandTab === "amount"
                      ? "bg-[#0481A2] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  By Amount
                </button>
                <button
                  type="button"
                  onClick={() => setDemandTab("revenue")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    demandTab === "revenue"
                      ? "bg-[#0481A2] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  By Revenue (Profit)
                </button>
              </div>
            </div>

            {allDemand.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllTop10((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0481A2] hover:text-[#036c88] cursor-pointer transition-colors"
              >
                <span>{showAllTop10 ? "Show Top 5" : "View Top 10"}</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-slate-600 font-semibold text-[11px] border-b border-slate-100">
                  <th className="py-2.5 px-4 text-left w-10">#</th>
                  <th className="py-2.5 px-3 text-left">Service</th>
                  <th className="py-2.5 px-3 text-center">Clients</th>
                  <th className="py-2.5 px-3 text-right">
                    {demandTab === "amount" ? "Amount (₹)" : "Revenue / Profit (₹)"}
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    {demandTab === "amount" ? "% of Sales" : "% of Profit"}
                  </th>
                  <th className="py-2.5 px-4 text-left w-40">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedDemand.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No service demand records found.
                    </td>
                  </tr>
                ) : (
                  displayedDemand.map((svc, idx) => {
                    const val = demandTab === "amount" ? svc.revenue : svc.profit;
                    const pct = demandTab === "amount" ? svc.pctOfSales : svc.pctOfProfit;
                    return (
                      <tr key={svc.serviceName} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-4 font-number text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{svc.serviceName}</td>
                        <td className="py-2.5 px-3 text-center font-number font-semibold text-slate-700">
                          {svc.clientsCount}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-number font-semibold ${
                            demandTab === "revenue" ? "text-emerald-700" : "text-slate-900"
                          }`}
                        >
                          {val.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 px-3 text-right font-number font-bold text-slate-800">
                          {pct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                demandTab === "revenue"
                                  ? "bg-gradient-to-r from-emerald-600 to-teal-500"
                                  : "bg-gradient-to-r from-[#0481A2] to-[#0ea5e9]"
                              }`}
                              style={{ width: `${Math.min(100, Math.max(pct > 0 ? 4 : 0, pct))}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
