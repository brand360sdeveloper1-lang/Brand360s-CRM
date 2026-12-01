"use client";

import { useState } from "react";
import {
  Users,
  FileText,
  Hourglass,
  AlertTriangle,
  Percent,
  TrendingUp,
  Clock,
  Lightbulb,
  ArrowRight,
  Database,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import {
  OverviewKpis,
  RevenueOverviewPoint,
  InvoiceStatusBreakdown,
  SalespersonPerformanceData,
  ConversionFunnelData,
} from "@/app/actions/reports";

interface ReportsAnalyticsOverviewProps {
  overviewKpis: OverviewKpis;
  revenuePoints: RevenueOverviewPoint[];
  invoiceStatus: InvoiceStatusBreakdown;
  salespersonPerformance: SalespersonPerformanceData[];
  conversionFunnel: ConversionFunnelData;
  onViewFullSalesReport: () => void;
}

export function ReportsAnalyticsOverview({
  overviewKpis,
  revenuePoints,
  invoiceStatus,
  salespersonPerformance,
  conversionFunnel,
  onViewFullSalesReport,
}: ReportsAnalyticsOverviewProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const renderSparkline = (variant: number) => {
    const paths = [
      "M 0 32 Q 25 22, 48 26 T 78 14 T 100 6",
      "M 0 28 Q 25 18, 45 25 T 76 16 T 100 10",
      "M 0 30 Q 28 24, 50 18 T 78 14 T 100 8",
      "M 0 34 Q 25 26, 48 22 T 76 14 T 100 8",
      "M 0 29 Q 25 18, 52 24 T 78 16 T 100 10",
    ];
    const d = paths[variant % paths.length];
    return (
      <div className="w-16 sm:w-20 h-8 shrink-0 pointer-events-none">
        <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={`sparkGrad-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <path d={d} fill="none" stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" />
          <path d={`${d} L 100 40 L 0 40 Z`} fill={`url(#sparkGrad-${variant})`} />
        </svg>
      </div>
    );
  };

  // 1. Exact 5 KPI Cards matching uploaded Overview image (Total Invoiced, Payment Received, Outstanding Dues, Overdue Amount, Collection Rate)
  const metricCards = [
    {
      title: "Total Invoiced",
      value: formatINR(overviewKpis.totalInvoiced),
      deltaLabel: overviewKpis.totalInvoicedChange,
      isPositive: overviewKpis.totalInvoicedIsPositive,
      negativeTone: "amber" as const,
      iconComponent: FileText,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Payment Received",
      value: formatINR(overviewKpis.revenueCollected),
      deltaLabel: overviewKpis.revenueCollectedChange,
      isPositive: overviewKpis.revenueCollectedIsPositive,
      negativeTone: "amber" as const,
      iconComponent: Database,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Outstanding Dues",
      value: formatINR(overviewKpis.outstandingDues),
      deltaLabel: overviewKpis.outstandingDuesChange,
      isPositive: overviewKpis.outstandingDuesIsPositive,
      negativeTone: "amber" as const,
      iconComponent: Hourglass,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Overdue Amount",
      value: formatINR(overviewKpis.overdueAmount),
      deltaLabel: overviewKpis.overdueAmountChange,
      isPositive: overviewKpis.overdueAmountIsPositive,
      negativeTone: "rose" as const,
      iconComponent: AlertTriangle,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Collection Rate",
      value: `${overviewKpis.collectionRate}%`,
      deltaLabel: overviewKpis.collectionRateChange,
      isPositive: overviewKpis.collectionRateIsPositive,
      negativeTone: "amber" as const,
      iconComponent: Percent,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
  ];

  // 2. Line Chart Geometry for Revenue & Collections Trend
  const points =
    revenuePoints && revenuePoints.length > 0
      ? revenuePoints
      : [{ label: "Current", revenue: overviewKpis.revenueCollected, prevRevenue: 0 }];

  const maxVal = Math.max(
    ...points.map((p) => Math.max(p.revenue, p.prevRevenue)),
    50000
  );

  const chartWidth = 650;
  const chartHeight = 225;
  const paddingLeft = 52;
  const paddingRight = 24;
  const paddingTop = 20;
  const paddingBottom = 34;
  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = chartHeight - paddingTop - paddingBottom;

  const getX = (index: number) => {
    if (points.length <= 1) return paddingLeft + plotWidth / 2;
    return paddingLeft + (index / (points.length - 1)) * plotWidth;
  };

  const getY = (val: number) => {
    return paddingTop + plotHeight - (val / (maxVal * 1.15)) * plotHeight;
  };

  const buildSmoothPath = (getDataY: (p: RevenueOverviewPoint) => number) => {
    if (points.length === 0) return "";
    let d = `M ${getX(0)} ${getY(getDataY(points[0]))}`;
    for (let i = 0; i < points.length - 1; i++) {
      const x0 = getX(i);
      const y0 = getY(getDataY(points[i]));
      const x1 = getX(i + 1);
      const y1 = getY(getDataY(points[i + 1]));
      const mx = (x0 + x1) / 2;
      d += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
    }
    return d;
  };

  const revenuePath = buildSmoothPath((p) => p.revenue);
  const prevPath = buildSmoothPath((p) => p.prevRevenue);
  const areaPath =
    points.length > 1
      ? `${revenuePath} L ${getX(points.length - 1)} ${paddingTop + plotHeight} L ${getX(0)} ${paddingTop + plotHeight} Z`
      : "";

  const yTicks = [
    0,
    Math.round(maxVal * 1.15 * 0.25),
    Math.round(maxVal * 1.15 * 0.5),
    Math.round(maxVal * 1.15 * 0.75),
    Math.round(maxVal * 1.15),
  ];

  const formatTick = (val: number) => {
    if (val === 0) return "₹0";
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(1).replace(/\.0$/, "")}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
    return `₹${val}`;
  };

  // 3. Invoice & Payment Status Donut Segments (5 exact buckets from image)
  const totalInv = invoiceStatus.total;
  const pctStr = (count: number) =>
    totalInv > 0 ? `${((count / totalInv) * 100).toFixed(1)}%` : "0.0%";

  const statusItems = [
    { label: "Paid", count: invoiceStatus.paid, color: "#0481A2" },
    { label: "Partially Paid", count: invoiceStatus.partiallyPaid, color: "#38BDF8" },
    { label: "Pending", count: invoiceStatus.pending, color: "#16284F" },
    { label: "Overdue", count: invoiceStatus.overdue, color: "#F59E0B" },
    { label: "Draft", count: invoiceStatus.draft, color: "#E2E8F0" },
  ];

  const radius = 58;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const donutSegments = statusItems.map((item) => {
    const pct = totalInv > 0 ? item.count / totalInv : 0;
    const strokeDasharray = `${pct * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativePercent * circumference;
    cumulativePercent += pct;
    return {
      ...item,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  // 4. Salesperson Performance (CEO already excluded in reports.ts)
  const isCeoProfile = (sp: SalespersonPerformanceData) => {
    const n = (sp.name || "").toLowerCase();
    const e = (sp.email || "").toLowerCase();
    const r = (sp.role || "").toLowerCase();
    return n === "ceo" || n.includes("ceo") || e.includes("developer2") || r === "admin" || r === "administrator";
  };
  const validSalespeople = (salespersonPerformance || []).filter((sp) => !isCeoProfile(sp));

  return (
    <div className="space-y-4">
      {/* ============================================================== */}
      {/* ROW 1: 5 KPI CARDS (Total Invoiced, Payment Received, Outstanding Dues, Overdue Amount, Collection Rate) */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {metricCards.map((card, idx) => {
          const IconComp = card.iconComponent;
          return (
            <div
              key={idx}
              className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
                >
                  <IconComp size={17} />
                </div>
                {renderSparkline(idx)}
              </div>

              <div className="mt-3">
                <span className="text-xs font-semibold text-slate-600 block leading-tight">
                  {card.title}
                </span>
                <div className="text-2xl font-extrabold text-slate-900 tracking-tight font-sans font-number mt-0.5">
                  {card.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* ROW 2: REVENUE & COLLECTIONS TREND + INVOICE & PAYMENT STATUS */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: Revenue & Collections Trend */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-[#0481A2]" />
              <h3 className="font-bold text-[#1B3260] text-sm sm:text-base tracking-tight">
                Revenue &amp; Collections Trend
              </h3>
            </div>

            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0481A2]" />
                <span>Revenue Collected</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span>Previous Period</span>
              </div>
            </div>
          </div>

          <div className="relative w-full pt-3">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-auto overflow-visible select-none"
            >
              <defs>
                <linearGradient id="revenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0481A2" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0481A2" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {yTicks.map((tickVal, i) => {
                const y = getY(tickVal);
                return (
                  <g key={i}>
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={chartWidth - paddingRight}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeWidth="1.2"
                    />
                    <text
                      x={paddingLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="text-[10px] fill-slate-400 font-medium font-number"
                    >
                      {formatTick(tickVal)}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#revenueAreaGrad)" />}

              {points.length > 1 && (
                <path
                  d={prevPath}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />
              )}

              <path
                d={revenuePath}
                fill="none"
                stroke="#0481A2"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {points.map((p, i) => {
                const cx = getX(i);
                const cy = getY(p.revenue);
                const isHovered = hoveredIndex === i;
                return (
                  <g
                    key={i}
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 6 : 4}
                      fill="#0481A2"
                      stroke="#FFFFFF"
                      strokeWidth={isHovered ? 2.5 : 2}
                      className="transition-all duration-150"
                    />
                    <text
                      x={cx}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      className="text-[10.5px] fill-slate-500 font-semibold"
                    >
                      {p.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredIndex !== null && points[hoveredIndex] && (
              <div
                className="absolute z-20 pointer-events-none top-2 px-3 py-2 bg-slate-900 text-white rounded-xl shadow-lg text-[11px] font-sans"
                style={{
                  left: `${Math.min(72, Math.max(8, ((getX(hoveredIndex) - paddingLeft) / Math.max(1, plotWidth)) * 75 + 8))}%`,
                }}
              >
                <div className="font-bold text-slate-200 border-b border-slate-700 pb-1 mb-1">
                  {points[hoveredIndex].label}
                </div>
                <div className="flex items-center gap-3 justify-between">
                  <span className="text-[#38BDF8]">Revenue Collected:</span>
                  <span className="font-bold font-number">
                    {formatINR(points[hoveredIndex].revenue)}
                  </span>
                </div>
                <div className="flex items-center gap-3 justify-between text-slate-400">
                  <span>Previous Period:</span>
                  <span className="font-number">
                    {formatINR(points[hoveredIndex].prevRevenue)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Invoice & Payment Status */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Clock size={16} className="text-[#0481A2]" />
            <h3 className="font-bold text-[#1B3260] text-sm sm:text-base tracking-tight">
              Invoice &amp; Payment Status
            </h3>
          </div>

          <div className="flex items-center justify-between gap-3 py-4 flex-1">
            {/* Donut Chart */}
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  stroke="#F1F5F9"
                  strokeWidth={strokeWidth}
                />
                {donutSegments.map((seg, i) => (
                  <circle
                    key={i}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                    className="transition-all duration-300"
                  />
                ))}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-extrabold text-slate-900 font-sans font-number tracking-tight">
                  {totalInv}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 -mt-0.5">
                  Invoices
                </span>
              </div>
            </div>

            {/* 5 Status Breakdown Rows with counts & % */}
            <div className="space-y-2 flex-1 min-w-0">
              {statusItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 text-xs font-semibold"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-600 truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-number">
                    <span className="text-slate-900 font-bold">{item.count}</span>
                    <span className="text-[11px] font-medium text-slate-400">
                      ({pctStr(item.count)})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium">
              Total Invoices:{" "}
              <strong className="text-slate-900 font-number">{totalInv}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-600 font-medium">Collection Rate:</span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold font-number border border-emerald-200">
                {invoiceStatus.collectionRate}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* ROW 3: SALESPERSON PERFORMANCE + CLIENT GROWTH & CONVERSION */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: Salesperson Performance */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users size={17} className="text-[#0481A2]" />
                <h3 className="font-bold text-[#1B3260] text-sm sm:text-base tracking-tight">
                  Salesperson Performance
                </h3>
              </div>
              <button
                type="button"
                onClick={onViewFullSalesReport}
                className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>View Full Report</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-100">
                    <th className="py-2.5 px-2.5 text-left">Salesperson</th>
                    <th className="py-2.5 px-2 text-center leading-tight">
                      Prospects
                      <br />
                      Handled
                    </th>
                    <th className="py-2.5 px-2 text-center">Follow-ups</th>
                    <th className="py-2.5 px-2 text-center leading-tight">
                      Converted
                      <br />
                      Clients
                    </th>
                    <th className="py-2.5 px-2.5 text-right">Revenue</th>
                    <th className="py-2.5 px-2.5 text-left leading-tight">
                      Conversion
                      <br />
                      Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {validSalespeople.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No salesperson records available.
                      </td>
                    </tr>
                  ) : (
                    validSalespeople.map((sp, idx) => {
                      const barWidth = Math.min(
                        100,
                        Math.max(sp.conversionRate > 0 ? 8 : 0, sp.conversionRate)
                      );
                      return (
                        <tr key={sp.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-2.5">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-full bg-[#0481A2] text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                                S{idx + 1}
                              </span>
                              <span className="font-bold text-slate-800 truncate max-w-[115px]">
                                {sp.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-center font-semibold text-slate-700 font-number">
                            {sp.prospectsHandled.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-2 text-center font-semibold text-slate-700 font-number">
                            {sp.followupsCount.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-2 text-center font-bold text-emerald-600 font-number">
                            {sp.convertedClients}
                          </td>
                          <td className="py-3 px-2.5 text-right font-bold text-slate-900 font-number whitespace-nowrap">
                            {formatINR(sp.collectedRevenue)}
                          </td>
                          <td className="py-3 px-2.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800 font-number min-w-[38px]">
                                {sp.conversionRate.toFixed(1)}%
                              </span>
                              <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0">
                                <div
                                  className="h-full bg-[#0481A2] rounded-full transition-all duration-300"
                                  style={{ width: `${barWidth}%` }}
                                />
                              </div>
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

        {/* RIGHT: Client Growth & Conversion (Funnel + Conversion Summary) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Lightbulb size={17} className="text-[#0481A2]" />
            <h3 className="font-bold text-[#1B3260] text-sm sm:text-base tracking-tight">
              Client Growth &amp; Conversion
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-4 flex-1 items-center">
            {/* Funnel Visual (Left 7 cols) */}
            <div className="sm:col-span-7 flex flex-col items-center justify-center space-y-1.5 relative">
              {[
                {
                  label: "New Prospects",
                  value: conversionFunnel.newProspects.toLocaleString("en-IN"),
                  width: "w-full",
                  bg: "bg-[#0481A2] text-white",
                  nextPct: conversionFunnel.contactedOfProspectsPct,
                },
                {
                  label: "Contacted",
                  value: conversionFunnel.contacted.toLocaleString("en-IN"),
                  width: "w-[82%]",
                  bg: "bg-[#22A5BF] text-white",
                  nextPct: conversionFunnel.interestedOfContactedPct,
                },
                {
                  label: "Interested",
                  value: conversionFunnel.interested.toLocaleString("en-IN"),
                  width: "w-[64%]",
                  bg: "bg-[#5EC6D8] text-slate-900",
                  nextPct: conversionFunnel.convertedOfInterestedPct,
                },
                {
                  label: "Converted",
                  value: conversionFunnel.converted.toLocaleString("en-IN"),
                  width: "w-[48%]",
                  bg: "bg-[#BEEAF2] text-slate-900",
                  nextPct: null,
                },
              ].map((stage, i) => (
                <div key={i} className="w-full flex items-center gap-1.5">
                  <div className="flex-1 flex justify-center">
                    <div
                      className={`${stage.width} ${stage.bg} rounded-lg py-1.5 px-2 text-center shadow-2xs transition-all`}
                    >
                      <div className="text-[10.5px] font-semibold opacity-90 leading-tight">
                        {stage.label}
                      </div>
                      <div className="text-sm font-extrabold font-number leading-tight">
                        {stage.value}
                      </div>
                    </div>
                  </div>
                  {stage.nextPct !== null ? (
                    <span className="text-[10px] font-bold text-[#0481A2] bg-sky-50 border border-sky-200 rounded-full px-1.5 py-0.5 shrink-0 font-number">
                      {stage.nextPct}%
                    </span>
                  ) : (
                    <span className="w-10 shrink-0" />
                  )}
                </div>
              ))}
            </div>

            {/* Conversion Summary Panel (Right 5 cols) */}
            <div className="sm:col-span-5 bg-slate-50/70 border border-slate-100 rounded-xl p-3 space-y-2 h-full flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">
                  Conversion Summary
                </h4>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-500">Total Prospects</span>
                    <span className="font-bold text-slate-900 font-number">
                      {conversionFunnel.newProspects.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-500">Contacted</span>
                    <span className="font-bold text-slate-800 font-number">
                      {conversionFunnel.contacted} ({conversionFunnel.contactedOfProspectsPct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-500">Interested</span>
                    <span className="font-bold text-slate-800 font-number">
                      {conversionFunnel.interested} ({conversionFunnel.interestedOfProspectsPct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-500">Converted</span>
                    <span className="font-bold text-slate-800 font-number">
                      {conversionFunnel.converted} ({conversionFunnel.convertedOfContactedPct}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-2 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px]">
                <span className="font-bold text-emerald-900">Overall Conversion</span>
                <span className="font-extrabold text-emerald-700 font-number">
                  {conversionFunnel.overallConversionPct}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
