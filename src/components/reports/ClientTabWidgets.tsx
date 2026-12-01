"use client";

import React, { useMemo, useState } from "react";
import {
  TrendingUp,
  Target,
  Download,
  CheckCircle2,
  Calendar,
  ChevronDown,
  Loader2,
} from "lucide-react";
import type {
  ClientGrowthData,
  ConversionFunnelData,
  ClientReportItem,
  InvoiceReportItem,
  PaymentReportItem,
  RenewalReportItem,
  ClientFollowupReportItem,
} from "@/app/actions/reports";
import { useToast } from "@/components/common/ToastProvider";
import {
  PdfCol,
  createLandscapePdf,
  drawPdfBanner,
  drawPdfTable,
  finalizePdf,
} from "@/lib/reports/pdf-table";

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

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

// Smooth cubic bezier curve helper for SVG area & line chart
function buildSmoothPath(pts: { x: number; y: number }[]) {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

interface ClientGrowthAndFunnelRowProps {
  clientGrowth: ClientGrowthData[];
  conversionFunnel: ConversionFunnelData;
  totalClientsCount: number;
}

export function ClientGrowthAndFunnelRow({
  clientGrowth,
  conversionFunnel,
  totalClientsCount,
}: ClientGrowthAndFunnelRowProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const list = clientGrowth.length > 0 ? clientGrowth : [];
    return list.map((item) => ({
      month: item.month,
      cumulative:
        typeof item.cumulativeCount === "number" ? item.cumulativeCount : item.activeCount,
      newAdded: item.activeCount,
    }));
  }, [clientGrowth]);

  // SVG dimensions
  const width = 560;
  const height = 215;
  const padLeft = 36;
  const padRight = 32;
  const padTop = 44;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...series.map((s) => s.cumulative), totalClientsCount, 1);
  // Clean integer Y-axis max and ticks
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
  if (yTicks[yTicks.length - 1] < yMax) yTicks.push(yMax);

  const coords = useMemo(() => {
    if (series.length === 0) return [];
    return series.map((s, idx) => {
      const x =
        series.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (series.length - 1)) * plotW;
      const clampedY = Math.max(0, Math.min(yMax, s.cumulative));
      const y = padTop + plotH - (clampedY / yMax) * plotH;
      return { ...s, x, y };
    });
  }, [series, plotW, plotH, padLeft, padTop, yMax]);

  const linePath = useMemo(() => buildSmoothPath(coords), [coords]);
  const areaPath = useMemo(() => {
    if (coords.length === 0) return "";
    const bottomY = padTop + plotH;
    return `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${bottomY} L ${coords[0].x.toFixed(2)} ${bottomY} Z`;
  }, [linePath, coords, padTop, plotH]);

  const latestPt = coords.length > 0 ? coords[coords.length - 1] : null;
  const activeHover = hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : null;

  const funnelStages = [
    {
      label: "Total Prospects",
      value: conversionFunnel.newProspects,
      widthPct: 100,
      bottomWidthPct: 86,
      bg: "#046984",
      text: "#FFFFFF",
      subtext: "rgba(255,255,255,0.88)",
    },
    {
      label: "Contacted",
      value: conversionFunnel.contacted,
      widthPct: 82,
      bottomWidthPct: 68,
      bg: "#0891B2",
      text: "#FFFFFF",
      subtext: "rgba(255,255,255,0.92)",
    },
    {
      label: "Interested",
      value: conversionFunnel.interested,
      widthPct: 64,
      bottomWidthPct: 50,
      bg: "#7CDCEB",
      text: "#0F172A",
      subtext: "#1E293B",
    },
    {
      label: "Converted",
      value: conversionFunnel.converted,
      widthPct: 46,
      bottomWidthPct: 35,
      bg: "#D2F2F8",
      text: "#0F172A",
      subtext: "#1B3260",
    },
  ];

  const connectors = [
    {
      pct: `${conversionFunnel.contactedOfProspectsPct.toFixed(1)}%`,
      topPercent: 19,
    },
    {
      pct: `${conversionFunnel.interestedOfContactedPct.toFixed(1)}%`,
      topPercent: 48,
    },
    {
      pct: `${conversionFunnel.convertedOfInterestedPct.toFixed(1)}%`,
      topPercent: 77,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Card: Client Growth Trend */}
      <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
              <TrendingUp size={16} />
            </span>
            <h3 className="font-bold text-[15px] text-[#1B3260]">Client Growth Trend</h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Cumulative Clients (Last 6 Months)
          </span>
        </div>

        <div className="relative w-full">
          {coords.length === 0 ? (
            <div className="h-[210px] flex items-center justify-center text-xs text-slate-400">
              No client growth data available
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="Client Growth Trend Line Chart"
            >
              <defs>
                <linearGradient id="clientGrowthAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0481A2" stopOpacity="0.30" />
                  <stop offset="65%" stopColor="#22D3EE" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines & Y-Axis Ticks */}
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
                      x={padLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="11"
                      fontWeight="500"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Shaded Area */}
              <path d={areaPath} fill="url(#clientGrowthAreaGrad)" />

              {/* Smooth Trend Line */}
              <path
                d={linePath}
                fill="none"
                stroke="#0481A2"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* X-Axis Labels & Interactive Points */}
              {coords.map((pt, idx) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <g
                    key={pt.month}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {/* Invisible vertical hit zone */}
                    <rect
                      x={pt.x - 28}
                      y={padTop - 10}
                      width={56}
                      height={plotH + 35}
                      fill="transparent"
                    />
                    {/* Dashed hover guide line */}
                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={padTop + plotH}
                        stroke="#94A3B8"
                        strokeDasharray="3 3"
                        strokeWidth={1}
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5.5 : 4.5}
                      fill="#0481A2"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={height - 8}
                      textAnchor="middle"
                      fill={isHovered ? "#0F172A" : "#475569"}
                      fontSize="11"
                      fontWeight={isHovered ? "700" : "500"}
                    >
                      {pt.month}
                    </text>
                  </g>
                );
              })}

              {/* Callout Badge on Latest Month (or Hovered Point) */}
              {(activeHover || latestPt) && (() => {
                const target = activeHover || latestPt!;
                const label = `${target.cumulative} Client${target.cumulative === 1 ? "" : "s"}`;
                const badgeW = Math.max(76, label.length * 7.2 + 18);
                const badgeH = 26;
                const badgeX = Math.min(
                  width - badgeW - 4,
                  Math.max(padLeft, target.x - badgeW / 2)
                );
                const badgeY = Math.max(4, target.y - badgeH - 12);
                const tipX = Math.min(
                  badgeX + badgeW - 8,
                  Math.max(badgeX + 8, target.x)
                );

                return (
                  <g className="pointer-events-none">
                    <rect
                      x={badgeX}
                      y={badgeY}
                      width={badgeW}
                      height={badgeH}
                      rx="6"
                      fill="#046C8A"
                    />
                    <polygon
                      points={`${tipX - 5},${badgeY + badgeH} ${tipX + 5},${badgeY + badgeH} ${tipX},${badgeY + badgeH + 5}`}
                      fill="#046C8A"
                    />
                    <text
                      x={badgeX + badgeW / 2}
                      y={badgeY + 16.5}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      {label}
                    </text>
                  </g>
                );
              })()}
            </svg>
          )}
        </div>

        {/* Subtle footer note with hover breakdown */}
        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {activeHover
              ? `${activeHover.month}: ${activeHover.cumulative} total (${activeHover.newAdded} onboarded)`
              : `Total Active Clients: ${totalClientsCount}`}
          </span>
          <span className="font-semibold text-[#0481A2]">
            {series.length > 0
              ? `+${series.reduce((sum, s) => sum + s.newAdded, 0)} onboarded in last 6 months`
              : ""}
          </span>
        </div>
      </div>

      {/* Right Card: Prospect Conversion Funnel */}
      <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
              <Target size={16} />
            </span>
            <h3 className="font-bold text-[15px] text-[#1B3260]">
              Prospect Conversion Funnel
            </h3>
          </div>
          <span className="text-[11px] font-bold text-[#047857] bg-[#E0F5F2] border border-[#BCE6E0] px-2 py-0.5 rounded-full">
            {conversionFunnel.overallConversionPct.toFixed(2)}% Overall
          </span>
        </div>

        <div className="relative flex items-center justify-between gap-2 py-1 flex-1 min-h-[205px]">
          {/* Trapezoid Funnel Stack */}
          <div className="w-[72%] flex flex-col items-center justify-center gap-1.5">
            {funnelStages.map((stage) => {
              const inset = ((100 - stage.bottomWidthPct / (stage.widthPct / 100)) / 2).toFixed(1);
              return (
                <div
                  key={stage.label}
                  className="flex flex-col items-center justify-center py-1.5 px-2 transition-all"
                  style={{
                    width: `${stage.widthPct}%`,
                    backgroundColor: stage.bg,
                    clipPath: `polygon(0% 0%, 100% 0%, ${100 - Number(inset)}% 100%, ${inset}% 100%)`,
                    borderRadius: "4px",
                  }}
                >
                  <span
                    className="text-[10.5px] font-semibold leading-tight"
                    style={{ color: stage.subtext }}
                  >
                    {stage.label}
                  </span>
                  <span
                    className="text-[17px] font-extrabold font-number leading-tight"
                    style={{ color: stage.text }}
                  >
                    {stage.value.toLocaleString("en-IN")}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Right Stage-to-Stage Conversion Connector Badges */}
          <div className="relative w-[28%] h-[196px] flex flex-col justify-around py-3">
            {connectors.map((c, idx) => (
              <div key={idx} className="relative flex items-center justify-end pr-1">
                <div className="hidden sm:block flex-1 border-t border-b border-r border-dashed border-slate-300 h-6 -ml-4 rounded-r-md pointer-events-none" />
                <span className="relative z-10 px-2 py-0.5 rounded-full bg-[#E0F5F2] border border-[#BCE6E0] text-[#047857] text-[11px] font-bold font-number shadow-2xs whitespace-nowrap">
                  {c.pct}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface DownloadClientReportCardProps {
  clientList: ClientReportItem[];
  invoiceList: InvoiceReportItem[];
  paymentList: PaymentReportItem[];
  renewalList: RenewalReportItem[];
  clientFollowupsList: ClientFollowupReportItem[];
}

export function DownloadClientReportCard({
  clientList,
  invoiceList,
  paymentList,
  renewalList,
  clientFollowupsList,
}: DownloadClientReportCardProps) {
  const { success: toastSuccess } = useToast();

  // Month options matching Download Financial Report card (All Months, This Month, Last Month)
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
    "Client & company information",
    "Contact details",
    "Services and service history",
    "Invoices & payment summary",
    "Renewal details",
    "Follow-up & communication history",
    "Client status and assigned salesperson",
  ];

  const handleDownloadClientPdf = () => {
    setIsDownloading(true);
    try {
      const doc = createLandscapePdf();
      const reportTitle = "Comprehensive Client Report";
      const matchesYm = (dateStr?: string) =>
        !selectedYm || Boolean(dateStr && dateStr.startsWith(selectedYm));

      const activeCompaniesInMonth = new Set<string>();
      if (selectedYm) {
        invoiceList
          .filter((i) => matchesYm(i.issueDate))
          .forEach((i) => activeCompaniesInMonth.add(i.companyName));
        paymentList
          .filter((p) => matchesYm(p.paymentDate))
          .forEach((p) => activeCompaniesInMonth.add(p.companyName));
        renewalList
          .filter((r) => matchesYm(r.renewalDate))
          .forEach((r) => activeCompaniesInMonth.add(r.companyName));
        clientFollowupsList
          .filter((f) => matchesYm(f.dueDate || f.createdAt))
          .forEach((f) => activeCompaniesInMonth.add(f.companyName));
      }

      const filteredClients = selectedYm
        ? clientList.filter(
            (c) =>
              matchesYm(c.onboardingDate || c.createdAt) ||
              activeCompaniesInMonth.has(c.companyName)
          )
        : clientList;

      const filteredInvoices = invoiceList.filter((i) => matchesYm(i.issueDate));
      const filteredPayments = paymentList.filter((p) => matchesYm(p.paymentDate));
      const filteredRenewals = renewalList.filter((r) => matchesYm(r.renewalDate));
      const filteredFollowups = clientFollowupsList.filter((f) =>
        matchesYm(f.dueDate || f.createdAt)
      );

      drawPdfBanner(doc, reportTitle, selectedMonth);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Clients: ${filteredClients.length}   |   Invoices in Period: ${filteredInvoices.length}   |   Payments in Period: ${filteredPayments.length}   |   Renewals: ${filteredRenewals.length}   |   Follow-ups: ${filteredFollowups.length}`,
        10,
        32
      );

      let y = 38;

      // 1. Client Directory, Contact Credentials, Services & Onboarding
      const dirCols: PdfCol[] = [
        { header: "#", width: 8, align: "center" },
        { header: "Code & Company", width: 44 },
        { header: "Contact Details", width: 52 },
        { header: "Location & Tax", width: 46 },
        { header: "Salesperson & Onboarding", width: 36 },
        { header: "Services & History", width: 58 },
        { header: "Account & Payment Status", width: 33, align: "center" },
      ];
      const dirRows = filteredClients.map((c, idx) => {
        const payStat =
          c.paymentStatus ||
          (c.balanceDue <= 0.01
            ? "Paid in full"
            : c.totalReceived > 0
            ? "Partially Paid"
            : "Payment Due");
        return [
          String(idx + 1),
          [c.clientCode || "—", c.companyName, c.companyType || ""].filter(Boolean).join("\n"),
          [
            c.contactPerson || "—",
            c.phone ? `Ph: ${c.phone}` : "",
            c.email ? `Em: ${c.email}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          [c.address || "", [c.city, c.state, c.pincode].filter(Boolean).join(", ")]
            .filter(Boolean)
            .join("\n"),
          `${c.assignedRep}\nOnb: ${formatDateDisplay(c.onboardingDate || c.createdAt)}`,
          c.serviceNames && c.serviceNames.length > 0
            ? `(${c.servicesCount}) ${c.serviceNames.join(", ")}`
            : `${c.servicesCount} assigned`,
          `Acc: ${c.status}\nPay: ${payStat}`,
        ];
      });
      y = drawPdfTable(
        doc,
        y,
        `1. Client Directory, Contacts & Services (${filteredClients.length} Clients)`,
        dirCols,
        dirRows,
        reportTitle,
        selectedMonth,
        "No client records found for this period."
      );

      // 2. Client Financial & Payment Summary
      const finCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Client & Code", width: 70 },
        { header: "Assigned Rep", width: 38 },
        { header: "Contract Value", width: 35, align: "right" },
        { header: "Total Invoiced", width: 35, align: "right" },
        { header: "Payment Received", width: 35, align: "right" },
        { header: "Balance Due", width: 32, align: "right" },
        { header: "Payment Status", width: 22, align: "center" },
      ];
      const finRows = filteredClients.map((c, idx) => [
        String(idx + 1),
        `${c.companyName} (${c.clientCode || "—"})`,
        c.assignedRep,
        `Rs. ${c.contractValue.toLocaleString("en-IN")}`,
        `Rs. ${c.totalInvoiced.toLocaleString("en-IN")}`,
        `Rs. ${c.totalReceived.toLocaleString("en-IN")}`,
        `Rs. ${c.balanceDue.toLocaleString("en-IN")}`,
        c.paymentStatus ||
          (c.balanceDue <= 0.01
            ? "Paid in full"
            : c.totalReceived > 0
            ? "Partially Paid"
            : "Payment Due"),
      ]);
      y = drawPdfTable(
        doc,
        y,
        "2. Invoices & Payment Summary per Client",
        finCols,
        finRows,
        reportTitle,
        selectedMonth,
        "No client financial records found for this period."
      );

      // 3. Service Renewal Details
      const renCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Client", width: 58 },
        { header: "Service Package", width: 65 },
        { header: "Renewal Date", width: 32 },
        { header: "Amount", width: 34, align: "right" },
        { header: "Cycle Status", width: 38, align: "center" },
        { header: "Payment Status", width: 40, align: "center" },
      ];
      const renRows = filteredRenewals.map((r, idx) => [
        String(idx + 1),
        r.companyName,
        r.serviceName,
        formatDateDisplay(r.renewalDate),
        `Rs. ${r.renewalAmount.toLocaleString("en-IN")}`,
        r.renewalStatus === "Renewed" ? "Renewed" : r.status,
        r.paymentStatus,
      ]);
      y = drawPdfTable(
        doc,
        y,
        `3. Service Renewal Details (${filteredRenewals.length})`,
        renCols,
        renRows,
        reportTitle,
        selectedMonth,
        "No renewals recorded for this period."
      );

      // 4. Client Follow-up & Communication History
      const fuCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Client", width: 52 },
        { header: "Task / Purpose", width: 70 },
        { header: "Channel", width: 28 },
        { header: "Salesperson", width: 38 },
        { header: "Due Date", width: 32 },
        { header: "Notes", width: 25 },
        { header: "Status", width: 22, align: "center" },
      ];
      const fuRows = filteredFollowups.map((f, idx) => [
        String(idx + 1),
        f.companyName,
        f.title,
        f.followUpType,
        f.assignedTo,
        formatDateDisplay(f.dueDate),
        f.notes || "—",
        f.status,
      ]);
      drawPdfTable(
        doc,
        y,
        `4. Client Follow-up & Communication History (${filteredFollowups.length})`,
        fuCols,
        fuRows,
        reportTitle,
        selectedMonth,
        "No client follow-ups logged in this period."
      );

      const fileSlug = (selectedYm || "all-months").replace(/[^a-zA-Z0-9_-]/g, "_");
      finalizePdf(doc, `brand360s_client_report_${fileSlug}.pdf`);
      toastSuccess("Client Report Downloaded", `Comprehensive Client PDF exported for ${selectedMonth}.`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#F4FBFD] via-white to-[#EEF9FC] border border-[#CBEAF2] rounded-2xl p-5 shadow-2xs">
      {/* Header Row: Title on Left + All Months / This Month / Last Month dropdown on Right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[#E0F3F7] text-[#0481A2]">
            <Download size={16} />
          </span>
          <h3 className="font-bold text-[15px] text-[#1B3260]">Download Client Report</h3>
        </div>

        {/* Month Filter Dropdown matching Overview/Financial download sections */}
        <div className="relative self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar size={13} className="text-[#0481A2] shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select month for client report"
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
        Download a comprehensive client report with complete details, including:
      </p>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-5">
        {/* 7 Checklist Items */}
        <ul className="space-y-2 flex-1">
          {checklistItems.map((item) => (
            <li key={item} className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 fill-emerald-50" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* Right Illustration: Overlapping Report Sheets Graphic */}
        <div className="shrink-0 self-center sm:pr-4">
          <svg
            width="130"
            height="112"
            viewBox="0 0 130 112"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Back Document */}
            <rect
              x="44"
              y="10"
              width="70"
              height="82"
              rx="6"
              fill="#E6F6FA"
              stroke="#6CC5D8"
              strokeWidth="2.5"
            />
            <line x1="56" y1="25" x2="102" y2="25" stroke="#9ADBE8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="56" y1="36" x2="102" y2="36" stroke="#9ADBE8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="56" y1="47" x2="102" y2="47" stroke="#9ADBE8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="56" y1="58" x2="96" y2="58" stroke="#9ADBE8" strokeWidth="3.5" strokeLinecap="round" />

            {/* Front Document */}
            <rect
              x="16"
              y="22"
              width="72"
              height="82"
              rx="6"
              fill="#FFFFFF"
              stroke="#7CCEE0"
              strokeWidth="2.5"
            />
            <line x1="28" y1="36" x2="74" y2="36" stroke="#68BFD3" strokeWidth="4" strokeLinecap="round" />
            <line x1="28" y1="47" x2="58" y2="47" stroke="#BCE6F0" strokeWidth="3.5" strokeLinecap="round" />
            {/* Bar chart inside front doc */}
            <rect x="29" y="76" width="10" height="17" rx="2" fill="#8CD6E6" />
            <rect x="46" y="67" width="10" height="26" rx="2" fill="#8CD6E6" />
            <rect x="63" y="57" width="10" height="36" rx="2" fill="#8CD6E6" />
          </svg>
        </div>
      </div>

      {/* Full-Width Download CTA Button */}
      <button
        type="button"
        onClick={handleDownloadClientPdf}
        disabled={isDownloading}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0481A2] to-[#036B87] hover:from-[#037290] hover:to-[#025A73] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60"
      >
        {isDownloading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Download size={16} />
        )}
        <span>Download Client Report (PDF)</span>
        <ChevronDown size={15} className="opacity-80" />
      </button>
    </div>
  );
}
