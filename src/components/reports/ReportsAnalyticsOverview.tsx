"use client";

import { useState } from "react";
import { Users, FileText, CheckCircle2, TrendingUp, PieChart as PieIcon, ArrowUp } from "lucide-react";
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

  // Sparkline Wave SVG Helper
  const renderSparkline = () => (
    <div className="w-24 sm:w-28 h-10 shrink-0 pointer-events-none">
      <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="sparklineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d="M 0 32 Q 25 18, 45 28 T 75 14 T 100 8"
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 0 32 Q 25 18, 45 28 T 75 14 T 100 8 L 100 40 L 0 40 Z"
          fill="url(#sparklineGrad)"
        />
      </svg>
    </div>
  );

  // 1. 4 Metric Cards config matching Mockup 1
  const metricCards = [
    {
      title: "Total Revenue",
      value: formatINR(overviewKpis.totalRevenue),
      subtext: "from previous period",
      pct: overviewKpis.totalRevenueChange || "+12.8%",
      iconText: "₹",
    },
    {
      title: "New Clients",
      value: overviewKpis.newClients.toString(),
      subtext: "from previous period",
      pct: overviewKpis.newClientsChange || "+8.2%",
      iconComponent: Users,
    },
    {
      title: "Invoices Paid",
      value: overviewKpis.invoicesPaid.toString(),
      subtext: "collection rate",
      pct: `${overviewKpis.collectionRate}%`,
      isRate: true,
      iconComponent: FileText,
    },
    {
      title: "Follow-ups Completed",
      value: overviewKpis.followupsCompleted.toString(),
      subtext: "from previous period",
      pct: overviewKpis.followupsChange || "+15.4%",
      iconComponent: CheckCircle2,
    },
  ];

  // 2. Line Chart geometry calculation for Revenue Overview
  const points =
    revenuePoints && revenuePoints.length > 0
      ? revenuePoints
      : [
          { label: "Nov 01", revenue: 30000, prevRevenue: 20000 },
          { label: "Nov 07", revenue: 42000, prevRevenue: 35000 },
          { label: "Nov 14", revenue: 68000, prevRevenue: 48000 },
          { label: "Nov 21", revenue: 62000, prevRevenue: 52000 },
          { label: "Nov 30", revenue: 92000, prevRevenue: 75000 },
        ];

  const maxVal = Math.max(
    ...points.map((p) => Math.max(p.revenue, p.prevRevenue, 10000))
  );

  // Scaling helpers for chart coordinates (viewBox 0 0 650 220)
  const chartWidth = 650;
  const chartHeight = 220;
  const paddingLeft = 55;
  const paddingRight = 25;
  const paddingTop = 25;
  const paddingBottom = 35;
  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = chartHeight - paddingTop - paddingBottom;

  const getX = (index: number) => {
    return paddingLeft + (index / (points.length - 1)) * plotWidth;
  };

  const getY = (val: number) => {
    return paddingTop + plotHeight - (val / (maxVal * 1.15)) * plotHeight;
  };

  // Build SVG path curve using cubic beziers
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
  const areaPath = `${revenuePath} L ${getX(points.length - 1)} ${paddingTop + plotHeight} L ${getX(0)} ${paddingTop + plotHeight} Z`;

  // Y-axis grid ticks (0, 25%, 50%, 75%, 100%)
  const yTicks = [
    0,
    Math.round((maxVal * 1.15) * 0.25),
    Math.round((maxVal * 1.15) * 0.5),
    Math.round((maxVal * 1.15) * 0.75),
    Math.round(maxVal * 1.15),
  ];

  const formatTick = (val: number) => {
    if (val === 0) return "₹0";
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(1).replace(/\.0$/, "")}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
    return `₹${val}`;
  };

  // 3. Donut Chart segments calculation for Invoice Status
  const statusItems = [
    { label: "Paid", count: invoiceStatus.paid, color: "#0481A2" },
    { label: "Pending", count: invoiceStatus.pending, color: "#16284F" },
    { label: "Overdue", count: invoiceStatus.overdue, color: "#F59E0B" },
    { label: "Draft", count: invoiceStatus.draft, color: "#E2E8F0" },
  ];

  const totalInvoiceCount =
    statusItems.reduce((acc, item) => acc + item.count, 0) || invoiceStatus.total || 10;

  // Compute donut segment angles
  const radius = 62;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const donutSegments = statusItems.map((item) => {
    const pct = totalInvoiceCount > 0 ? item.count / totalInvoiceCount : 0;
    const strokeDasharray = `${pct * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativePercent * circumference;
    cumulativePercent += pct;
    return {
      ...item,
      strokeDasharray,
      strokeDashoffset,
      pctDisplay: Math.round(pct * 100),
    };
  });

  return (
    <div className="space-y-5">
      {/* ============================================================== */}
      {/* 1. TOP ROW: 4 METRIC KPI CARDS WITH SPARKLINES */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card, idx) => {
          const IconComp = card.iconComponent;
          return (
            <div
              key={idx}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
            >
              {/* Header: Icon & Sparkline */}
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center font-bold text-sm shrink-0">
                  {IconComp ? <IconComp size={18} /> : <span>{card.iconText}</span>}
                </div>
                {renderSparkline()}
              </div>

              {/* Metric Value & Label */}
              <div className="mt-3">
                <span className="text-xs font-semibold text-slate-500 block leading-tight">
                  {card.title}
                </span>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-sans font-number mt-0.5">
                  {card.value}
                </div>
              </div>

              {/* Bottom trend info */}
              <div className="mt-2 flex items-center gap-1.5 text-xs">
                {card.isRate ? (
                  <span className="font-bold text-emerald-600">{card.pct}</span>
                ) : (
                  <span className="font-bold text-emerald-600 inline-flex items-center">
                    <ArrowUp size={12} className="stroke-[3]" />
                    <span>{card.pct.replace("+", "")}</span>
                  </span>
                )}
                <span className="text-slate-400 font-medium">{card.subtext}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* 2. MIDDLE ROW: REVENUE OVERVIEW & INVOICE STATUS */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT COLUMN: Revenue Overview (68% width on large screens) */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          {/* Header & Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-[#0481A2]" />
              <h3 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
                Revenue Overview
              </h3>
            </div>

            {/* Legend indicators */}
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0481A2]" />
                <span>Revenue</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span>Previous Period</span>
              </div>
            </div>
          </div>

          {/* Interactive Responsive SVG Line Chart */}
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

              {/* Horizontal Grid lines and Y-axis tick values */}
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

              {/* Gradient Area under Revenue Line */}
              <path d={areaPath} fill="url(#revenueAreaGrad)" />

              {/* Previous Period Line (dashed slate) */}
              <path
                d={prevPath}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />

              {/* Current Revenue Line (solid cyan/teal #0481A2) */}
              <path
                d={revenuePath}
                fill="none"
                stroke="#0481A2"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {/* Data Points on the Revenue Line */}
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
                    {/* X-axis date labels */}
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

            {/* Hover Tooltip Overlay */}
            {hoveredIndex !== null && points[hoveredIndex] && (
              <div
                className="absolute z-20 pointer-events-none -top-1 px-3 py-2 bg-slate-900 text-white rounded-xl shadow-lg text-[11px] font-sans"
                style={{
                  left: `${((getX(hoveredIndex) - paddingLeft) / plotWidth) * 75 + 10}%`,
                }}
              >
                <div className="font-bold text-slate-200 border-b border-slate-700 pb-1 mb-1">
                  {points[hoveredIndex].label}
                </div>
                <div className="flex items-center gap-2 justify-between">
                  <span className="text-[#38BDF8]">Revenue:</span>
                  <span className="font-bold font-number">
                    {formatINR(points[hoveredIndex].revenue)}
                  </span>
                </div>
                <div className="flex items-center gap-2 justify-between text-slate-400">
                  <span>Prev Period:</span>
                  <span className="font-number">
                    {formatINR(points[hoveredIndex].prevRevenue)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Invoice Status Donut Chart (32% width on large screens) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          {/* Header */}
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <PieIcon size={16} className="text-[#0481A2]" />
            <h3 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
              Invoice Status
            </h3>
          </div>

          {/* Donut and Legend Layout matching Mockup 1 */}
          <div className="flex items-center justify-around gap-4 py-4 flex-1">
            {/* Donut Chart with Center Total */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  stroke="#F8FAFC"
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

              {/* Centered Total Count */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans font-number tracking-tight">
                  {totalInvoiceCount}
                </span>
                <span className="text-[11px] font-semibold text-slate-400 -mt-0.5">Total</span>
              </div>
            </div>

            {/* Status Legend List */}
            <div className="space-y-2.5 min-w-[105px]">
              {statusItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-semibold">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-600">{item.label}</span>
                  </div>
                  <span className="text-slate-900 font-bold font-number ml-2">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Billing breakdown</span>
            <span className="text-slate-600 font-semibold">{totalInvoiceCount} invoices total</span>
          </div>
        </div>
      </div>
    </div>
  );
}
