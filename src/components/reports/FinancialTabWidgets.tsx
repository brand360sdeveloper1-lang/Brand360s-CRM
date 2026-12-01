"use client";

import { useState, useMemo } from "react";
import {
  TrendingUp,
  Clock,
  Banknote,
  Download,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useToast } from "@/components/common/ToastProvider";
import {
  PdfCol,
  createLandscapePdf,
  drawPdfBanner,
  drawPdfTable,
  finalizePdf,
} from "@/lib/reports/pdf-table";
import {
  MonthlyRevenueData,
  InvoiceStatusBreakdown,
  OverviewKpis,
  ClientReportItem,
  PaymentReportItem,
  InvoiceReportItem,
  SalespersonPerformanceData,
} from "@/app/actions/reports";

function formatShortINR(val: number): string {
  if (val === 0) return "₹0";
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `₹${val}`;
}

interface InvoicedVsCollectedRowProps {
  trendData: MonthlyRevenueData[];
  invoiceStatus: InvoiceStatusBreakdown;
}

export function InvoicedVsCollectedAndInvoiceStatusRow({
  trendData,
  invoiceStatus,
}: InvoicedVsCollectedRowProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const bars =
    trendData && trendData.length > 0
      ? trendData
      : [{ month: "Nov 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 }];

  const maxVal = Math.max(...bars.map((b) => Math.max(b.invoiced, b.received)), 50000);
  const yCeiling = Math.ceil((maxVal * 1.18) / 50000) * 50000;

  // SVG dimensions
  const chartW = 620;
  const chartH = 215;
  const padL = 50;
  const padR = 16;
  const padT = 26;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const yTicks = [0, yCeiling * 0.25, yCeiling * 0.5, yCeiling * 0.75, yCeiling].map((v) =>
    Math.round(v)
  );
  const getY = (val: number) => padT + plotH - (val / yCeiling) * plotH;

  // Donut calculations
  const totalInv = invoiceStatus.total;
  const pctStr = (count: number) =>
    totalInv > 0 ? `${((count / totalInv) * 100).toFixed(1)}%` : "0.0%";

  const statusItems = [
    { label: "Paid", count: invoiceStatus.paid, color: "#0481A2" },
    { label: "Partially Paid", count: invoiceStatus.partiallyPaid, color: "#56CCF2" },
    { label: "Pending", count: invoiceStatus.pending, color: "#16284F" },
    { label: "Overdue", count: invoiceStatus.overdue, color: "#F59E0B" },
    { label: "Draft", count: invoiceStatus.draft, color: "#E2E8F0" },
  ];

  const radius = 56;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;
  const donutSegments = statusItems.map((item) => {
    const pct = totalInv > 0 ? item.count / totalInv : 0;
    const strokeDasharray = `${pct * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativePct * circumference;
    cumulativePct += pct;
    return { ...item, strokeDasharray, strokeDashoffset };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* LEFT: Invoiced vs Collected Trend Grouped Bar Chart */}
      <div className="lg:col-span-7 xl:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[#0481A2]" />
            <h3 className="font-bold text-sm sm:text-base text-[#1B3260] tracking-tight">
              Invoiced vs Collected Trend
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5 text-slate-700">
              <span className="w-3 h-3 rounded-sm bg-[#0481A2]" />
              <span>Invoiced</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <span className="w-3 h-3 rounded-sm bg-[#9EE5F2]" />
              <span>Collected</span>
            </div>
          </div>
        </div>

        <div className="relative w-full pt-3">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto overflow-visible select-none"
          >
            {/* Gridlines & Y labels */}
            {yTicks.map((tick, i) => {
              const y = getY(tick);
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="#F1F5F9"
                    strokeWidth="1.2"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="text-[10px] fill-slate-400 font-medium font-number"
                  >
                    {formatShortINR(tick)}
                  </text>
                </g>
              );
            })}

            {/* Grouped Bars */}
            {bars.map((b, idx) => {
              const groupW = plotW / bars.length;
              const centerX = padL + groupW * idx + groupW / 2;
              const barW = Math.min(28, Math.max(14, groupW * 0.28));
              const gap = 4;

              const invH = Math.max(b.invoiced > 0 ? 4 : 0, (b.invoiced / yCeiling) * plotH);
              const colH = Math.max(b.received > 0 ? 4 : 0, (b.received / yCeiling) * plotH);

              const invX = centerX - barW - gap / 2;
              const colX = centerX + gap / 2;
              const invY = padT + plotH - invH;
              const colY = padT + plotH - colH;

              return (
                <g
                  key={b.month}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  {/* Invoiced bar */}
                  <rect
                    x={invX}
                    y={invY}
                    width={barW}
                    height={invH}
                    rx="4"
                    fill="#0481A2"
                    className="transition-opacity duration-150 hover:opacity-90"
                  />
                  {b.invoiced > 0 && (
                    <text
                      x={invX + barW / 2}
                      y={invY - 5}
                      textAnchor="middle"
                      className="text-[9.5px] fill-slate-800 font-bold font-number"
                    >
                      {formatShortINR(b.invoiced)}
                    </text>
                  )}

                  {/* Collected bar */}
                  <rect
                    x={colX}
                    y={colY}
                    width={barW}
                    height={colH}
                    rx="4"
                    fill="#9EE5F2"
                    className="transition-opacity duration-150 hover:opacity-90"
                  />
                  {b.received > 0 && (
                    <text
                      x={colX + barW / 2}
                      y={colY - 5}
                      textAnchor="middle"
                      className="text-[9.5px] fill-slate-700 font-bold font-number"
                    >
                      {formatShortINR(b.received)}
                    </text>
                  )}

                  {/* X-axis month label */}
                  <text
                    x={centerX}
                    y={chartH - 10}
                    textAnchor="middle"
                    className="text-[10.5px] fill-slate-500 font-semibold"
                  >
                    {b.month}
                  </text>
                </g>
              );
            })}
          </svg>

          {hoveredIdx !== null && bars[hoveredIdx] && (
            <div className="absolute top-2 right-3 z-20 pointer-events-none px-3 py-2 bg-slate-900 text-white rounded-xl shadow-lg text-[11px]">
              <div className="font-bold text-slate-200 border-b border-slate-700 pb-1 mb-1">
                {bars[hoveredIdx].month}
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#38BDF8]">Invoiced:</span>
                <span className="font-bold font-number">{formatINR(bars[hoveredIdx].invoiced)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-emerald-300">Collected:</span>
                <span className="font-bold font-number">{formatINR(bars[hoveredIdx].received)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Invoice Status Donut Card */}
      <div className="lg:col-span-5 xl:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Clock size={16} className="text-[#0481A2]" />
          <h3 className="font-bold text-sm sm:text-base text-[#1B3260] tracking-tight">
            Invoice Status
          </h3>
        </div>

        <div className="flex items-center justify-between gap-3 py-4 flex-1">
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
              <span className="text-[11px] font-semibold text-slate-500 -mt-0.5">Invoices</span>
            </div>
          </div>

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
      </div>
    </div>
  );
}

interface PaymentSummaryAndDownloadProps {
  overviewKpis: OverviewKpis;
  invoiceStatus: InvoiceStatusBreakdown;
  monthlyRevenue: MonthlyRevenueData[];
  clientList: ClientReportItem[];
  paymentList: PaymentReportItem[];
  invoiceList: InvoiceReportItem[];
  salespersonPerformance: SalespersonPerformanceData[];
}

export function PaymentSummaryAndDownloadFinancialRow({
  overviewKpis,
  invoiceStatus,
  monthlyRevenue,
  clientList,
  paymentList,
  invoiceList,
  salespersonPerformance,
}: PaymentSummaryAndDownloadProps) {
  const { success: toastSuccess } = useToast();

  // Month options matching Overview downloading report section (All Months, This Month, Last Month)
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

  const handleDownloadFinancialPdf = () => {
    setIsDownloading(true);
    try {
      const doc = createLandscapePdf();
      const reportTitle = "Comprehensive Financial & Billing Report";
      const filterByYm = (dateStr?: string) => !selectedYm || Boolean(dateStr && dateStr.startsWith(selectedYm));

      const filteredInvs = invoiceList.filter((inv) => filterByYm(inv.issueDate));
      const filteredPmts = paymentList.filter((p) => filterByYm(p.paymentDate));
      const periodInvoiced = filteredInvs.reduce((s, i) => s + i.totalAmount, 0);
      const periodReceived = filteredPmts.reduce((s, p) => s + p.amount, 0);
      const periodDue = filteredInvs.reduce((s, i) => s + i.balanceDue, 0);
      const periodOverdue = filteredInvs.filter((i) => i.isOverdue).reduce((s, i) => s + i.balanceDue, 0);
      const periodPartial = filteredInvs
        .filter((i) => i.status === "Partially Paid" && i.balanceDue > 0)
        .reduce((s, i) => s + i.amountPaid, 0);
      const periodRate =
        periodInvoiced > 0 ? Math.min(100, Math.round((periodReceived / periodInvoiced) * 100)) : 0;

      drawPdfBanner(doc, reportTitle, selectedMonth);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Invoiced: Rs. ${periodInvoiced.toLocaleString("en-IN")}   |   Payment Received: Rs. ${periodReceived.toLocaleString("en-IN")}   |   Partially Paid (Received): Rs. ${periodPartial.toLocaleString("en-IN")}   |   Outstanding Dues: Rs. ${periodDue.toLocaleString("en-IN")}   |   Overdue: Rs. ${periodOverdue.toLocaleString("en-IN")}   |   Collection Rate: ${periodRate}%`,
        10,
        32
      );

      let y = 38;

      // 1. Invoice Details & Status
      const invCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Invoice #", width: 36 },
        { header: "Client & Code", width: 56 },
        { header: "Issue Date", width: 25 },
        { header: "Due Date", width: 25 },
        { header: "Total Amount", width: 32, align: "right" },
        { header: "Amount Paid", width: 32, align: "right" },
        { header: "Balance Due", width: 32, align: "right" },
        { header: "Status", width: 29, align: "center" },
      ];
      const invRows = filteredInvs.map((inv, idx) => [
        String(idx + 1),
        inv.invoiceNumber,
        `${inv.companyName} (${inv.clientCode})`,
        inv.issueDate || "—",
        inv.dueDate || "—",
        `Rs. ${inv.totalAmount.toLocaleString("en-IN")}`,
        `Rs. ${inv.amountPaid.toLocaleString("en-IN")}`,
        `Rs. ${inv.balanceDue.toLocaleString("en-IN")}`,
        inv.status,
      ]);
      y = drawPdfTable(
        doc,
        y,
        `1. Invoice Details & Status (${filteredInvs.length} Invoices)`,
        invCols,
        invRows,
        reportTitle,
        selectedMonth,
        "No invoices recorded for the selected month."
      );

      // 2. Payment Transactions & Receipts
      const pmtCols: PdfCol[] = [
        { header: "#", width: 9, align: "center" },
        { header: "Client & Code", width: 46 },
        { header: "Payment Date", width: 24 },
        { header: "Amount Paid", width: 28, align: "right" },
        { header: "Payment Method", width: 32 },
        { header: "Transaction Ref", width: 32 },
        { header: "Allocated Invoices", width: 36 },
        { header: "Recorded / Verified By", width: 34 },
        { header: "Notes", width: 18 },
        { header: "Status", width: 18, align: "center" },
      ];
      const pmtRows = filteredPmts.map((p, idx) => [
        String(idx + 1),
        `${p.companyName} (${p.clientCode})`,
        p.paymentDate || "—",
        `Rs. ${p.amount.toLocaleString("en-IN")}`,
        p.paymentMethod || "—",
        p.transactionRef || "—",
        p.allocatedInvoices || "On Account",
        `Rec: ${p.recordedBy || "—"}\nVer: ${p.verifiedBy || "—"}`,
        p.notes || "—",
        p.status,
      ]);
      y = drawPdfTable(
        doc,
        y,
        `2. Payment Transactions & Receipts (${filteredPmts.length} Receipts)`,
        pmtCols,
        pmtRows,
        reportTitle,
        selectedMonth,
        "No verified payment receipts for the selected month."
      );

      // 3. Client-wise Financial Summary (consistent live balanceDue & Payment Status)
      const activeCompaniesInMonth = new Set([
        ...filteredInvs.map((i) => i.companyName),
        ...filteredPmts.map((p) => p.companyName),
      ]);
      const scopedClients = selectedYm
        ? clientList.filter(
            (c) =>
              filterByYm(c.onboardingDate || c.createdAt) ||
              activeCompaniesInMonth.has(c.companyName)
          )
        : clientList;
      const clCols: PdfCol[] = [
        { header: "#", width: 10, align: "center" },
        { header: "Company Name & Code", width: 64 },
        { header: "Assigned Rep", width: 35 },
        { header: "Contract Value", width: 34, align: "right" },
        { header: "Total Invoiced", width: 34, align: "right" },
        { header: "Payment Received", width: 34, align: "right" },
        { header: "Balance Due", width: 34, align: "right" },
        { header: "Payment Status", width: 32, align: "center" },
      ];
      const clRows = scopedClients.map((c, idx) => [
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
        `3. Client-wise Financial Summary (${scopedClients.length} Clients)`,
        clCols,
        clRows,
        reportTitle,
        selectedMonth,
        "No client financial activity in this period."
      );

      // 4. Salesperson-wise Revenue (CEO excluded)
      if (salespersonPerformance.length > 0) {
        const spCols: PdfCol[] = [
          { header: "#", width: 12, align: "center" },
          { header: "Salesperson", width: 65 },
          { header: "Converted Clients", width: 36, align: "center" },
          { header: "Total Invoiced", width: 42, align: "right" },
          { header: "Collected Revenue", width: 42, align: "right" },
          { header: "Pending Due", width: 42, align: "right" },
          { header: "Collection Eff.", width: 38, align: "right" },
        ];
        const spRows = salespersonPerformance.map((sp, idx) => [
          String(idx + 1),
          sp.name,
          String(sp.convertedClients),
          `Rs. ${sp.totalRevenue.toLocaleString("en-IN")}`,
          `Rs. ${sp.collectedRevenue.toLocaleString("en-IN")}`,
          `Rs. ${sp.pendingReceivables.toLocaleString("en-IN")}`,
          `${sp.collectionEfficiency}%`,
        ]);
        y = drawPdfTable(
          doc,
          y,
          "4. Salesperson-wise Revenue Breakdown",
          spCols,
          spRows,
          reportTitle,
          selectedMonth,
          "No salesperson revenue data."
        );
      }

      // 5. Monthly Billing Summary
      const mbCols: PdfCol[] = [
        { header: "#", width: 15, align: "center" },
        { header: "Billing Month", width: 70 },
        { header: "Total Invoiced", width: 50, align: "right" },
        { header: "Payment Received", width: 50, align: "right" },
        { header: "Balance Due", width: 50, align: "right" },
        { header: "Collection Rate", width: 42, align: "right" },
      ];
      const mbRows = monthlyRevenue.map((m, idx) => [
        String(idx + 1),
        m.month,
        `Rs. ${m.invoiced.toLocaleString("en-IN")}`,
        `Rs. ${m.received.toLocaleString("en-IN")}`,
        `Rs. ${m.paymentDue.toLocaleString("en-IN")}`,
        `${m.collectionRate}%`,
      ]);
      drawPdfTable(
        doc,
        y,
        "5. Monthly Collection & Billing Summary",
        mbCols,
        mbRows,
        reportTitle,
        selectedMonth,
        "No monthly billing records."
      );

      finalizePdf(
        doc,
        `brand360s_financial_report_${selectedMonth.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.pdf`
      );
      toastSuccess("Financial Report Downloaded", `Comprehensive Financial PDF exported for ${selectedMonth}.`);
    } catch (err) {
      console.error("Financial PDF download error:", err);
    } finally {
      setIsDownloading(false);
    }
  };

  const summaryRows = [
    { label: "Payment Received", value: formatINR(overviewKpis.revenueCollected) },
    { label: "Partially Paid (Received)", value: formatINR(overviewKpis.partiallyPaidReceived) },
    { label: "Outstanding Dues", value: formatINR(overviewKpis.outstandingDues) },
    { label: "Overdue Amount", value: formatINR(overviewKpis.overdueAmount) },
  ];

  const checklistItems = [
    "Invoice details and status",
    "Payment transactions and receipts",
    "Outstanding and overdue dues",
    "Collection summary and rate",
    "Client-wise financial summary",
    "Salesperson-wise revenue (if applicable)",
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* LEFT SIDE: Payment Summary (Image 2) */}
      <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <div className="w-7 h-7 rounded-lg bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center shrink-0">
              <Banknote size={15} />
            </div>
            <h3 className="font-bold text-sm sm:text-base text-[#1B3260] tracking-tight">
              Payment Summary
            </h3>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between py-2.5 text-xs sm:text-[13px]"
              >
                <span className="text-slate-600 font-medium">{row.label}</span>
                <span className="font-bold text-slate-900 font-number">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 bg-emerald-50/90 border border-emerald-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs sm:text-[13px] font-bold text-slate-800">Collection Rate</span>
          <span className="text-sm sm:text-base font-extrabold text-emerald-700 font-number">
            {overviewKpis.collectionRate}%
          </span>
        </div>
      </div>

      {/* RIGHT SIDE: Download Financial Report (Image 3 + All Months / This Month / Last Month at top) */}
      <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
        <div>
          {/* Top Header with Month Selector (All Months, This Month, Last Month) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center shrink-0">
                <Download size={15} />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-[#1B3260] tracking-tight">
                Download Financial Report
              </h3>
            </div>

            <div className="relative inline-flex items-center self-start sm:self-auto">
              <div className="absolute left-2.5 text-slate-500 pointer-events-none">
                <Calendar size={13} />
              </div>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="pl-7 pr-6 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#0481A2] appearance-none"
                aria-label="Select month for financial report download"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.label} value={opt.label}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="absolute right-2 text-slate-400 pointer-events-none text-[10px]">
                ▼
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 mb-3">
            Get a comprehensive financial report, including:
          </p>

          {/* Checklist + Report Graphic Illustration */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <ul className="space-y-2">
              {checklistItems.map((item) => (
                <li key={item} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Decorative Report Sheets Illustration matching mockup */}
            <div className="hidden sm:flex items-center justify-center shrink-0 pr-2">
              <svg viewBox="0 0 110 92" className="w-24 h-20 overflow-visible">
                <rect
                  x="26"
                  y="6"
                  width="64"
                  height="74"
                  rx="6"
                  fill="#F8FAFC"
                  stroke="#93C5FD"
                  strokeWidth="2"
                />
                <line x1="38" y1="20" x2="78" y2="20" stroke="#BFDBFE" strokeWidth="3" strokeLinecap="round" />
                <line x1="38" y1="30" x2="78" y2="30" stroke="#BFDBFE" strokeWidth="3" strokeLinecap="round" />
                <line x1="38" y1="40" x2="78" y2="40" stroke="#BFDBFE" strokeWidth="3" strokeLinecap="round" />
                <rect
                  x="10"
                  y="16"
                  width="64"
                  height="72"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#7DD3FC"
                  strokeWidth="2.2"
                />
                <line x1="20" y1="28" x2="54" y2="28" stroke="#7DD3FC" strokeWidth="3" strokeLinecap="round" />
                <line x1="20" y1="37" x2="42" y2="37" stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round" />
                <rect x="22" y="64" width="8" height="14" rx="1.5" fill="#38BDF8" />
                <rect x="35" y="56" width="8" height="22" rx="1.5" fill="#0481A2" />
                <rect x="48" y="48" width="8" height="30" rx="1.5" fill="#0481A2" />
              </svg>
            </div>
          </div>
        </div>

        {/* Bottom CTA Button */}
        <button
          type="button"
          onClick={handleDownloadFinancialPdf}
          disabled={isDownloading}
          className="mt-4 w-full py-2.5 px-4 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs sm:text-sm font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Download size={15} />
          <span>Download Financial Report (PDF)</span>
          <span className="text-[10px] opacity-80">▼</span>
        </button>
      </div>
    </div>
  );
}
