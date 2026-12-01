"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Calendar,
  CalendarX2,
  Download,
  ChevronDown,
  Loader2,
} from "lucide-react";
import type {
  ServiceRecordItem,
  ServiceStatusTrendPoint,
  ServiceStatusSummary,
  RenewalReportItem,
} from "@/app/actions/reports";
import { useToast } from "@/components/common/ToastProvider";
import {
  PdfCol,
  createLandscapePdf,
  drawPdfBanner,
  drawPdfTable,
  finalizePdf,
} from "@/lib/reports/pdf-table";

function formatDateDisplay(dateStr?: string) {
  if (!dateStr) return "—";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface ServiceStatusAndRenewalRowProps {
  serviceStatusTrend: ServiceStatusTrendPoint[];
  serviceStatusSummary: ServiceStatusSummary;
}

export function ServiceStatusAndRenewalRow({
  serviceStatusTrend,
  serviceStatusSummary,
}: ServiceStatusAndRenewalRowProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Stacked Bar Chart geometry
  const width = 430;
  const height = 210;
  const padLeft = 30;
  const padRight = 12;
  const padTop = 26;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...serviceStatusTrend.map((s) => s.total), 5);
  const yStep =
    rawMax <= 5
      ? 1
      : rawMax <= 10
      ? 2
      : rawMax <= 25
      ? 5
      : rawMax <= 60
      ? 10
      : Math.ceil(rawMax / 5 / 10) * 10;
  const yMax = Math.max(yStep * 5, Math.ceil(rawMax / yStep) * yStep);
  const yTicks = Array.from({ length: 6 }, (_, i) => i * yStep).filter((v) => v <= yMax);

  const bars = useMemo(() => {
    const count = serviceStatusTrend.length;
    if (count === 0) return [];
    const slotW = plotW / count;
    const barW = Math.min(34, slotW * 0.58);
    return serviceStatusTrend.map((pt, idx) => {
      const cx = padLeft + slotW * idx + slotW / 2;
      const barX = cx - barW / 2;
      const activeH = (pt.active / yMax) * plotH;
      const completedH = (pt.completed / yMax) * plotH;
      const delayedH = (pt.delayed / yMax) * plotH;
      const totalH = activeH + completedH + delayedH;
      const bottomY = padTop + plotH;

      return {
        ...pt,
        cx,
        barX,
        barW,
        activeY: bottomY - activeH,
        activeH,
        completedY: bottomY - activeH - completedH,
        completedH,
        delayedY: bottomY - activeH - completedH - delayedH,
        delayedH,
        topY: bottomY - totalH,
      };
    });
  }, [serviceStatusTrend, plotW, plotH, padLeft, padTop, yMax]);

  const activeHover = hoveredIdx !== null && bars[hoveredIdx] ? bars[hoveredIdx] : null;

  // Donut Chart geometry
  const totalServices = serviceStatusSummary.total;
  const statusItems = [
    { label: "Active", count: serviceStatusSummary.active, color: "#046C8A" },
    { label: "Completed", count: serviceStatusSummary.completed, color: "#8EE0EC" },
    { label: "Delayed", count: serviceStatusSummary.delayed, color: "#F5B70A" },
  ];

  const radius = 50;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    if (totalServices === 0) return [];
    let accumulatedPct = 0;
    return statusItems
      .filter((s) => s.count > 0)
      .map((s) => {
        const pct = s.count / totalServices;
        const startPct = accumulatedPct;
        accumulatedPct += pct;
        return {
          ...s,
          strokeDasharray: `${pct * circumference} ${circumference}`,
          strokeDashoffset: -startPct * circumference,
        };
      });
  }, [totalServices, circumference, serviceStatusSummary]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Card: Service Status Trend */}
      <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
              <BarChart3 size={16} />
            </span>
            <h3 className="font-bold text-[14.5px] text-[#1B3260]">Service Status Trend</h3>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#046C8A]" />
              Active
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#8EE0EC]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#F5B70A]" />
              Delayed
            </span>
          </div>
        </div>

        <div className="relative w-full">
          {bars.length === 0 ? (
            <div className="h-[205px] flex items-center justify-center text-xs text-slate-400">
              No service trend data available
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="Service Status Trend Stacked Bar Chart"
            >
              {/* Grid Lines & Y-Axis Labels */}
              {yTicks.map((tick) => {
                const y = padTop + plotH - (tick / yMax) * plotH;
                return (
                  <g key={tick}>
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
                      x={padLeft - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="10.5"
                      fontWeight="500"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Stacked Bars per Month */}
              {bars.map((b, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={b.month}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <rect
                        x={b.barX - 4}
                        y={padTop}
                        width={b.barW + 8}
                        height={plotH}
                        rx="5"
                        fill="#F1F5F9"
                      />
                    )}
                    {b.activeH > 0 && (
                      <rect
                        x={b.barX}
                        y={b.activeY}
                        width={b.barW}
                        height={b.activeH}
                        rx="2"
                        fill="#046C8A"
                      />
                    )}
                    {b.completedH > 0 && (
                      <rect
                        x={b.barX}
                        y={b.completedY}
                        width={b.barW}
                        height={b.completedH}
                        rx="2"
                        fill="#8EE0EC"
                      />
                    )}
                    {b.delayedH > 0 && (
                      <rect
                        x={b.barX}
                        y={b.delayedY}
                        width={b.barW}
                        height={b.delayedH}
                        rx="2"
                        fill="#F5B70A"
                      />
                    )}
                    <text
                      x={b.cx}
                      y={Math.min(padTop + plotH - 6, b.topY - 6)}
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      {b.total}
                    </text>
                    <text
                      x={b.cx}
                      y={height - 8}
                      textAnchor="middle"
                      fill={isHovered ? "#0F172A" : "#475569"}
                      fontSize="10"
                      fontWeight={isHovered ? "700" : "500"}
                    >
                      {b.month}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        <div className="mt-1 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
          <span>
            {activeHover
              ? `${activeHover.month}: ${activeHover.active} Active, ${activeHover.completed} Completed, ${activeHover.delayed} Delayed`
              : "Services started per month (Last 6 Months)"}
          </span>
        </div>
      </div>

      {/* Middle Card: Services by Status Donut */}
      <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center gap-2 mb-3">
          <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
            <CheckCircle2 size={16} />
          </span>
          <h3 className="font-bold text-[14.5px] text-[#1B3260]">Services by Status</h3>
        </div>

        <div className="flex items-center justify-between gap-3 py-2 flex-1">
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 140 140">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
              {donutSegments.map((seg, i) => (
                <circle
                  key={i}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-extrabold text-slate-900 font-number tracking-tight">
                {totalServices}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 -mt-0.5">
                Services
              </span>
            </div>
          </div>

          <div className="space-y-3 flex-1 min-w-0">
            {statusItems.map((item) => {
              const pct =
                totalServices > 0
                  ? ((item.count / totalServices) * 100).toFixed(1)
                  : "0.0";
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 text-xs font-semibold"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-600 truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 font-number">
                    <span className="text-slate-900 font-bold">{item.count}</span>
                    <span className="text-[11px] font-medium text-slate-400">
                      ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Card: Renewal Summary */}
      <div className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
              <Calendar size={16} />
            </span>
            <h3 className="font-bold text-[14.5px] text-[#1B3260]">Renewal Summary</h3>
          </div>

          <div className="divide-y divide-slate-100 mt-1">
            <div className="py-3 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 text-slate-600 font-medium">
                <Calendar size={14} className="text-slate-400 shrink-0" />
                <span>Renewals Due (Next 30 Days)</span>
              </span>
              <span className="font-bold font-number text-slate-900 text-sm">
                {serviceStatusSummary.renewalsDue30Days}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 text-slate-600 font-medium">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>Renewals Completed</span>
              </span>
              <span className="font-bold font-number text-slate-900 text-sm">
                {serviceStatusSummary.renewalsCompleted}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 text-slate-600 font-medium">
                <CalendarX2 size={14} className="text-rose-500 shrink-0" />
                <span>Overdue Renewals</span>
              </span>
              <span className="font-bold font-number text-rose-600 text-sm">
                {serviceStatusSummary.overdueRenewals}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] flex items-center justify-between">
          <span className="text-xs font-bold text-[#14532D]">
            Renewal Completion Rate
          </span>
          <span className="text-base font-extrabold font-number text-[#15803D]">
            {serviceStatusSummary.renewalCompletionRate}%
          </span>
        </div>
      </div>
    </div>
  );
}

interface DownloadServicesRenewalReportCardProps {
  serviceList: ServiceRecordItem[];
  serviceStatusSummary: ServiceStatusSummary;
  renewalList: RenewalReportItem[];
}

export function DownloadServicesRenewalReportCard({
  serviceList,
  serviceStatusSummary,
  renewalList,
}: DownloadServicesRenewalReportCardProps) {
  const { success: toastSuccess } = useToast();

  // Month options matching Financial / Client / Sales Team download cards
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
    "Service-wise details (active, completed, delayed)",
    "Client-wise service summary",
    "Renewal details (due, completed, overdue)",
    "Service revenue (if applicable)",
    "Upcoming renewals (next 30 / 60 / 90 days)",
  ];

  const handleDownloadServicesPdf = () => {
    setIsDownloading(true);
    try {
      const doc = createLandscapePdf();
      const reportTitle = "Services Fulfillment & Renewals Report";
      const matchesYm = (dateStr?: string) =>
        !selectedYm || Boolean(dateStr && dateStr.startsWith(selectedYm));

      const filteredServices = serviceList.filter(
        (s) => matchesYm(s.startDate) || matchesYm(s.dueDate)
      );
      const filteredRenewals = renewalList.filter((r) => matchesYm(r.renewalDate));

      const activeCount = filteredServices.filter((s) => s.status === "Active").length;
      const completedCount = filteredServices.filter((s) => s.status === "Completed").length;
      const delayedCount = filteredServices.filter((s) => s.status === "Delayed").length;
      const totalSvcRev = filteredServices.reduce((s, item) => s + item.totalAmount, 0);

      const todayMs = new Date().setHours(0, 0, 0, 0);
      const countHorizon = (days: number) =>
        renewalList.filter((r) => {
          if (r.renewalStatus === "Renewed" || r.renewalStatus === "Cancelled" || !r.renewalDate) {
            return false;
          }
          const t = new Date(r.renewalDate).setHours(0, 0, 0, 0);
          const diff = Math.ceil((t - todayMs) / (1000 * 60 * 60 * 24));
          return diff >= 0 && diff <= days;
        }).length;

      drawPdfBanner(doc, reportTitle, selectedMonth);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Services: ${filteredServices.length} (Active: ${activeCount}, Completed: ${completedCount}, Delayed: ${delayedCount}, Value: Rs. ${totalSvcRev.toLocaleString("en-IN")})   |   Renewals Completed: ${serviceStatusSummary.renewalsCompleted}   |   Upcoming 30/60/90d: ${countHorizon(30)} / ${countHorizon(60)} / ${countHorizon(90)}   |   Completion Rate: ${serviceStatusSummary.renewalCompletionRate}%`,
        10,
        32
      );

      let y = 38;

      // 1. Client-wise Service Details
      const svcCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Client / Company", width: 52 },
        { header: "Service", width: 54 },
        { header: "Category", width: 38 },
        { header: "Assigned Rep", width: 32 },
        { header: "Start Date", width: 25 },
        { header: "Due Date", width: 25 },
        { header: "Amount", width: 23, align: "right" },
        { header: "Status", width: 18, align: "center" },
      ];
      const svcRows = filteredServices.map((s, idx) => [
        String(idx + 1),
        s.companyName,
        s.serviceName,
        s.category,
        s.assignedRep || "Unassigned",
        formatDateDisplay(s.startDate),
        formatDateDisplay(s.dueDate),
        `Rs. ${s.totalAmount.toLocaleString("en-IN")}`,
        s.status,
      ]);
      y = drawPdfTable(
        doc,
        y,
        `1. Client-wise Service Fulfillment (${filteredServices.length} Services)`,
        svcCols,
        svcRows,
        reportTitle,
        selectedMonth,
        "No service records found for this period."
      );

      // 2. Renewal Details Table
      const renCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Client & Code", width: 46 },
        { header: "Service Package", width: 48 },
        { header: "Category", width: 32 },
        { header: "Salesperson", width: 30 },
        { header: "Renewal Date", width: 25 },
        { header: "Amount", width: 24, align: "right" },
        { header: "Cycle Status", width: 21, align: "center" },
        { header: "Renewal Status", width: 21, align: "center" },
        { header: "Payment Status", width: 20, align: "center" },
      ];
      const renRows = filteredRenewals.map((r, idx) => [
        String(idx + 1),
        `${r.companyName}\n${r.clientCode || "—"}`,
        r.serviceName,
        r.serviceCategory,
        r.salesperson,
        formatDateDisplay(r.renewalDate),
        `Rs. ${r.renewalAmount.toLocaleString("en-IN")}`,
        r.status,
        r.renewalStatus,
        r.paymentStatus,
      ]);
      drawPdfTable(
        doc,
        y,
        `2. Service Renewals Schedule (${filteredRenewals.length} Renewals)`,
        renCols,
        renRows,
        reportTitle,
        selectedMonth,
        "No renewals scheduled in this period."
      );

      const fileSlug = (selectedYm || "all-months").replace(/[^a-zA-Z0-9_-]/g, "_");
      finalizePdf(doc, `brand360s_services_renewals_report_${fileSlug}.pdf`);
      toastSuccess("Services & Renewals Downloaded", `Services & Renewals PDF exported for ${selectedMonth}.`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#F4FBFD] via-white to-[#EEF9FC] border border-[#CBEAF2] rounded-2xl p-5 shadow-2xs">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
            <Download size={16} />
          </span>
          <h3 className="font-bold text-[15px] text-[#1B3260]">
            Download Services &amp; Renewal Report
          </h3>
        </div>

        {/* Month Selector matching Financial/Client/Sales Team download cards */}
        <div className="relative self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar size={13} className="text-[#0481A2] shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select month for services and renewals report"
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
        Get a complete report on services and renewals, including:
      </p>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-5">
        <ul className="space-y-2.5 flex-1">
          {checklistItems.map((item) => (
            <li key={item} className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 fill-emerald-50" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* Right Illustration: Report Sheets + Circular Renewal Arrows Badge */}
        <div className="shrink-0 self-center sm:pr-4">
          <svg
            width="136"
            height="114"
            viewBox="0 0 136 114"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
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
            <rect x="26" y="75" width="9" height="16" rx="2" fill="#8CD6E6" />
            <rect x="41" y="66" width="9" height="25" rx="2" fill="#8CD6E6" />
            <rect x="56" y="71" width="9" height="20" rx="2" fill="#8CD6E6" />
            <rect x="71" y="56" width="9" height="35" rx="2" fill="#5DBAD0" />

            {/* Circular Refresh / Renewal Badge */}
            <circle cx="102" cy="84" r="20" fill="#FFFFFF" stroke="#CBEAF2" strokeWidth="2.5" />
            <path
              d="M94 82C95 77.5 99 75 103.5 75.5C106.5 75.8 109 77.6 110.2 80M110.5 76V80.5H106"
              stroke="#0481A2"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M110 86C109 90.5 105 93 100.5 92.5C97.5 92.2 95 90.4 93.8 88M93.5 92V87.5H98"
              stroke="#0481A2"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Full-Width Download CTA Button */}
      <button
        type="button"
        onClick={handleDownloadServicesPdf}
        disabled={isDownloading}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0481A2] to-[#036B87] hover:from-[#037290] hover:to-[#025A73] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60"
      >
        {isDownloading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Download size={16} />
        )}
        <span>Download Services &amp; Renewals Report (PDF)</span>
        <ChevronDown size={15} className="opacity-80" />
      </button>
    </div>
  );
}
