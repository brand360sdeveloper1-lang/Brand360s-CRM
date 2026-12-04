"use client";

import { useState, useTransition } from "react";
import { formatINR } from "@/lib/utils";
import { SalespersonDashboardInsight } from "@/app/actions/dashboard";
import { updateSalespersonIncentiveAction } from "@/app/actions/sales-incentives";
import { useToast } from "@/components/common/ToastProvider";
import {
  Award,
  CheckCircle2,
  TrendingUp,
  Save,
  Loader2,
  Lock,
  Percent,
} from "lucide-react";

interface SalespersonPerformanceSectionProps {
  insights: SalespersonDashboardInsight[];
  userRole: string;
  onIncentiveSaved?: () => void;
}

function getIncentiveTier(pct: number): { label: string; badgeClass: string } {
  if (pct >= 10) {
    return {
      label: "10%+ (Top Tier)",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (pct >= 5) {
    return {
      label: "5% – 10% (Growth Tier)",
      badgeClass: "bg-sky-50 text-[#0481A2] border-sky-200",
    };
  }
  if (pct > 0) {
    return {
      label: "0% – 5% (Base Tier)",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    label: "0% (Not Set)",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  };
}

export function SalespersonPerformanceSection({
  insights,
  userRole,
  onIncentiveSaved,
}: SalespersonPerformanceSectionProps) {
  const isAdmin = userRole.toLowerCase() === "admin" || userRole.toLowerCase() === "administrator";
  const { success: toastSuccess, error: toastError } = useToast();
  const [isPending, startTransition] = useTransition();

  // Draft incentive % values keyed by serviceId
  const [draftPctByService, setDraftPctByService] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    insights.forEach((sp) => {
      sp.completedServicesList.forEach((svc) => {
        map[svc.serviceId] = String(svc.incentivePct);
      });
    });
    return map;
  });

  const [savingServiceId, setSavingServiceId] = useState<string | null>(null);

  if (!insights || insights.length === 0) {
    return null;
  }

  const allCompletedRows = insights.flatMap((sp) =>
    sp.completedServicesList.map((svc) => ({
      ...svc,
      salespersonId: sp.id,
      salespersonName: sp.name,
    }))
  );

  const handlePctChange = (serviceId: string, val: string) => {
    setDraftPctByService((prev) => ({ ...prev, [serviceId]: val }));
  };

  const handleSaveServiceIncentive = (
    employeeId: string,
    serviceId: string,
    serviceName: string
  ) => {
    const raw = draftPctByService[serviceId];
    const parsed = Number(raw);
    if (isNaN(parsed) || parsed < 0 || parsed > 100) {
      toastError("Invalid Percentage", "Enter an incentive percentage between 0 and 100.");
      return;
    }

    setSavingServiceId(serviceId);
    startTransition(async () => {
      const res = await updateSalespersonIncentiveAction({
        employeeId,
        serviceId,
        incentivePct: parsed,
      });
      setSavingServiceId(null);
      if (res.error) {
        toastError("Update Failed", res.error);
        return;
      }
      toastSuccess(
        "Incentive Updated",
        `${serviceName} incentive set to ${res.incentivePct}% and synced to salesperson page.`
      );
      if (onIncentiveSaved) {
        onIncentiveSaved();
      }
    });
  };

  const totalCompletedValue = allCompletedRows.reduce((s, r) => s + r.serviceAmount, 0);
  const totalIncentiveValue = allCompletedRows.reduce((s, r) => {
    const pct =
      draftPctByService[r.serviceId] !== undefined && !isNaN(Number(draftPctByService[r.serviceId]))
        ? Math.max(0, Math.min(100, Number(draftPctByService[r.serviceId])))
        : r.incentivePct;
    return s + Math.round((r.serviceAmount * pct) / 100);
  }, 0);

  return (
    <div className="space-y-4">
      {/* 1. CEO ONLY: Completed Services & Editable Incentives Report */}
      {isAdmin && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center shrink-0">
                <Award size={16} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Salesperson Completed Services &amp; Incentives
                </h3>
                <p className="text-xs text-slate-500">
                  Edit incentive percentage (%) for each completed service (CEO only) &mdash; automatically converts to &#8377; and updates the salesperson&apos;s page
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#243E76]/10 text-[#243E76] border border-[#243E76]/20 self-start sm:self-auto">
              <Percent size={11} />
              CEO Editable
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                  <th className="py-2.5 px-4 text-left">Salesperson</th>
                  <th className="py-2.5 px-3 text-left">Client</th>
                  <th className="py-2.5 px-3 text-left">Completed Service</th>
                  <th className="py-2.5 px-3 text-left">Completed On</th>
                  <th className="py-2.5 px-3 text-right">Service Amount (&#8377;)</th>
                  <th className="py-2.5 px-3 text-center">Incentives (%)</th>
                  <th className="py-2.5 px-3 text-right">Incentive Amount (&#8377;)</th>
                  <th className="py-2.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allCompletedRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-400">
                      No completed services recorded yet.
                    </td>
                  </tr>
                ) : (
                  allCompletedRows.map((row) => {
                    const draftStr =
                      draftPctByService[row.serviceId] !== undefined
                        ? draftPctByService[row.serviceId]
                        : String(row.incentivePct);
                    const livePct = isNaN(Number(draftStr))
                      ? row.incentivePct
                      : Math.max(0, Math.min(100, Number(draftStr)));
                    const liveAmount = Math.round((row.serviceAmount * livePct) / 100);
                    const isSaving = savingServiceId === row.serviceId && isPending;
                    const isDirty = Number(draftStr) !== row.incentivePct;

                    return (
                      <tr key={row.serviceId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {row.salespersonName}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 font-medium">{row.clientName}</td>
                        <td className="py-2.5 px-3 text-slate-800 font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                            <span>{row.serviceName}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 font-number whitespace-nowrap">
                          {row.completionDate || "—"}
                        </td>
                        <td className="py-2.5 px-3 text-right font-number font-semibold text-slate-900">
                          {formatINR(row.serviceAmount)}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.5"
                              value={draftStr}
                              onChange={(e) => handlePctChange(row.serviceId, e.target.value)}
                              className="w-16 px-2 py-1 text-center font-number font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0481A2]"
                            />
                            <span className="text-slate-500 font-bold">%</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-number font-extrabold text-emerald-700">
                          {formatINR(liveAmount)}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() =>
                              handleSaveServiceIncentive(
                                row.salespersonId,
                                row.serviceId,
                                row.serviceName
                              )
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              isDirty
                                ? "bg-[#0481A2] hover:bg-[#036c88] text-white shadow-2xs"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                            }`}
                          >
                            {isSaving ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Save size={11} />
                            )}
                            <span>Save</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {allCompletedRows.length > 0 && (
                <tfoot>
                  <tr className="bg-emerald-50/60 border-t-2 border-slate-200 font-extrabold text-slate-900">
                    <td colSpan={4} className="py-2.5 px-4 text-left text-[#1B3260]">
                      Total ({allCompletedRows.length} Completed Services)
                    </td>
                    <td className="py-2.5 px-3 text-right font-number">
                      {formatINR(totalCompletedValue)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-number text-[#0481A2]">
                      {totalCompletedValue > 0
                        ? `${((totalIncentiveValue / totalCompletedValue) * 100).toFixed(1)}%`
                        : "0%"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-number text-emerald-700">
                      {formatINR(totalIncentiveValue)}
                    </td>
                    <td className="py-2.5 px-4" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* 2. FOR EACH PERSON: Performance, Incentives Range & Respective Graph */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <TrendingUp size={17} className="text-[#0481A2]" />
            <div>
              <h3 className="font-bold text-sm sm:text-base text-[#1B3260]">
                {isAdmin
                  ? "Individual Salesperson Performance, Incentives & Graphs"
                  : "My Performance, Incentives Range & Monthly Graph"}
              </h3>
              <p className="text-xs text-slate-500">
                {isAdmin
                  ? "Per-person performance summary, incentive range, and 6-month revenue & completed service trend"
                  : "Your completed service earnings, incentive rate set by CEO, and 6-month performance graph"}
              </p>
            </div>
          </div>
          {!isAdmin && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 self-start sm:self-auto">
              <Lock size={11} />
              Incentive Rate Set by CEO
            </span>
          )}
        </div>

        <div
          className={`grid grid-cols-1 ${
            insights.length > 1 ? "lg:grid-cols-3" : "lg:grid-cols-1"
          } gap-4`}
        >
          {insights.map((sp, idx) => {
            const tier = getIncentiveTier(sp.incentivePct);
            const rangeWidthPct = Math.min(100, Math.max(sp.incentivePct > 0 ? 6 : 0, (sp.incentivePct / 20) * 100));
            const maxBar = Math.max(
              1000,
              ...sp.monthlyTrend.map((m) => Math.max(m.collected, m.completedAmount))
            );

            return (
              <div
                key={sp.id}
                className="border border-slate-200/90 rounded-xl p-4 bg-slate-50/30 flex flex-col justify-between gap-3.5"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[#0481A2] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      S{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 truncate">{sp.name}</h4>
                      <p className="text-[11px] text-slate-500 truncate">{sp.email}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${tier.badgeClass}`}
                  >
                    {tier.label}
                  </span>
                </div>

                {/* Performance Metrics Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white rounded-lg p-2.5 border border-slate-200/70">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      Revenue Collected
                    </span>
                    <span className="text-sm font-extrabold text-[#1B3260] font-number">
                      {formatINR(sp.revenueCollected)}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {sp.clientsCount} Clients
                    </span>
                  </div>
                  <div className="bg-white rounded-lg p-2.5 border border-slate-200/70">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      Completed Services
                    </span>
                    <span className="text-sm font-extrabold text-emerald-700 font-number">
                      {sp.completedServicesCount} ({formatINR(sp.completedServicesAmount)})
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {sp.activeServicesCount} Active
                    </span>
                  </div>
                </div>

                {/* Incentives Range & Earned Amount */}
                <div className="bg-white rounded-lg p-3 border border-slate-200/70 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">Incentive Earned</span>
                    <span className="font-extrabold text-emerald-700 font-number text-sm">
                      {formatINR(sp.incentiveAmount)}{" "}
                      <span className="text-[11px] text-[#0481A2]">({sp.incentivePct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0481A2] to-emerald-500 transition-all"
                      style={{ width: `${rangeWidthPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-semibold text-slate-400">
                    <span>0%</span>
                    <span>5%</span>
                    <span>10%</span>
                    <span>15%</span>
                    <span>20%+</span>
                  </div>
                </div>

                {/* Respective 6-Month Graph */}
                <div className="bg-white rounded-lg p-3 border border-slate-200/70">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-[#1B3260]">
                      6-Month Performance Graph
                    </span>
                    <div className="flex items-center gap-2 text-[9px] font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-xs bg-[#0481A2]" />
                        Collected
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-xs bg-emerald-500" />
                        Completed
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 items-end h-24 pt-2 border-b border-slate-200 pb-4 relative">
                    {sp.monthlyTrend.map((pt, mIdx) => {
                      const colH = Math.max(pt.collected > 0 ? 8 : 3, (pt.collected / maxBar) * 100);
                      const compH = Math.max(
                        pt.completedAmount > 0 ? 8 : 3,
                        (pt.completedAmount / maxBar) * 100
                      );
                      return (
                        <div
                          key={mIdx}
                          className="flex flex-col items-center justify-end h-full relative"
                          title={`${pt.month}: Collected ${formatINR(pt.collected)}, Completed ${formatINR(pt.completedAmount)}, Incentive ${formatINR(pt.incentive)}`}
                        >
                          <div className="flex items-end gap-0.5 h-full">
                            <div
                              className="w-2.5 rounded-t-xs bg-[#0481A2]"
                              style={{ height: `${Math.min(100, colH)}%` }}
                            />
                            <div
                              className="w-2.5 rounded-t-xs bg-emerald-500"
                              style={{ height: `${Math.min(100, compH)}%` }}
                            />
                          </div>
                          <span className="absolute -bottom-4 text-[9px] text-slate-500 font-medium">
                            {pt.month}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
