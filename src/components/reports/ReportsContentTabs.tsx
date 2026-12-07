"use client";

import { useState, useMemo } from "react";
import { formatINR } from "@/lib/utils";
import {
  MonthlyRevenueData,
  SalespersonPerformanceData,
  ClientReportItem,
  ClientFollowupReportItem,
  ServiceProfitabilityItem,
} from "@/app/actions/reports";
import {
  createLandscapePdf,
  drawPdfBanner,
  drawPdfTable,
  PdfCol,
} from "@/lib/reports/pdf-table";
import {
  Download,
  Layers,
  Wallet,
  Users,
  Award,
  CheckSquare,
  AlertTriangle,
  FileText,
} from "lucide-react";

type TableTabKey =
  | "monthly-billing"
  | "profitability"
  | "clients"
  | "sales-team"
  | "followups";

interface ReportsContentTabsProps {
  monthlyRevenue: MonthlyRevenueData[];
  salespersonPerformance: SalespersonPerformanceData[];
  clientList?: ClientReportItem[];
  clientFollowupsList?: ClientFollowupReportItem[];
  serviceProfitability?: ServiceProfitabilityItem[];
  dateRange?: string;
}

function formatOnboardingDate(dateStr?: string) {
  if (!dateStr) return "-";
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

function formatAmountNumber(val: number) {
  return Math.round(val).toLocaleString("en-IN");
}

function formatPdfRs(val: number) {
  return `Rs. ${Math.round(val).toLocaleString("en-IN")}`;
}

export function ReportsContentTabs({
  monthlyRevenue,
  salespersonPerformance,
  clientList = [],
  clientFollowupsList = [],
  serviceProfitability = [],
  dateRange = "last-30-days",
}: ReportsContentTabsProps) {
  const [activeTab, setActiveTab] = useState<TableTabKey>("profitability");
  const [profitabilityMode, setProfitabilityMode] = useState<"service" | "client">("service");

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

  const validEmployees = useMemo(() => {
    const isCeo = (e: SalespersonPerformanceData) => {
      const name = (e.name || "").toLowerCase();
      const email = (e.email || "").toLowerCase();
      const role = (e.role || "").toLowerCase();
      return (
        name === "ceo" ||
        name.includes("ceo") ||
        email === "brand360s.developer2@gmail.com" ||
        email.includes("developer2") ||
        role === "admin" ||
        role === "administrator"
      );
    };
    return (salespersonPerformance || []).filter((e) => !isCeo(e));
  }, [salespersonPerformance]);

  const monthlyTotals = useMemo(() => {
    return monthlyRevenue.reduce(
      (acc, curr) => ({
        invoiced: acc.invoiced + curr.invoiced,
        received: acc.received + curr.received,
        paymentDue: acc.paymentDue + curr.paymentDue,
      }),
      { invoiced: 0, received: 0, paymentDue: 0 }
    );
  }, [monthlyRevenue]);

  const overallMonthlyCollectionRate =
    monthlyTotals.invoiced > 0
      ? Math.min(100, Math.round((monthlyTotals.received / monthlyTotals.invoiced) * 100))
      : 0;

  const profitabilityRows = useMemo(() => {
    if (profitabilityMode === "service") return serviceProfitability;
    return Object.values(
      serviceProfitability.reduce<
        Record<string, ServiceProfitabilityItem & { serviceCount: number; serviceNames: string[] }>
      >((acc, row) => {
        if (!acc[row.clientId]) {
          acc[row.clientId] = {
            ...row,
            id: row.clientId,
            serviceCount: 1,
            serviceNames: [row.serviceName],
          };
        } else {
          const existing = acc[row.clientId];
          existing.invoicedAmount += row.invoicedAmount;
          existing.gstAmount += row.gstAmount;
          existing.taxAmount += row.taxAmount;
          existing.vendorPayment += row.vendorPayment;
          existing.companyProfit += row.companyProfit;
          existing.paidTillNow += row.paidTillNow;
          existing.serviceCount += 1;
          existing.serviceNames.push(row.serviceName);
          existing.profitMargin =
            existing.invoicedAmount > 0
              ? Math.round((existing.companyProfit / existing.invoicedAmount) * 1000) / 10
              : 0;
        }
        return acc;
      }, {})
    )
      .map((item) => ({
        ...item,
        serviceName:
          item.serviceCount === 1
            ? item.serviceNames[0]
            : `${item.serviceCount} Services (${item.serviceNames.join(", ")})`,
      }))
      .sort((a, b) => b.invoicedAmount - a.invoicedAmount || a.clientName.localeCompare(b.clientName));
  }, [serviceProfitability, profitabilityMode]);

  const profitabilityTotals = useMemo(() => {
    const totals = profitabilityRows.reduce(
      (acc, r) => ({
        invoicedAmount: acc.invoicedAmount + r.invoicedAmount,
        gstAmount: acc.gstAmount + r.gstAmount,
        taxAmount: acc.taxAmount + r.taxAmount,
        vendorPayment: acc.vendorPayment + r.vendorPayment,
        companyProfit: acc.companyProfit + r.companyProfit,
        paidTillNow: acc.paidTillNow + r.paidTillNow,
      }),
      { invoicedAmount: 0, gstAmount: 0, taxAmount: 0, vendorPayment: 0, companyProfit: 0, paidTillNow: 0 }
    );
    const margin =
      totals.invoicedAmount > 0
        ? Math.round((totals.companyProfit / totals.invoicedAmount) * 1000) / 10
        : 0;
    return { ...totals, margin };
  }, [profitabilityRows]);

  const clientTotals = useMemo(() => {
    const settled = clientList.filter((c) => c.balanceDue <= 0.01).length;
    const partial = clientList.filter((c) => c.balanceDue > 0.01 && c.totalReceived > 0).length;
    const unpaid = clientList.filter((c) => c.balanceDue > 0.01 && c.totalReceived <= 0).length;
    const invoiced = clientList.reduce((s, c) => s + c.totalInvoiced, 0);
    const received = clientList.reduce((s, c) => s + c.totalReceived, 0);
    const due = clientList.reduce((s, c) => s + c.balanceDue, 0);
    const active = clientList.filter((c) => c.status === "Active").length;
    const servicesCount = clientList.reduce((s, c) => s + c.servicesCount, 0);
    return { settled, partial, unpaid, invoiced, received, due, active, servicesCount };
  }, [clientList]);

  const salesTotals = useMemo(() => {
    return validEmployees.reduce(
      (acc, sp) => ({
        invoicesCount: acc.invoicesCount + (sp.invoicesCount || 0),
        paidInvoicesCount: acc.paidInvoicesCount + (sp.paidInvoicesCount || 0),
        invoiceAmount: acc.invoiceAmount + (sp.totalRevenue || 0),
        servicesAssigned: acc.servicesAssigned + (sp.servicesAssigned || 0),
        activeServicesCount: acc.activeServicesCount + (sp.activeServicesCount || 0),
        completedServicesCount: acc.completedServicesCount + (sp.completedServicesCount || 0),
        delayedServicesCount: acc.delayedServicesCount + (sp.delayedServicesCount || 0),
        servicesAmount: acc.servicesAmount + (sp.servicesAmount || 0),
        redFlagsCount: acc.redFlagsCount + (sp.redFlagsCount || 0),
        pendingFollowupsCount: acc.pendingFollowupsCount + (sp.pendingFollowupsCount || 0),
        clientFollowupsTotal: acc.clientFollowupsTotal + (sp.clientFollowupsTotal || 0),
        clientFollowupsCompleted: acc.clientFollowupsCompleted + (sp.clientFollowupsCompleted || 0),
        leadFollowupsTotal: acc.leadFollowupsTotal + (sp.leadFollowupsTotal || 0),
        leadFollowupsCompleted: acc.leadFollowupsCompleted + (sp.leadFollowupsCompleted || 0),
        dues: acc.dues + (sp.pendingReceivables || 0),
      }),
      {
        invoicesCount: 0,
        paidInvoicesCount: 0,
        invoiceAmount: 0,
        servicesAssigned: 0,
        activeServicesCount: 0,
        completedServicesCount: 0,
        delayedServicesCount: 0,
        servicesAmount: 0,
        redFlagsCount: 0,
        pendingFollowupsCount: 0,
        clientFollowupsTotal: 0,
        clientFollowupsCompleted: 0,
        leadFollowupsTotal: 0,
        leadFollowupsCompleted: 0,
        dues: 0,
      }
    );
  }, [validEmployees]);

  const followupStats = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    let completed = 0;
    let pending = 0;
    let overdue = 0;
    const byAssignee = new Map<string, number>();
    const byType = new Map<string, number>([
      ["Call", 0],
      ["Zoom", 0],
      ["Direct Meeting", 0],
    ]);

    clientFollowupsList.forEach((cf) => {
      const st = (cf.status || "Pending").toLowerCase();
      if (st === "completed") completed++;
      else if (cf.dueDate && cf.dueDate < todayStr) overdue++;
      else pending++;

      const rep = cf.assignedTo || "Unassigned";
      byAssignee.set(rep, (byAssignee.get(rep) || 0) + 1);
      const rawType = (cf.followUpType || "Call").trim();
      const lower = rawType.toLowerCase();
      const normalizedChannel =
        lower === "call" || lower === "phone call"
          ? "Call"
          : lower.includes("zoom")
          ? "Zoom"
          : lower === "direct meeting" || lower === "meeting" || lower === "in-person"
          ? "Direct Meeting"
          : rawType;
      byType.set(normalizedChannel, (byType.get(normalizedChannel) || 0) + 1);
    });

    const coreChannels = ["Call", "Zoom", "Direct Meeting"];
    const orderedTypes: [string, number][] = [
      ...coreChannels.map((c): [string, number] => [c, byType.get(c) || 0]),
      ...Array.from(byType.entries())
        .filter(([k, v]) => !coreChannels.includes(k) && v > 0)
        .sort((a, b) => b[1] - a[1]),
    ];

    return {
      total: clientFollowupsList.length,
      completed,
      pending,
      overdue,
      byAssignee: Array.from(byAssignee.entries()).sort((a, b) => b[1] - a[1]),
      byType: orderedTypes,
    };
  }, [clientFollowupsList]);

  // PDF Download Generators (Table format with calculations & totals)
  const downloadMonthlyBillingPdf = () => {
    const doc = createLandscapePdf();
    const title = "Monthly Collection & Billing Summary";
    drawPdfBanner(doc, title, dateRangeLabel);

    const cols: PdfCol[] = [
      { header: "#", width: 14, align: "center" },
      { header: "Billing Month", width: 65, align: "left" },
      { header: "Total Invoiced (Rs.)", width: 52, align: "right" },
      { header: "Payment Received (Rs.)", width: 54, align: "right" },
      { header: "Payment Due (Rs.)", width: 52, align: "right" },
      { header: "Collection Rate", width: 40, align: "right" },
    ];
    const rows = monthlyRevenue.map((m, idx) => [
      String(idx + 1),
      m.month,
      formatPdfRs(m.invoiced),
      formatPdfRs(m.received),
      formatPdfRs(m.paymentDue),
      `${m.collectionRate}%`,
    ]);
    if (monthlyRevenue.length > 0) {
      rows.push([
        "",
        `TOTAL (${monthlyRevenue.length} Months)`,
        formatPdfRs(monthlyTotals.invoiced),
        formatPdfRs(monthlyTotals.received),
        formatPdfRs(monthlyTotals.paymentDue),
        `${overallMonthlyCollectionRate}%`,
      ]);
    }
    drawPdfTable(
      doc,
      32,
      `Monthly Billing Ledger (${monthlyRevenue.length} Months)`,
      cols,
      rows,
      title,
      dateRangeLabel,
      "No financial records found."
    );
    doc.save(`brand360s_monthly_billing_${dateRange}.pdf`);
  };

  const downloadProfitabilityPdf = () => {
    const doc = createLandscapePdf();
    const modeTitle =
      profitabilityMode === "service"
        ? "Client & Service Profitability (By Client & Service)"
        : "Client & Service Profitability (By Client Summary)";
    drawPdfBanner(doc, modeTitle, dateRangeLabel);

    const cols: PdfCol[] = [
      { header: "#", width: 10, align: "center" },
      { header: "Client / Company", width: 44, align: "left" },
      { header: "Service", width: 51, align: "left" },
      { header: "Invoiced", width: 25, align: "right" },
      { header: "GST (18%)", width: 23, align: "right" },
      { header: "Tax (24%)", width: 23, align: "right" },
      { header: "Vendor Pay", width: 24, align: "right" },
      { header: "Co. Profit", width: 27, align: "right" },
      { header: "Paid Now", width: 27, align: "right" },
      { header: "Margin", width: 23, align: "right" },
    ];
    const rows = profitabilityRows.map((r, i) => [
      String(i + 1),
      r.clientName,
      r.serviceName,
      formatAmountNumber(r.invoicedAmount),
      formatAmountNumber(r.gstAmount),
      formatAmountNumber(r.taxAmount),
      formatAmountNumber(r.vendorPayment),
      formatAmountNumber(r.companyProfit),
      formatAmountNumber(r.paidTillNow),
      `${r.profitMargin.toFixed(1)}%`,
    ]);
    if (profitabilityRows.length > 0) {
      rows.push([
        "",
        `TOTAL (${dateRangeLabel})`,
        "",
        formatAmountNumber(profitabilityTotals.invoicedAmount),
        formatAmountNumber(profitabilityTotals.gstAmount),
        formatAmountNumber(profitabilityTotals.taxAmount),
        formatAmountNumber(profitabilityTotals.vendorPayment),
        formatAmountNumber(profitabilityTotals.companyProfit),
        formatAmountNumber(profitabilityTotals.paidTillNow),
        `${profitabilityTotals.margin.toFixed(1)}%`,
      ]);
    }
    drawPdfTable(
      doc,
      32,
      `${modeTitle} - Values in Rs.`,
      cols,
      rows,
      modeTitle,
      dateRangeLabel,
      "No profitability records found."
    );
    doc.save(`brand360s_profitability_${profitabilityMode}_${dateRange}.pdf`);
  };

  const downloadClientDirectoryPdf = () => {
    const doc = createLandscapePdf();
    const title = "Client Financial Directory & Ledger";
    drawPdfBanner(doc, title, dateRangeLabel);

    const cols: PdfCol[] = [
      { header: "#", width: 10, align: "center" },
      { header: "Client / Company", width: 48, align: "left" },
      { header: "Code", width: 24, align: "left" },
      { header: "Assigned Rep", width: 32, align: "left" },
      { header: "Onboarding", width: 28, align: "left" },
      { header: "Svcs", width: 17, align: "center" },
      { header: "Invoiced (Rs.)", width: 32, align: "right" },
      { header: "Received (Rs.)", width: 32, align: "right" },
      { header: "Due (Rs.)", width: 28, align: "right" },
      { header: "Status", width: 26, align: "center" },
    ];
    const rows = clientList.map((c, i) => [
      String(i + 1),
      c.companyName,
      c.clientCode || "-",
      c.assignedRep,
      formatOnboardingDate(c.onboardingDate || c.createdAt),
      String(c.servicesCount),
      formatAmountNumber(c.totalInvoiced),
      formatAmountNumber(c.totalReceived),
      formatAmountNumber(c.balanceDue),
      c.balanceDue <= 0.01 ? "Settled" : c.totalReceived > 0 ? "Partially Paid" : "Payment Due",
    ]);
    if (clientList.length > 0) {
      rows.push([
        "",
        `TOTAL (${clientList.length} Accounts)`,
        "",
        "",
        "",
        String(clientTotals.servicesCount),
        formatAmountNumber(clientTotals.invoiced),
        formatAmountNumber(clientTotals.received),
        formatAmountNumber(clientTotals.due),
        "",
      ]);
    }
    drawPdfTable(
      doc,
      32,
      `Client Financial Directory (${clientList.length} Accounts)`,
      cols,
      rows,
      title,
      dateRangeLabel,
      "No client records found."
    );
    doc.save(`brand360s_client_directory_${dateRange}.pdf`);
  };

  const downloadSalesTeamPdf = () => {
    const doc = createLandscapePdf();
    const title = "Salesperson Performance & Red Flags";
    drawPdfBanner(doc, title, dateRangeLabel);

    const cols: PdfCol[] = [
      { header: "#", width: 8, align: "center" },
      { header: "Salesperson", width: 25, align: "left" },
      { header: "Inv", width: 11, align: "center" },
      { header: "Paid", width: 11, align: "center" },
      { header: "Inv Amt", width: 21, align: "right" },
      { header: "Svcs", width: 11, align: "center" },
      { header: "Act/Cmp/Del", width: 22, align: "center" },
      { header: "Svc Amt", width: 21, align: "right" },
      { header: "Client FU", width: 18, align: "center" },
      { header: "Lead FU", width: 20, align: "center" },
      { header: "Flags", width: 12, align: "center" },
      { header: "Red Flag Details", width: 57, align: "left" },
      { header: "Dues", width: 22, align: "right" },
    ];
    const rows = validEmployees.map((sp, i) => [
      String(i + 1),
      sp.name,
      String(sp.invoicesCount),
      String(sp.paidInvoicesCount),
      formatAmountNumber(sp.totalRevenue),
      String(sp.servicesAssigned),
      `${sp.activeServicesCount}/${sp.completedServicesCount}/${sp.delayedServicesCount}`,
      formatAmountNumber(sp.servicesAmount),
      `${sp.clientFollowupsCompleted}/${sp.clientFollowupsTotal}`,
      `${sp.leadFollowupsCompleted}/${sp.leadFollowupsTotal}`,
      String(sp.redFlagsCount),
      sp.redFlagText,
      formatAmountNumber(sp.pendingReceivables),
    ]);
    if (validEmployees.length > 0) {
      rows.push([
        "",
        `TOTAL (${dateRangeLabel})`,
        String(salesTotals.invoicesCount),
        String(salesTotals.paidInvoicesCount),
        formatAmountNumber(salesTotals.invoiceAmount),
        String(salesTotals.servicesAssigned),
        `${salesTotals.activeServicesCount}/${salesTotals.completedServicesCount}/${salesTotals.delayedServicesCount}`,
        formatAmountNumber(salesTotals.servicesAmount),
        `${salesTotals.clientFollowupsCompleted}/${salesTotals.clientFollowupsTotal}`,
        `${salesTotals.leadFollowupsCompleted}/${salesTotals.leadFollowupsTotal}`,
        String(salesTotals.redFlagsCount),
        "-",
        formatAmountNumber(salesTotals.dues),
      ]);
    }
    drawPdfTable(
      doc,
      32,
      `Salesperson Performance & Red Flags (${dateRangeLabel})`,
      cols,
      rows,
      title,
      dateRangeLabel,
      "No salesperson records found."
    );
    doc.save(`brand360s_sales_team_performance_${dateRange}.pdf`);
  };

  const downloadClientFollowupsPdf = () => {
    const doc = createLandscapePdf();
    const title = "Client Follow-up Tasks Report";
    drawPdfBanner(doc, title, dateRangeLabel);

    const cols: PdfCol[] = [
      { header: "#", width: 12, align: "center" },
      { header: "Client", width: 52, align: "left" },
      { header: "Title / Purpose", width: 85, align: "left" },
      { header: "Assigned To", width: 42, align: "left" },
      { header: "Type", width: 26, align: "center" },
      { header: "Due Date", width: 32, align: "center" },
      { header: "Status", width: 28, align: "center" },
    ];
    const rows = clientFollowupsList.map((cf, i) => [
      String(i + 1),
      cf.companyName,
      cf.title,
      cf.assignedTo,
      cf.followUpType,
      cf.dueDate || "-",
      cf.status,
    ]);
    drawPdfTable(
      doc,
      32,
      `Client Follow-up Tasks (${clientFollowupsList.length} Tasks)`,
      cols,
      rows,
      title,
      dateRangeLabel,
      "No client follow-up records found."
    );
    doc.save(`brand360s_client_followups_${dateRange}.pdf`);
  };

  const tabs: { key: TableTabKey; label: string; icon: any }[] = [
    { key: "profitability", label: "Client & Service Profitability", icon: Layers },
    { key: "monthly-billing", label: "Monthly Collection & Billing", icon: Wallet },
    { key: "clients", label: "Client Directory & Ledger", icon: Users },
    { key: "sales-team", label: "Sales Team Performance", icon: Award },
    { key: "followups", label: "Client Follow-up Tasks", icon: CheckSquare },
  ];

  const maxMonthlyBar = Math.max(
    1,
    ...monthlyRevenue.map((m) => Math.max(m.invoiced, m.received))
  );

  return (
    <div className="space-y-4">
      {/* Tab Bar above Tab Boards */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-1.5 shadow-2xs inline-flex flex-wrap items-center gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? "bg-[#0481A2] text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Monthly Collection & Billing (Summary Statement + Monthly Bars + Download PDF) */}
      {activeTab === "monthly-billing" && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden animate-in fade-in duration-150">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Monthly Collection &amp; Billing Summary
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0481A2]/10 text-[#0481A2] border border-[#0481A2]/20">
                  {dateRangeLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Executive billing summary &amp; monthly invoiced vs received comparison
              </p>
            </div>
            <button
              type="button"
              onClick={downloadMonthlyBillingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
            </button>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Particulars / Amount Statement */}
            <div className="lg:col-span-5 border border-slate-200/80 rounded-xl p-4 bg-slate-50/40 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100/90 text-[11px] font-bold text-[#1B3260] uppercase tracking-wide">
                  <span>Particulars</span>
                  <span>Amount (&#8377;)</span>
                </div>
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100 text-xs">
                  <span className="font-semibold text-slate-800">Total Invoiced ({monthlyRevenue.length} Months)</span>
                  <span className="font-extrabold font-number text-slate-900">
                    {formatAmountNumber(monthlyTotals.invoiced)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100 text-xs">
                  <span className="text-slate-600">Less: Payment Due (Outstanding)</span>
                  <span className="font-bold font-number text-rose-600">
                    ({formatAmountNumber(monthlyTotals.paymentDue)})
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-50 text-xs mt-1">
                  <span className="font-bold text-slate-900">Payment Received</span>
                  <span className="font-extrabold font-number text-emerald-700">
                    {formatAmountNumber(monthlyTotals.received)}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Overall Collection Rate</span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-[#0481A2] border border-sky-200 font-extrabold font-number">
                  {overallMonthlyCollectionRate}%
                </span>
              </div>
            </div>

            {/* Monthly Visual Bars */}
            <div className="lg:col-span-7 border border-slate-200/80 rounded-xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#1B3260]">Monthly Invoiced vs Received</span>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#243E76]" />
                    Invoiced
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#0481A2]" />
                    Received
                  </span>
                </div>
              </div>

              {monthlyRevenue.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">No monthly data found.</div>
              ) : (
                <div className="space-y-3 my-auto">
                  {monthlyRevenue.map((m) => (
                    <div key={m.month} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">{m.month}</span>
                        <div className="flex items-center gap-3 font-number text-[11px]">
                          <span className="text-slate-600">
                            Inv: <strong className="text-slate-900">{formatINR(m.invoiced)}</strong>
                          </span>
                          <span className="text-emerald-700 font-bold">
                            Rec: {formatINR(m.received)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0481A2] font-bold">
                            {m.collectionRate}%
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#243E76] rounded-full transition-all"
                            style={{ width: `${Math.max(3, (m.invoiced / maxMonthlyBar) * 100)}%` }}
                          />
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0481A2] rounded-full transition-all"
                            style={{ width: `${Math.max(m.received > 0 ? 3 : 0, (m.received / maxMonthlyBar) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Client & Service Profitability (Particulars Card matching Image 2 + Profit Bars + Download PDF) */}
      {activeTab === "profitability" && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden animate-in fade-in duration-150">
          <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Layers size={18} className="text-[#0481A2]" />
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Client &amp; Service Profitability &ndash; {dateRangeLabel}
                </h3>
              </div>
              <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setProfitabilityMode("service")}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    profitabilityMode === "service"
                      ? "bg-[#0481A2] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  By Client &amp; Service
                </button>
                <button
                  type="button"
                  onClick={() => setProfitabilityMode("client")}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    profitabilityMode === "client"
                      ? "bg-[#0481A2] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  By Client (Summary)
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={downloadProfitabilityPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start lg:self-auto cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
            </button>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left: Particulars / Amount Statement (matching 2nd uploaded image) */}
            <div className="lg:col-span-5 border border-slate-200/80 rounded-xl p-4 bg-slate-50/40 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100/90 text-[11px] font-bold text-[#1B3260]">
                  <span>Particulars</span>
                  <span>Amount (&#8377;)</span>
                </div>
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100 text-xs">
                  <span className="font-semibold text-slate-900">Total Sales (Invoiced Revenue)</span>
                  <span className="font-extrabold font-number text-slate-900">
                    {formatAmountNumber(profitabilityTotals.invoicedAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 text-xs">
                  <span className="text-slate-600">Less: GST (18%)</span>
                  <span className="font-bold font-number text-rose-600">
                    ({formatAmountNumber(profitabilityTotals.gstAmount)})
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 text-xs">
                  <span className="text-slate-600">Less: Tax (24%)</span>
                  <span className="font-bold font-number text-rose-600">
                    ({formatAmountNumber(profitabilityTotals.taxAmount)})
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 text-xs">
                  <span className="text-slate-600">Less: Vendor Payments</span>
                  <span className="font-bold font-number text-rose-600">
                    ({formatAmountNumber(profitabilityTotals.vendorPayment)})
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-50 text-xs mt-1">
                  <span className="font-extrabold text-slate-900">Company Benefit (Profit)</span>
                  <span className="font-extrabold font-number text-emerald-700">
                    {formatAmountNumber(profitabilityTotals.companyProfit)}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/80 grid grid-cols-2 gap-3 text-xs">
                <div className="bg-white rounded-lg p-2.5 border border-slate-200/70">
                  <span className="text-[11px] text-slate-500 block">Paid Till Now</span>
                  <span className="font-extrabold text-[#0481A2] font-number text-sm">
                    {formatINR(profitabilityTotals.paidTillNow)}
                  </span>
                </div>
                <div className="bg-white rounded-lg p-2.5 border border-slate-200/70">
                  <span className="text-[11px] text-slate-500 block">Profit Margin</span>
                  <span className="font-extrabold text-emerald-700 font-number text-sm">
                    {profitabilityTotals.margin.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Top Profit Bars */}
            <div className="lg:col-span-7 border border-slate-200/80 rounded-xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#1B3260]">
                  {profitabilityMode === "service"
                    ? `Top Service Profit Breakdown (${profitabilityRows.length} Services)`
                    : `Client-Wise Profit Breakdown (${profitabilityRows.length} Clients)`}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  Full table in Download PDF
                </span>
              </div>

              <div className="space-y-3 my-auto">
                {profitabilityRows.slice(0, 6).map((row) => {
                  const maxInv = Math.max(1, profitabilityRows[0]?.invoicedAmount || 1);
                  const invPct = (row.invoicedAmount / maxInv) * 100;
                  const profitPct = (Math.max(0, row.companyProfit) / maxInv) * 100;
                  return (
                    <div key={row.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-800 truncate">
                          {row.clientName}
                          {profitabilityMode === "service" && (
                            <span className="font-normal text-slate-500"> &bull; {row.serviceName}</span>
                          )}
                        </span>
                        <div className="flex items-center gap-2 shrink-0 font-number text-[11px]">
                          <span className="text-slate-600">{formatINR(row.invoicedAmount)}</span>
                          <span className="font-bold text-emerald-700">
                            Profit: {formatINR(row.companyProfit)}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden relative">
                        <div
                          className="h-full bg-sky-200 rounded-full"
                          style={{ width: `${Math.max(2, invPct)}%` }}
                        />
                        <div
                          className="h-full bg-[#0481A2] rounded-full absolute top-0 left-0"
                          style={{ width: `${Math.max(0, profitPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Client Directory & Ledger (Total Count KPIs + Settlement & Client Bars + Download PDF) */}
      {activeTab === "clients" && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden animate-in fade-in duration-150">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
            <div>
              <h3 className="font-bold text-sm text-[#1B3260]">
                Client Financial Directory &amp; Ledger Summary
              </h3>
              <p className="text-xs text-slate-500">
                Account counts, settlement distribution, and per-client invoiced vs received progress
              </p>
            </div>
            <button
              type="button"
              onClick={downloadClientDirectoryPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Total Client Accounts</span>
                <span className="text-xl font-black text-slate-900 font-number block mt-0.5">
                  {clientList.length}
                </span>
              </div>
              <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-emerald-700 block">Active Accounts</span>
                <span className="text-xl font-black text-emerald-900 font-number block mt-0.5">
                  {clientTotals.active}
                </span>
              </div>
              <div className="bg-sky-50/60 border border-sky-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-[#0481A2] block">Services Assigned</span>
                <span className="text-xl font-black text-[#1B3260] font-number block mt-0.5">
                  {clientTotals.servicesCount}
                </span>
              </div>
              <div className="bg-amber-50/60 border border-amber-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-amber-700 block">Dues Pending</span>
                <span className="text-xl font-black text-amber-900 font-number block mt-0.5">
                  {clientTotals.partial + clientTotals.unpaid}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Ledger Totals & Status Counts */}
              <div className="lg:col-span-5 border border-slate-200/80 rounded-xl p-4 bg-slate-50/40 space-y-3">
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 text-[11px] font-bold text-[#1B3260]">
                  <span>Client Ledger Totals</span>
                  <span>Amount (&#8377;)</span>
                </div>
                <div className="flex justify-between px-3 py-1.5 text-xs border-b border-slate-100">
                  <span className="text-slate-600">Total Invoiced</span>
                  <span className="font-bold font-number text-slate-900">{formatINR(clientTotals.invoiced)}</span>
                </div>
                <div className="flex justify-between px-3 py-1.5 text-xs border-b border-slate-100">
                  <span className="text-slate-600">Payment Received</span>
                  <span className="font-bold font-number text-emerald-700">{formatINR(clientTotals.received)}</span>
                </div>
                <div className="flex justify-between px-3 py-1.5 text-xs border-b border-slate-100">
                  <span className="text-slate-600">Total Balance Due</span>
                  <span className="font-bold font-number text-amber-700">{formatINR(clientTotals.due)}</span>
                </div>
                <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Settled: {clientTotals.settled}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                    Partially Paid: {clientTotals.partial}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                    Unpaid: {clientTotals.unpaid}
                  </span>
                </div>
              </div>

              {/* Client Payment Progress Bars */}
              <div className="lg:col-span-7 border border-slate-200/80 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#1B3260] mb-1">
                  <span>Collection Progress by Client</span>
                  <span className="text-[11px] font-normal text-slate-400">Download PDF for full ledger</span>
                </div>
                {clientList.map((c) => {
                  const pct =
                    c.totalInvoiced > 0
                      ? Math.min(100, Math.round((c.totalReceived / c.totalInvoiced) * 100))
                      : 0;
                  return (
                    <div key={c.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          {c.companyName}{" "}
                          <span className="text-[10px] font-normal text-slate-400">({c.assignedRep})</span>
                        </span>
                        <span className="font-number text-[11px] text-slate-600">
                          <strong className="text-emerald-700">{formatINR(c.totalReceived)}</strong> /{" "}
                          {formatINR(c.totalInvoiced)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0481A2] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Sales Team Performance (Total Counts + Visual Rep Scorecards + Download PDF) */}
      {activeTab === "sales-team" && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden animate-in fade-in duration-150">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Users size={18} className="text-[#0481A2]" />
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Salesperson Performance &amp; Red Flags &ndash; {dateRangeLabel}
                </h3>
                <p className="text-xs text-slate-500">
                  Team totals, service status distribution, red flags, and pending dues
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={downloadSalesTeamPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Team Summary Counts */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Invoices (Paid / Total)</span>
                <span className="text-lg font-black text-slate-900 font-number block mt-0.5">
                  {salesTotals.paidInvoicesCount} / {salesTotals.invoicesCount}
                </span>
                <span className="text-[11px] text-slate-500 font-number">
                  {formatINR(salesTotals.invoiceAmount)}
                </span>
              </div>
              <div className="bg-sky-50/60 border border-sky-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-[#0481A2] block">Services Status</span>
                <span className="text-lg font-black text-[#1B3260] font-number block mt-0.5">
                  {salesTotals.servicesAssigned} Assigned
                </span>
                <span className="text-[11px] text-slate-600 font-number">
                  {salesTotals.activeServicesCount} Act &bull; {salesTotals.completedServicesCount} Comp &bull;{" "}
                  {salesTotals.delayedServicesCount} Del
                </span>
              </div>
              <div className="bg-indigo-50/60 border border-indigo-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-indigo-700 block">Client Follow-ups</span>
                <span className="text-lg font-black text-indigo-950 font-number block mt-0.5">
                  {salesTotals.clientFollowupsCompleted} / {salesTotals.clientFollowupsTotal} Done
                </span>
                <span className="text-[11px] text-indigo-700 font-number">
                  {salesTotals.pendingFollowupsCount} Pending
                </span>
              </div>
              <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-emerald-700 block">Lead Follow-ups</span>
                <span className="text-lg font-black text-emerald-900 font-number block mt-0.5">
                  {salesTotals.leadFollowupsCompleted.toLocaleString("en-IN")} /{" "}
                  {salesTotals.leadFollowupsTotal.toLocaleString("en-IN")}
                </span>
                <span className="text-[11px] text-emerald-700">Completed / Received</span>
              </div>
              <div className="bg-rose-50/60 border border-rose-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-rose-700 block">Red Flags &amp; Dues</span>
                <span className="text-lg font-black text-rose-700 font-number block mt-0.5">
                  {salesTotals.redFlagsCount} Flags
                </span>
                <span className="text-[11px] text-amber-800 font-bold font-number">
                  Dues: {formatINR(salesTotals.dues)}
                </span>
              </div>
            </div>

            {/* Individual Salesperson Visual Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {validEmployees.map((sp, idx) => {
                const totalS = Math.max(1, sp.servicesAssigned);
                const actW = (sp.activeServicesCount / totalS) * 100;
                const compW = (sp.completedServicesCount / totalS) * 100;
                const delW = (sp.delayedServicesCount / totalS) * 100;
                const cfuPct =
                  sp.clientFollowupsTotal > 0
                    ? Math.round((sp.clientFollowupsCompleted / sp.clientFollowupsTotal) * 100)
                    : 0;
                const lfuPct =
                  sp.leadFollowupsTotal > 0
                    ? Math.round((sp.leadFollowupsCompleted / sp.leadFollowupsTotal) * 100)
                    : 0;

                return (
                  <div
                    key={sp.id}
                    className="border border-slate-200/90 rounded-xl p-4 bg-white shadow-2xs flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-[#0481A2] text-white text-xs font-bold flex items-center justify-center">
                          S{idx + 1}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{sp.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {sp.invoicesCount} Invoices ({sp.paidInvoicesCount} Paid)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#1B3260] font-number">
                        {formatINR(sp.totalRevenue)}
                      </span>
                    </div>

                    {/* Stacked Service Status Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                        <span>Services ({sp.servicesAssigned})</span>
                        <span className="font-number">{formatINR(sp.servicesAmount)}</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                        <div className="bg-emerald-500 h-full" style={{ width: `${actW}%` }} title={`Active: ${sp.activeServicesCount}`} />
                        <div className="bg-sky-500 h-full" style={{ width: `${compW}%` }} title={`Completed: ${sp.completedServicesCount}`} />
                        <div className="bg-rose-500 h-full" style={{ width: `${delW}%` }} title={`Delayed: ${sp.delayedServicesCount}`} />
                      </div>
                      <div className="flex justify-between text-[10px] font-semibold">
                        <span className="text-emerald-700">Active: {sp.activeServicesCount}</span>
                        <span className="text-sky-700">Completed: {sp.completedServicesCount}</span>
                        <span className="text-rose-700">Delayed: {sp.delayedServicesCount}</span>
                      </div>
                    </div>

                    {/* Client & Lead Follow-up Completion */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      <div className="bg-slate-50/80 rounded-lg p-2 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-500 block">
                          Client Follow-ups
                        </span>
                        <span className="text-xs font-extrabold text-[#1B3260] font-number">
                          {sp.clientFollowupsCompleted} / {sp.clientFollowupsTotal} Done
                        </span>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full bg-[#0481A2] rounded-full"
                            style={{ width: `${cfuPct}%` }}
                          />
                        </div>
                      </div>
                      <div className="bg-slate-50/80 rounded-lg p-2 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-500 block">
                          Lead Follow-ups
                        </span>
                        <span className="text-xs font-extrabold text-emerald-700 font-number">
                          {sp.leadFollowupsCompleted.toLocaleString("en-IN")} /{" "}
                          {sp.leadFollowupsTotal.toLocaleString("en-IN")}
                        </span>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${Math.max(sp.leadFollowupsCompleted > 0 ? 4 : 0, lfuPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      {sp.redFlagsCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                          <AlertTriangle size={12} />
                          <span>{sp.redFlagText}</span>
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-semibold">No Red Flags</span>
                      )}
                      <span className="font-number font-bold text-slate-800">
                        Dues: {formatINR(sp.pendingReceivables)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 5. Client Follow-up Tasks (Total Counts + Assignee & Channel Bars + Download PDF) */}
      {activeTab === "followups" && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden animate-in fade-in duration-150">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-[#0481A2]" />
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Client Follow-up Tasks ({followupStats.total})
                </h3>
                <p className="text-xs text-slate-500">
                  Follow-up status summary, assignee workload, and channel distribution
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={downloadClientFollowupsPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Total Tasks</span>
                <span className="text-xl font-black text-slate-900 font-number block mt-0.5">
                  {followupStats.total}
                </span>
              </div>
              <div className="bg-amber-50/60 border border-amber-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-amber-700 block">Pending</span>
                <span className="text-xl font-black text-amber-900 font-number block mt-0.5">
                  {followupStats.pending}
                </span>
              </div>
              <div className="bg-rose-50/60 border border-rose-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-rose-700 block">Overdue</span>
                <span className="text-xl font-black text-rose-800 font-number block mt-0.5">
                  {followupStats.overdue}
                </span>
              </div>
              <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3.5">
                <span className="text-[11px] font-semibold text-emerald-700 block">Completed</span>
                <span className="text-xl font-black text-emerald-900 font-number block mt-0.5">
                  {followupStats.completed}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200/80 rounded-xl p-4 space-y-2.5">
                <span className="text-xs font-bold text-[#1B3260] block">Tasks by Assignee</span>
                {followupStats.byAssignee.length === 0 ? (
                  <p className="text-xs text-slate-400">No tasks assigned.</p>
                ) : (
                  followupStats.byAssignee.map(([name, cnt]) => {
                    const pct = followupStats.total > 0 ? Math.round((cnt / followupStats.total) * 100) : 0;
                    return (
                      <div key={name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-800">{name}</span>
                          <span className="font-number font-bold text-slate-700">
                            {cnt} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#0481A2] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border border-slate-200/80 rounded-xl p-4 space-y-2.5">
                <span className="text-xs font-bold text-[#1B3260] block">Tasks by Channel Type</span>
                {followupStats.byType.length === 0 ? (
                  <p className="text-xs text-slate-400">No follow-up channels found.</p>
                ) : (
                  followupStats.byType.map(([type, cnt]) => {
                    const pct = followupStats.total > 0 ? Math.round((cnt / followupStats.total) * 100) : 0;
                    return (
                      <div key={type} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-800">{type}</span>
                          <span className="font-number font-bold text-slate-700">
                            {cnt} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#243E76] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
