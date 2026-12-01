"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  PieChart,
  Download,
  CheckCircle2,
  Calendar,
  ChevronDown,
  Loader2,
} from "lucide-react";
import type {
  MonthlyRevenueData,
  ClientGrowthData,
  ProspectStatusBreakdown,
  SalespersonPerformanceData,
  ClientReportItem,
  ClientFollowupReportItem,
  InvoiceReportItem,
  PaymentReportItem,
} from "@/app/actions/reports";
import { useToast } from "@/components/common/ToastProvider";
import {
  PdfCol,
  createLandscapePdf,
  drawPdfBanner,
  drawPdfTable,
  finalizePdf,
} from "@/lib/reports/pdf-table";

function formatShortINR(val: number): string {
  if (val === 0) return "₹0";
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `₹${val}`;
}

interface SalesPerformanceAndProspectStatusRowProps {
  sixMonthTrend: MonthlyRevenueData[];
  clientGrowth: ClientGrowthData[];
  prospectStatusBreakdown: ProspectStatusBreakdown;
}

export function SalesPerformanceAndProspectStatusRow({
  sixMonthTrend,
  clientGrowth,
  prospectStatusBreakdown,
}: SalesPerformanceAndProspectStatusRowProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const combinedSeries = useMemo(() => {
    const growthMap = new Map(clientGrowth.map((g) => [g.month, g]));
    return sixMonthTrend.map((m) => {
      const g = growthMap.get(m.month);
      return {
        month: m.month,
        revenue: m.received,
        invoiced: m.invoiced,
        convertedClients: g ? g.activeCount : 0,
      };
    });
  }, [sixMonthTrend, clientGrowth]);

  // SVG layout dimensions for dual-axis chart
  const width = 580;
  const height = 225;
  const padLeft = 46;
  const padRight = 32;
  const padTop = 30;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMaxRev = Math.max(...combinedSeries.map((s) => s.revenue), 50000);
  const revStep =
    rawMaxRev <= 50000
      ? 10000
      : rawMaxRev <= 150000
      ? 25000
      : rawMaxRev <= 300000
      ? 50000
      : rawMaxRev <= 600000
      ? 100000
      : Math.ceil(rawMaxRev / 5 / 100000) * 100000;
  const revMax = Math.max(revStep * 5, Math.ceil(rawMaxRev / revStep) * revStep);
  const revTicks = Array.from({ length: 6 }, (_, i) => i * revStep).filter((v) => v <= revMax);

  const rawMaxClients = Math.max(...combinedSeries.map((s) => s.convertedClients), 5);
  const clientStep =
    rawMaxClients <= 5
      ? 1
      : rawMaxClients <= 12
      ? 2
      : rawMaxClients <= 25
      ? 5
      : Math.ceil(rawMaxClients / 5 / 5) * 5;
  const clientMax = Math.max(clientStep * 5, Math.ceil(rawMaxClients / clientStep) * clientStep);
  const clientTicks = Array.from({ length: 6 }, (_, i) => i * clientStep).filter(
    (v) => v <= clientMax
  );

  const points = useMemo(() => {
    const count = combinedSeries.length;
    if (count === 0) return [];
    const slotW = plotW / count;
    const barW = Math.min(44, slotW * 0.56);
    return combinedSeries.map((s, idx) => {
      const cx = padLeft + slotW * idx + slotW / 2;
      const barX = cx - barW / 2;
      const barH = Math.max(s.revenue > 0 ? 4 : 0, (s.revenue / revMax) * plotH);
      const barY = padTop + plotH - barH;
      const lineY = padTop + plotH - (s.convertedClients / clientMax) * plotH;
      return {
        ...s,
        cx,
        barX,
        barW,
        barY,
        barH,
        lineY,
      };
    });
  }, [combinedSeries, plotW, plotH, padLeft, padTop, revMax, clientMax]);

  const polylineStr = useMemo(
    () => points.map((p) => `${p.cx.toFixed(1)},${p.lineY.toFixed(1)}`).join(" "),
    [points]
  );

  // Donut Chart geometry
  const totalProspects = prospectStatusBreakdown.total;
  const statusItems = [
    { label: "Converted", count: prospectStatusBreakdown.converted, color: "#046C8A" },
    { label: "Interested", count: prospectStatusBreakdown.interested, color: "#5CCCE6" },
    { label: "Contacted", count: prospectStatusBreakdown.contacted, color: "#102A5C" },
    { label: "Not Responded", count: prospectStatusBreakdown.notResponded, color: "#F5B70A" },
    { label: "Lost", count: prospectStatusBreakdown.lost, color: "#E2E8F0" },
  ];

  const radius = 58;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    if (totalProspects === 0) return [];
    let accumulatedPct = 0;
    return statusItems
      .filter((s) => s.count > 0)
      .map((s) => {
        const rawPct = s.count / totalProspects;
        // Keep tiny non-zero slices subtly visible while remaining clean
        const visualPct = Math.max(0.008, rawPct);
        const startPct = accumulatedPct;
        accumulatedPct += visualPct;
        return {
          ...s,
          pct: rawPct * 100,
          strokeDasharray: `${visualPct * circumference} ${circumference}`,
          strokeDashoffset: -startPct * circumference,
        };
      });
  }, [totalProspects, circumference, prospectStatusBreakdown]);

  const activeHover = hoveredIdx !== null && points[hoveredIdx] ? points[hoveredIdx] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Card: Sales Performance Trend */}
      <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
              <BarChart3 size={16} />
            </span>
            <h3 className="font-bold text-[15px] text-[#1B3260]">
              Sales Performance Trend
            </h3>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0481A2]" />
              Revenue (₹)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center">
                <span className="w-3 h-[2px] bg-slate-300" />
                <span className="w-2 h-2 rounded-full bg-white border-2 border-[#0481A2] -mx-1" />
                <span className="w-3 h-[2px] bg-slate-300" />
              </span>
              Converted Clients
            </span>
          </div>
        </div>

        <div className="relative w-full">
          {points.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-slate-400">
              No sales trend data available
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="Sales Performance Trend Bar and Line Chart"
            >
              <defs>
                <linearGradient id="salesBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#047493" />
                  <stop offset="100%" stopColor="#56C6D8" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines & Left Y-Axis (Revenue) */}
              {revTicks.map((tick) => {
                const y = padTop + plotH - (tick / revMax) * plotH;
                return (
                  <g key={`rev-${tick}`}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={tick === 0 ? undefined : "3 3"}
                      strokeWidth={1}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="10.5"
                      fontWeight="500"
                    >
                      {formatShortINR(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Right Y-Axis (Converted Clients) */}
              {clientTicks.map((tick) => {
                const y = padTop + plotH - (tick / clientMax) * plotH;
                return (
                  <text
                    key={`cl-${tick}`}
                    x={width - padRight + 8}
                    y={y + 3.5}
                    textAnchor="start"
                    fill="#64748B"
                    fontSize="10.5"
                    fontWeight="500"
                  >
                    {tick}
                  </text>
                );
              })}

              {/* Bars */}
              {points.map((pt, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={pt.month}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {/* Hover highlight strip */}
                    {isHovered && (
                      <rect
                        x={pt.barX - 4}
                        y={padTop}
                        width={pt.barW + 8}
                        height={plotH}
                        rx="6"
                        fill="#F1F5F9"
                      />
                    )}

                    {/* Revenue Bar */}
                    {pt.barH > 0 && (
                      <rect
                        x={pt.barX}
                        y={pt.barY}
                        width={pt.barW}
                        height={pt.barH}
                        rx="5"
                        fill="url(#salesBarGrad)"
                        opacity={isHovered ? 0.95 : 1}
                      />
                    )}

                    {/* Revenue Value Label Above Bar */}
                    <text
                      x={pt.cx}
                      y={Math.min(padTop + plotH - 8, pt.barY - 6)}
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      {formatShortINR(pt.revenue)}
                    </text>

                    {/* X-Axis Month Label */}
                    <text
                      x={pt.cx}
                      y={height - 8}
                      textAnchor="middle"
                      fill={isHovered ? "#0F172A" : "#475569"}
                      fontSize="10.5"
                      fontWeight={isHovered ? "700" : "500"}
                    >
                      {pt.month}
                    </text>
                  </g>
                );
              })}

              {/* Converted Clients Polyline Overlay */}
              {points.length > 1 && (
                <polyline
                  points={polylineStr}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none"
                />
              )}
              {points.length > 1 && (
                <polyline
                  points={polylineStr}
                  fill="none"
                  stroke="#046C8A"
                  strokeOpacity="0.45"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none"
                />
              )}

              {/* Converted Client Badges along the Line */}
              {points.map((pt) => (
                <g key={`node-${pt.month}`} className="pointer-events-none">
                  <rect
                    x={pt.cx - 11}
                    y={pt.lineY - 9}
                    width="22"
                    height="18"
                    rx="5"
                    fill="#FFFFFF"
                    stroke="#0481A2"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.cx}
                    y={pt.lineY + 3.5}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="10"
                    fontWeight="700"
                  >
                    {pt.convertedClients}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>

        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {activeHover
              ? `${activeHover.month}: Collected ${formatShortINR(activeHover.revenue)} (Invoiced ${formatShortINR(activeHover.invoiced)}) • ${activeHover.convertedClients} converted`
              : "Monthly collected revenue vs converted clients (last 6 months)"}
          </span>
          <span className="font-semibold text-[#0481A2]">
            Total Converted:{" "}
            {combinedSeries.reduce((sum, s) => sum + s.convertedClients, 0)}
          </span>
        </div>
      </div>

      {/* Right Card: Prospect Status Breakdown */}
      <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
              <PieChart size={16} />
            </span>
            <h3 className="font-bold text-[15px] text-[#1B3260]">
              Prospect Status Breakdown
            </h3>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 flex-1">
          {/* Donut Chart */}
          <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0 flex items-center justify-center">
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
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-xl font-extrabold text-slate-900 font-number tracking-tight">
                {totalProspects.toLocaleString("en-IN")}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 -mt-0.5">
                Prospects
              </span>
            </div>
          </div>

          {/* 5-Item Legend */}
          <div className="w-full space-y-2.5 flex-1 min-w-0">
            {statusItems.map((item) => {
              const pct =
                totalProspects > 0
                  ? ((item.count / totalProspects) * 100).toFixed(1)
                  : "0.0";
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 text-xs font-semibold"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-600 truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-number">
                    <span className="text-slate-900 font-bold">
                      {item.count.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 w-12 text-right">
                      ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface DownloadSalesTeamReportCardProps {
  salespersonPerformance: SalespersonPerformanceData[];
  prospectStatusBreakdown: ProspectStatusBreakdown;
  clientList: ClientReportItem[];
  invoiceList: InvoiceReportItem[];
  paymentList: PaymentReportItem[];
  clientFollowupsList: ClientFollowupReportItem[];
}

export function DownloadSalesTeamReportCard({
  salespersonPerformance,
  prospectStatusBreakdown,
  clientList,
  invoiceList,
  paymentList,
  clientFollowupsList,
}: DownloadSalesTeamReportCardProps) {
  const { success: toastSuccess } = useToast();

  // Month options matching Financial & Client download cards (All Months, This Month, Last Month)
  const monthOptions = useMemo(() => {
    const now = new Date();
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const opts: { label: string; ym: string | null }[] = [
      { label: "All Months", ym: null },
      {
        label: `This Month (${monthNames[now.getMonth()]} ${now.getFullYear()})`,
        ym: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
      },
    ];
    const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    opts.push({
      label: `Last Month (${monthNames[last.getMonth()]} ${last.getFullYear()})`,
      ym: `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, "0")}`,
    });
    for (let i = 2; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      opts.push({
        label: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
        ym: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      });
    }
    return opts;
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0].label);
  const [isDownloading, setIsDownloading] = useState(false);

  const selectedYm = useMemo(
    () => monthOptions.find((o) => o.label === selectedMonth)?.ym || null,
    [monthOptions, selectedMonth]
  );

  const checklistItems = [
    "Salesperson-wise performance summary",
    "Prospects and conversion details",
    "Revenue contribution",
    "Follow-up activity and status",
    "Client acquisition summary",
  ];

  const handleDownloadSalesTeamPdf = () => {
    setIsDownloading(true);
    try {
      const doc = createLandscapePdf();
      const reportTitle = "Comprehensive Sales Team Performance Report";
      const matchesYm = (dateStr?: string) =>
        !selectedYm || Boolean(dateStr && dateStr.startsWith(selectedYm));

      const filteredClients = clientList.filter((c) =>
        matchesYm(c.onboardingDate || c.createdAt)
      );
      const filteredInvoices = invoiceList.filter((i) => matchesYm(i.issueDate));
      const filteredPayments = paymentList.filter((p) => matchesYm(p.paymentDate));
      const filteredFollowups = clientFollowupsList.filter((f) =>
        matchesYm(f.dueDate || f.createdAt)
      );

      // Compute per-rep metrics scoped by selectedYm when a specific month is chosen
      const repClientMap = new Map<string, Set<string>>();
      salespersonPerformance.forEach((sp) => repClientMap.set(sp.name, new Set()));
      clientList.forEach((c) => {
        if (!repClientMap.has(c.assignedRep)) repClientMap.set(c.assignedRep, new Set());
        repClientMap.get(c.assignedRep)!.add(c.companyName);
      });

      const repSummaryRows = salespersonPerformance.map((sp) => {
        if (!selectedYm) return sp;
        const ownedCompanies = repClientMap.get(sp.name) || new Set<string>();
        const periodConverted = filteredClients.filter((c) => c.assignedRep === sp.name).length;
        const periodInvoiced = filteredInvoices
          .filter((i) => ownedCompanies.has(i.companyName))
          .reduce((s, i) => s + i.totalAmount, 0);
        const periodCollected = filteredPayments
          .filter((p) => ownedCompanies.has(p.companyName))
          .reduce((s, p) => s + p.amount, 0);
        const periodDue = filteredInvoices
          .filter((i) => ownedCompanies.has(i.companyName))
          .reduce((s, i) => s + i.balanceDue, 0);
        return {
          ...sp,
          convertedClients: periodConverted,
          totalRevenue: periodInvoiced,
          collectedRevenue: periodCollected,
          pendingReceivables: periodDue,
          conversionRate:
            sp.prospectsHandled > 0
              ? Math.round((periodConverted / sp.prospectsHandled) * 1000) / 10
              : 0,
        };
      });

      drawPdfBanner(doc, reportTitle, selectedMonth);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Total Prospects: ${prospectStatusBreakdown.total.toLocaleString("en-IN")}   |   Converted: ${prospectStatusBreakdown.converted}   |   Interested: ${prospectStatusBreakdown.interested}   |   Contacted: ${prospectStatusBreakdown.contacted}   |   Not Responded: ${prospectStatusBreakdown.notResponded.toLocaleString("en-IN")}   |   Lost: ${prospectStatusBreakdown.lost}`,
        10,
        32
      );

      let y = 38;

      const sumProspects = repSummaryRows.reduce((s, sp) => s + sp.prospectsHandled, 0);
      const sumContacted = repSummaryRows.reduce((s, sp) => s + sp.followupsCount, 0);
      const sumConverted = repSummaryRows.reduce((s, sp) => s + sp.convertedClients, 0);
      const sumInvoiced = repSummaryRows.reduce((s, sp) => s + sp.totalRevenue, 0);
      const sumCollected = repSummaryRows.reduce((s, sp) => s + sp.collectedRevenue, 0);
      const sumDue = repSummaryRows.reduce((s, sp) => s + sp.pendingReceivables, 0);
      const totalConvPct = sumProspects > 0 ? ((sumConverted / sumProspects) * 100).toFixed(1) : "0.0";

      // 1. Salesperson-wise Performance Summary
      const spCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Salesperson", width: 52 },
        { header: "Prospects Handled", width: 32, align: "center" },
        { header: "Contacted Clients", width: 30, align: "center" },
        { header: "Converted Clients", width: 30, align: "center" },
        { header: "Invoiced", width: 32, align: "right" },
        { header: "Revenue Collected", width: 34, align: "right" },
        { header: "Payment Due", width: 31, align: "right" },
        { header: "Conversion Rate", width: 26, align: "right" },
      ];
      const spRows = [
        ...repSummaryRows.map((sp, idx) => [
          String(idx + 1),
          sp.name,
          sp.prospectsHandled.toLocaleString("en-IN"),
          String(sp.followupsCount),
          String(sp.convertedClients),
          `Rs. ${sp.totalRevenue.toLocaleString("en-IN")}`,
          `Rs. ${sp.collectedRevenue.toLocaleString("en-IN")}`,
          `Rs. ${sp.pendingReceivables.toLocaleString("en-IN")}`,
          `${sp.conversionRate.toFixed(1)}%`,
        ]),
        [
          "—",
          "Total",
          sumProspects.toLocaleString("en-IN"),
          String(sumContacted),
          String(sumConverted),
          `Rs. ${sumInvoiced.toLocaleString("en-IN")}`,
          `Rs. ${sumCollected.toLocaleString("en-IN")}`,
          `Rs. ${sumDue.toLocaleString("en-IN")}`,
          `${totalConvPct}%`,
        ],
      ];
      y = drawPdfTable(
        doc,
        y,
        "1. Salesperson-wise Performance & Revenue Contribution",
        spCols,
        spRows,
        reportTitle,
        selectedMonth,
        "No sales team members found."
      );

      // 2. Client Follow-up Activity
      const fuCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Client", width: 52 },
        { header: "Task / Purpose", width: 72 },
        { header: "Channel", width: 28 },
        { header: "Salesperson", width: 38 },
        { header: "Due Date", width: 30 },
        { header: "Notes", width: 25 },
        { header: "Status", width: 22, align: "center" },
      ];
      const fuRows = filteredFollowups.map((f, idx) => [
        String(idx + 1),
        f.companyName,
        f.title,
        f.followUpType,
        f.assignedTo,
        f.dueDate || "—",
        f.notes || "—",
        f.status,
      ]);
      y = drawPdfTable(
        doc,
        y,
        `2. Client Follow-up Activity (${filteredFollowups.length})`,
        fuCols,
        fuRows,
        reportTitle,
        selectedMonth,
        "No client follow-up activity recorded in this period."
      );

      // 3. Client Acquisition Summary
      const acqCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Client & Code", width: 64 },
        { header: "Salesperson", width: 36 },
        { header: "Onboarding On", width: 32 },
        { header: "Services", width: 50 },
        { header: "Invoiced", width: 28, align: "right" },
        { header: "Collected", width: 28, align: "right" },
        { header: "Payment Status", width: 29, align: "center" },
      ];
      const acqRows = filteredClients.map((c, idx) => [
        String(idx + 1),
        `${c.companyName} (${c.clientCode || "—"})`,
        c.assignedRep,
        c.onboardingDate || c.createdAt || "—",
        c.serviceNames && c.serviceNames.length > 0 ? c.serviceNames.join(", ") : `${c.servicesCount} assigned`,
        `Rs. ${c.totalInvoiced.toLocaleString("en-IN")}`,
        `Rs. ${c.totalReceived.toLocaleString("en-IN")}`,
        c.paymentStatus || (c.balanceDue <= 0.01 ? "Paid in full" : c.totalReceived > 0 ? "Partially Paid" : "Payment Due"),
      ]);
      drawPdfTable(
        doc,
        y,
        `3. Client Acquisition Summary (${filteredClients.length} Clients)`,
        acqCols,
        acqRows,
        reportTitle,
        selectedMonth,
        "No clients onboarded in this period."
      );

      const fileSlug = (selectedYm || "all-months").replace(/[^a-zA-Z0-9_-]/g, "_");
      finalizePdf(doc, `brand360s_sales_team_report_${fileSlug}.pdf`);
      toastSuccess("Sales Team Report Downloaded", `Sales Team PDF exported for ${selectedMonth}.`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#F4FBFD] via-white to-[#EEF9FC] border border-[#CBEAF2] rounded-2xl p-5 shadow-2xs">
      {/* Header Row: Title on Left + All Months / This Month / Last Month Dropdown on Right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
            <Download size={16} />
          </span>
          <h3 className="font-bold text-[15px] text-[#1B3260]">
            Download Sales Team Report
          </h3>
        </div>

        <div className="relative self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar size={13} className="text-[#0481A2] shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select month for sales team report"
              className="bg-transparent text-xs font-semibold text-slate-700 pr-5 outline-none appearance-none cursor-pointer"
            >
              {monthOptions.map((opt) => (
                <option key={opt.label} value={opt.label}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="text-slate-400 -ml-4 pointer-events-none" />
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 mb-4">
        Get a comprehensive report on your sales team, including:
      </p>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-5">
        {/* 5 Checklist Items */}
        <ul className="space-y-2.5 flex-1">
          {checklistItems.map((item) => (
            <li key={item} className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 fill-emerald-50" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* Right Graphic: Report Sheets + Users Team Badge */}
        <div className="shrink-0 self-center sm:pr-4">
          <svg
            width="136"
            height="114"
            viewBox="0 0 136 114"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Back Sheet */}
            <rect
              x="44"
              y="8"
              width="70"
              height="82"
              rx="6"
              fill="#E6F6FA"
              stroke="#6CC5D8"
              strokeWidth="2.5"
            />
            <line x1="56" y1="23" x2="102" y2="23" stroke="#9ADBE8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="56" y1="34" x2="102" y2="34" stroke="#9ADBE8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="56" y1="45" x2="102" y2="45" stroke="#9ADBE8" strokeWidth="3.5" strokeLinecap="round" />

            {/* Front Sheet */}
            <rect
              x="14"
              y="20"
              width="72"
              height="82"
              rx="6"
              fill="#FFFFFF"
              stroke="#7CCEE0"
              strokeWidth="2.5"
            />
            <line x1="26" y1="34" x2="72" y2="34" stroke="#68BFD3" strokeWidth="4" strokeLinecap="round" />
            <line x1="26" y1="45" x2="54" y2="45" stroke="#BCE6F0" strokeWidth="3.5" strokeLinecap="round" />
            {/* Bar chart inside front doc */}
            <rect x="26" y="75" width="9" height="16" rx="2" fill="#8CD6E6" />
            <rect x="41" y="66" width="9" height="25" rx="2" fill="#8CD6E6" />
            <rect x="56" y="71" width="9" height="20" rx="2" fill="#8CD6E6" />
            <rect x="71" y="56" width="9" height="35" rx="2" fill="#5DBAD0" />

            {/* Circular Team Icon Badge at bottom right */}
            <circle cx="102" cy="84" r="20" fill="#FFFFFF" stroke="#CBEAF2" strokeWidth="2.5" />
            <circle cx="102" cy="78" r="4.5" stroke="#0481A2" strokeWidth="2" />
            <path
              d="M93.5 92C93.5 88.5 97.2 86.5 102 86.5C106.8 86.5 110.5 88.5 110.5 92"
              stroke="#0481A2"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="92" cy="81" r="3" stroke="#0481A2" strokeWidth="1.6" />
            <circle cx="112" cy="81" r="3" stroke="#0481A2" strokeWidth="1.6" />
          </svg>
        </div>
      </div>

      {/* Full-Width Download CTA Button */}
      <button
        type="button"
        onClick={handleDownloadSalesTeamPdf}
        disabled={isDownloading}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0481A2] to-[#036B87] hover:from-[#037290] hover:to-[#025A73] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60"
      >
        {isDownloading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Download size={16} />
        )}
        <span>Download Sales Team Report (PDF)</span>
        <ChevronDown size={15} className="opacity-80" />
      </button>
    </div>
  );
}
