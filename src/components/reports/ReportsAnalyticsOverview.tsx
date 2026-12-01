"use client";

import { useState } from "react";
import {
  FileText,
  Hourglass,
  AlertTriangle,
  Percent,
  TrendingUp,
  Clock,
  Database,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import {
  OverviewKpis,
  RevenueOverviewPoint,
  InvoiceStatusBreakdown,
} from "@/app/actions/reports";

interface ReportsAnalyticsOverviewProps {
  overviewKpis: OverviewKpis;
  revenuePoints: RevenueOverviewPoint[];
  invoiceStatus: InvoiceStatusBreakdown;
}

export function ReportsAnalyticsOverview({
  overviewKpis,
  revenuePoints,
  invoiceStatus,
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
    if (val === 0) return "â‚¹0";
    if (val >= 10000000) return `â‚¹${(val / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
    if (val >= 100000) return `â‚¹${(val / 100000).toFixed(1).replace(/\.0$/, "")}L`;
    if (val >= 1000) return `â‚¹${(val / 1000).toFixed(0)}k`;
    return `â‚¹${val}`;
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
    </div>
  );
}
