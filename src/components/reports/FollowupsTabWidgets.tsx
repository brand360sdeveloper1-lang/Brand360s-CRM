"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Clock,
  Filter,
  Download,
  CheckCircle2,
  Calendar,
  ChevronDown,
  Loader2,
} from "lucide-react";
import type { FollowupReportData } from "@/app/actions/reports";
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

interface FollowupAnalyticsRowProps {
  followupReport: FollowupReportData;
}

export function FollowupAnalyticsRow({ followupReport }: FollowupAnalyticsRowProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const activityTrend = followupReport.activityTrend || [];
  const statusSummary = followupReport.statusSummary || {
    total: 0,
    completed: 0,
    upcoming: 0,
    dueToday: 0,
    overdue: 0,
  };
  const conversionSummary = followupReport.conversionSummary || {
    totalFollowups: followupReport.total,
    qualifiedLeads: followupReport.activeFollowups + followupReport.clientFollowupsTotal,
    convertedClients: 0,
    qualifiedOfTotalPct: 0,
    convertedOfQualifiedPct: 0,
  };

  // Stacked Bar Chart geometry
  const width = 430;
  const height = 210;
  const padLeft = 30;
  const padRight = 12;
  const padTop = 26;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...activityTrend.map((s) => s.total), 5);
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
    const count = activityTrend.length;
    if (count === 0) return [];
    const slotW = plotW / count;
    const barW = Math.min(34, slotW * 0.58);
    return activityTrend.map((pt, idx) => {
      const cx = padLeft + slotW * idx + slotW / 2;
      const barX = cx - barW / 2;
      const completedH = (pt.completed / yMax) * plotH;
      const plannedH = (pt.planned / yMax) * plotH;
      const totalH = completedH + plannedH;
      const bottomY = padTop + plotH;

      return {
        ...pt,
        cx,
        barX,
        barW,
        completedY: bottomY - completedH,
        completedH,
        plannedY: bottomY - completedH - plannedH,
        plannedH,
        topY: bottomY - totalH,
      };
    });
  }, [activityTrend, plotW, plotH, padLeft, padTop, yMax]);

  const activeHover = hoveredIdx !== null && bars[hoveredIdx] ? bars[hoveredIdx] : null;

  // Donut Chart geometry
  const totalStatus = statusSummary.total;
  const statusItems = [
    { label: "Completed", count: statusSummary.completed, color: "#046C8A" },
    { label: "Upcoming", count: statusSummary.upcoming, color: "#8FE3EE" },
    { label: "Due Today", count: statusSummary.dueToday, color: "#F5B70A" },
    { label: "Overdue", count: statusSummary.overdue, color: "#102A5C" },
  ];

  const radius = 50;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    if (totalStatus === 0) return [];
    let accumulatedPct = 0;
    return statusItems
      .filter((s) => s.count > 0)
      .map((s) => {
        const pct = s.count / totalStatus;
        const startPct = accumulatedPct;
        accumulatedPct += pct;
        return {
          ...s,
          strokeDasharray: `${pct * circumference} ${circumference}`,
          strokeDashoffset: -startPct * circumference,
        };
      });
  }, [totalStatus, circumference, statusSummary]);

  const funnelStages = [
    {
      label: "Total Follow-ups",
      value: conversionSummary.totalFollowups,
      widthPct: 100,
      bottomWidthPct: 82,
      bg: "#046984",
      text: "#FFFFFF",
      subtext: "rgba(255,255,255,0.88)",
    },
    {
      label: "Qualified Leads",
      value: conversionSummary.qualifiedLeads,
      widthPct: 80,
      bottomWidthPct: 62,
      bg: "#26A4BA",
      text: "#FFFFFF",
      subtext: "rgba(255,255,255,0.92)",
    },
    {
      label: "Converted Clients",
      value: conversionSummary.convertedClients,
      widthPct: 60,
      bottomWidthPct: 44,
      bg: "#CBEFF6",
      text: "#0F172A",
      subtext: "#1B3260",
    },
  ];

  const funnelConnectors = [
    `${conversionSummary.qualifiedOfTotalPct.toFixed(1)}%`,
    `${conversionSummary.convertedOfQualifiedPct.toFixed(1)}%`,
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Card: Follow-up Activity Trend */}
      <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
              <BarChart3 size={16} />
            </span>
            <h3 className="font-bold text-[14.5px] text-[#1B3260]">
              Follow-up Activity Trend
            </h3>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#046C8A]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#A6E8F2]" />
              Planned
            </span>
          </div>
        </div>

        <div className="relative w-full">
          {bars.length === 0 ? (
            <div className="h-[205px] flex items-center justify-center text-xs text-slate-400">
              No follow-up trend data available
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="Follow-up Activity Trend Stacked Bar Chart"
            >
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
                    {b.completedH > 0 && (
                      <rect
                        x={b.barX}
                        y={b.completedY}
                        width={b.barW}
                        height={b.completedH}
                        rx="2"
                        fill="#046C8A"
                      />
                    )}
                    {b.plannedH > 0 && (
                      <rect
                        x={b.barX}
                        y={b.plannedY}
                        width={b.barW}
                        height={b.plannedH}
                        rx="2"
                        fill="#A6E8F2"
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
              ? `${activeHover.month}: ${activeHover.completed} Completed, ${activeHover.planned} Planned`
              : "Active follow-ups created per month (Last 6 Months)"}
          </span>
        </div>
      </div>

      {/* Middle Card: Follow-up by Status */}
      <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center gap-2 mb-3">
          <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
            <Clock size={16} />
          </span>
          <h3 className="font-bold text-[14.5px] text-[#1B3260]">Follow-up by Status</h3>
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
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-2xl font-extrabold text-slate-900 font-number tracking-tight">
                {totalStatus}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 -mt-0.5">
                Follow-ups
              </span>
            </div>
          </div>

          <div className="space-y-2.5 flex-1 min-w-0">
            {statusItems.map((item) => {
              const pct =
                totalStatus > 0 ? ((item.count / totalStatus) * 100).toFixed(1) : "0.0";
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

      {/* Right Card: Follow-up to Client Conversion */}
      <div className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center gap-2 mb-3">
          <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
            <Filter size={16} />
          </span>
          <h3 className="font-bold text-[14.5px] text-[#1B3260]">
            Follow-up to Client Conversion
          </h3>
        </div>

        <div className="relative flex items-center justify-between gap-2 py-1 flex-1 min-h-[188px]">
          <div className="w-[70%] flex flex-col items-center justify-center gap-2">
            {funnelStages.map((stage) => {
              const inset = ((100 - stage.bottomWidthPct / (stage.widthPct / 100)) / 2).toFixed(1);
              return (
                <div
                  key={stage.label}
                  className="flex flex-col items-center justify-center py-2 px-2"
                  style={{
                    width: `${stage.widthPct}%`,
                    backgroundColor: stage.bg,
                    clipPath: `polygon(0% 0%, 100% 0%, ${100 - Number(inset)}% 100%, ${inset}% 100%)`,
                    borderRadius: "4px",
                  }}
                >
                  <span
                    className="text-[10px] font-semibold leading-tight text-center"
                    style={{ color: stage.subtext }}
                  >
                    {stage.label}
                  </span>
                  <span
                    className="text-[16px] font-extrabold font-number leading-tight"
                    style={{ color: stage.text }}
                  >
                    {stage.value.toLocaleString("en-IN")}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="w-[30%] h-[165px] flex flex-col justify-around py-4">
            {funnelConnectors.map((pct, idx) => (
              <div key={idx} className="relative flex items-center justify-end pr-0.5">
                <div className="hidden sm:block flex-1 border-t border-b border-r border-dashed border-slate-300 h-6 -ml-3 rounded-r-md pointer-events-none" />
                <span className="relative z-10 px-2 py-0.5 rounded-full bg-[#E0F5F2] border border-[#BCE6E0] text-[#047857] text-[10.5px] font-bold font-number shadow-2xs whitespace-nowrap">
                  {pct}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface DownloadFollowupReportCardProps {
  followupReport: FollowupReportData;
}

export function DownloadFollowupReportCard({
  followupReport,
}: DownloadFollowupReportCardProps) {
  const { success: toastSuccess } = useToast();

  // Month options matching Financial / Client / Sales Team / Services download cards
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
    "All follow-up activities with status",
    "Client & salesperson details",
    "Purpose / notes and next action",
    "Overdue and due today follow-ups",
    "Conversion summary from follow-ups",
  ];

  const handleDownloadFollowupPdf = () => {
    setIsDownloading(true);
    try {
      const doc = createLandscapePdf();
      const reportTitle = "Follow-up Activities & Pipeline Report";
      const matchesYm = (dateStr?: string) =>
        !selectedYm || Boolean(dateStr && dateStr.startsWith(selectedYm));

      const allActivities = followupReport.activeActivities || [];
      const filteredActivities = allActivities.filter(
        (a) => matchesYm(a.createdAt) || matchesYm(a.dueDate)
      );

      const completedCount = filteredActivities.filter((a) => a.status === "Completed").length;
      const upcomingCount = filteredActivities.filter((a) => a.status === "Upcoming").length;
      const dueTodayList = filteredActivities.filter((a) => a.status === "Due Today");
      const overdueList = filteredActivities.filter((a) => a.status === "Overdue");
      const urgentList = [...overdueList, ...dueTodayList];
      const conv = followupReport.conversionSummary;

      drawPdfBanner(doc, reportTitle, selectedMonth);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Active Follow-ups: ${filteredActivities.length} (Completed: ${completedCount}, Upcoming: ${upcomingCount}, Due Today: ${dueTodayList.length}, Overdue: ${overdueList.length})   |   Total CRM Leads: ${followupReport.total.toLocaleString("en-IN")}   |   Qualified: ${conv?.qualifiedLeads ?? filteredActivities.length} -> Converted: ${conv?.convertedClients ?? 0}`,
        10,
        32
      );

      let y = 38;

      // 1. All Follow-up Activities
      const actCols: PdfCol[] = [
        { header: "#", width: 9, align: "center" },
        { header: "Source", width: 16, align: "center" },
        { header: "Company / Client", width: 48 },
        { header: "Contact Person", width: 34 },
        { header: "Salesperson", width: 26 },
        { header: "Channel & Due", width: 28 },
        { header: "Purpose / Notes", width: 56 },
        { header: "Next Action", width: 38 },
        { header: "Status", width: 22, align: "center" },
      ];
      const actRows = filteredActivities.map((act, idx) => [
        String(idx + 1),
        act.source,
        act.companyName,
        act.contactPerson,
        act.assignedTo,
        `${act.followUpType}\n${formatDateDisplay(act.dueDate)}`,
        act.notes,
        act.nextAction,
        act.status,
      ]);
      y = drawPdfTable(
        doc,
        y,
        `1. All Follow-up Activities with Status & Notes (${filteredActivities.length})`,
        actCols,
        actRows,
        reportTitle,
        selectedMonth,
        "No follow-up activities recorded for this period."
      );

      // 2. Overdue & Due Today Follow-ups
      const urgCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Source", width: 18, align: "center" },
        { header: "Company / Client", width: 58 },
        { header: "Purpose / Task", width: 70 },
        { header: "Salesperson", width: 42 },
        { header: "Due Date", width: 40 },
        { header: "Status", width: 39, align: "center" },
      ];
      const urgRows = urgentList.map((u, idx) => [
        String(idx + 1),
        u.source,
        u.companyName,
        u.purpose,
        u.assignedTo,
        formatDateDisplay(u.dueDate),
        u.status,
      ]);
      y = drawPdfTable(
        doc,
        y,
        `2. Overdue & Due Today Follow-ups (${urgentList.length})`,
        urgCols,
        urgRows,
        reportTitle,
        selectedMonth,
        "No overdue or due today follow-up tasks."
      );

      // 3. Channel Distribution & Conversion Summary
      const chCols: PdfCol[] = [
        { header: "#", width: 15, align: "center" },
        { header: "Communication Channel", width: 132 },
        { header: "Tasks Tracked", width: 65, align: "right" },
        { header: "Pipeline Share (%)", width: 65, align: "right" },
      ];
      const chRows = (followupReport.byType || []).map((b, idx) => [
        String(idx + 1),
        b.type,
        `${b.count.toLocaleString("en-IN")} tasks`,
        `${b.pct}%`,
      ]);
      drawPdfTable(
        doc,
        y,
        "3. Communication Channel Distribution",
        chCols,
        chRows,
        reportTitle,
        selectedMonth,
        "No communication channel data."
      );

      const fileSlug = (selectedYm || "all-months").replace(/[^a-zA-Z0-9_-]/g, "_");
      finalizePdf(doc, `brand360s_followup_report_${fileSlug}.pdf`);
      toastSuccess("Follow-up Report Downloaded", `Follow-up PDF exported for ${selectedMonth}.`);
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
            Download Follow-up Report
          </h3>
        </div>

        {/* Month Selector matching Financial/Client/Sales Team/Services download cards */}
        <div className="relative self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar size={13} className="text-[#0481A2] shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select month for follow-up report"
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
        Get a complete follow-up report, including:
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

        {/* Right Graphic: Calendar Sheet with Checkmark Circle */}
        <div className="shrink-0 self-center sm:pr-4">
          <svg
            width="130"
            height="108"
            viewBox="0 0 130 108"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Calendar Outline */}
            <rect
              x="14"
              y="18"
              width="86"
              height="74"
              rx="10"
              fill="#FFFFFF"
              stroke="#97DAE7"
              strokeWidth="3"
            />
            {/* Top Calendar Bar */}
            <path
              d="M14 28C14 22.4772 18.4772 18 24 18H90C95.5228 18 100 22.4772 100 28V36H14V28Z"
              fill="#BFEBF3"
            />
            {/* Calendar Rings */}
            <line x1="33" y1="10" x2="33" y2="24" stroke="#6CC5D8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="50" y1="10" x2="50" y2="24" stroke="#6CC5D8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="66" y1="10" x2="66" y2="24" stroke="#6CC5D8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="82" y1="10" x2="82" y2="24" stroke="#6CC5D8" strokeWidth="3.5" strokeLinecap="round" />

            {/* Calendar Grid Blocks */}
            <rect x="25" y="46" width="12" height="9" rx="2" fill="#BFEBF3" />
            <rect x="44" y="46" width="24" height="6" rx="2" fill="#9BDCE8" />
            <rect x="74" y="46" width="12" height="9" rx="2" fill="#BFEBF3" />

            <rect x="25" y="61" width="12" height="9" rx="2" fill="#BFEBF3" />
            <rect x="44" y="61" width="14" height="9" rx="2" fill="#BFEBF3" />
            <rect x="64" y="61" width="12" height="9" rx="2" fill="#DDF5F9" />

            <rect x="25" y="76" width="12" height="9" rx="2" fill="#DDF5F9" />
            <rect x="44" y="76" width="18" height="6" rx="2" fill="#BFEBF3" />

            {/* Checkmark Circle Overlay */}
            <circle cx="96" cy="76" r="22" fill="#FFFFFF" />
            <circle cx="96" cy="76" r="17.5" fill="#239BB1" />
            <path
              d="M88.5 76.5L93.5 81.5L104 70.5"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Full-Width Download CTA Button */}
      <button
        type="button"
        onClick={handleDownloadFollowupPdf}
        disabled={isDownloading}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0481A2] to-[#036B87] hover:from-[#037290] hover:to-[#025A73] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60"
      >
        {isDownloading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Download size={16} />
        )}
        <span>Download Follow-up Report (PDF)</span>
        <ChevronDown size={15} className="opacity-80" />
      </button>
    </div>
  );
}
