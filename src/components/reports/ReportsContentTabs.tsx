"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";
import {
  MonthlyRevenueData,
  SalespersonPerformanceData,
  ServiceBreakdownData,
  ClientGrowthData,
  ClientReportItem,
  PaymentReportItem,
  InvoiceReportItem,
  RenewalReportItem,
  ClientFollowupReportItem,
  FollowupReportData,
  InvoiceStatusBreakdown,
  OverviewKpis,
  ConversionFunnelData,
  ProspectStatusBreakdown,
  ServiceRecordItem,
  ServiceStatusTrendPoint,
  ServiceStatusSummary,
} from "@/app/actions/reports";
import {
  InvoicedVsCollectedAndInvoiceStatusRow,
  PaymentSummaryAndDownloadFinancialRow,
} from "@/components/reports/FinancialTabWidgets";
import {
  ClientGrowthAndFunnelRow,
  DownloadClientReportCard,
} from "@/components/reports/ClientTabWidgets";
import {
  SalesPerformanceAndProspectStatusRow,
  DownloadSalesTeamReportCard,
} from "@/components/reports/SalesTeamTabWidgets";
import {
  ServiceStatusAndRenewalRow,
  DownloadServicesRenewalReportCard,
} from "@/components/reports/ServicesRenewalsTabWidgets";
import {
  FollowupAnalyticsRow,
  DownloadFollowupReportCard,
} from "@/components/reports/FollowupsTabWidgets";
import {
  FileSpreadsheet,
  Search,
  ArrowRight,
  PhoneCall,
  Mail,
  Calendar,
  MessageSquare,
  User,
  CreditCard,
  RefreshCw,
} from "lucide-react";

export type ReportSubTab =
  | "financial"
  | "clients"
  | "sales-team"
  | "services-renewals"
  | "followups";

interface ReportsContentTabsProps {
  activeTab: ReportSubTab;
  monthlyRevenue: MonthlyRevenueData[];
  sixMonthTrend?: MonthlyRevenueData[];
  invoiceStatus?: InvoiceStatusBreakdown;
  overviewKpis?: OverviewKpis;
  conversionFunnel?: ConversionFunnelData;
  prospectStatusBreakdown?: ProspectStatusBreakdown;
  salespersonPerformance: SalespersonPerformanceData[];
  serviceBreakdown: ServiceBreakdownData[];
  serviceList?: ServiceRecordItem[];
  serviceStatusTrend?: ServiceStatusTrendPoint[];
  serviceStatusSummary?: ServiceStatusSummary;
  clientGrowth: ClientGrowthData[];
  clientList?: ClientReportItem[];
  paymentList?: PaymentReportItem[];
  invoiceList?: InvoiceReportItem[];
  renewalList?: RenewalReportItem[];
  clientFollowupsList?: ClientFollowupReportItem[];
  followupReport?: FollowupReportData;
  dateRange?: string;
}

function formatOnboardingDate(dateStr?: string) {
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

export function ReportsContentTabs({
  activeTab,
  monthlyRevenue,
  sixMonthTrend = [],
  invoiceStatus,
  overviewKpis,
  conversionFunnel,
  prospectStatusBreakdown,
  salespersonPerformance,
  serviceBreakdown,
  serviceList = [],
  serviceStatusTrend = [],
  serviceStatusSummary,
  clientGrowth = [],
  clientList = [],
  paymentList = [],
  invoiceList = [],
  renewalList = [],
  clientFollowupsList = [],
  followupReport,
  dateRange = "last-30-days",
}: ReportsContentTabsProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const exportTabCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const escapeCell = (val: string | number | undefined | null) => {
      if (val === undefined || val === null) return '""';
      return `"${String(val).replace(/"/g, '""')}"`;
    };
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredMonthly = useMemo(() => {
    if (!searchQuery.trim()) return monthlyRevenue;
    const q = searchQuery.toLowerCase();
    return monthlyRevenue.filter((m) => m.month.toLowerCase().includes(q));
  }, [monthlyRevenue, searchQuery]);

  const filteredPayments = useMemo(() => {
    if (!searchQuery.trim()) return paymentList;
    const q = searchQuery.toLowerCase();
    return paymentList.filter(
      (p) =>
        p.companyName.toLowerCase().includes(q) ||
        p.paymentMethod.toLowerCase().includes(q) ||
        p.transactionRef.toLowerCase().includes(q)
    );
  }, [paymentList, searchQuery]);

  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) return clientList;
    const q = searchQuery.toLowerCase();
    return clientList.filter(
      (c) =>
        c.companyName.toLowerCase().includes(q) ||
        (c.clientCode && c.clientCode.toLowerCase().includes(q)) ||
        c.assignedRep.toLowerCase().includes(q)
    );
  }, [clientList, searchQuery]);

  const filteredEmployees = useMemo(() => {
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

    const validEmployees = (salespersonPerformance || []).filter((e) => !isCeo(e));
    if (!searchQuery.trim()) return validEmployees;
    const q = searchQuery.toLowerCase();
    return validEmployees.filter(
      (e) => e.name.toLowerCase().includes(q) || e.role.toLowerCase().includes(q)
    );
  }, [salespersonPerformance, searchQuery]);

  const filteredServices = useMemo(() => {
    if (!searchQuery.trim()) return serviceBreakdown;
    const q = searchQuery.toLowerCase();
    return serviceBreakdown.filter(
      (s) => s.serviceName.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  }, [serviceBreakdown, searchQuery]);

  const filteredServiceRecords = useMemo(() => {
    if (!searchQuery.trim()) return serviceList;
    const q = searchQuery.toLowerCase();
    return serviceList.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        s.serviceName.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q)
    );
  }, [serviceList, searchQuery]);

  const filteredRenewals = useMemo(() => {
    if (!searchQuery.trim()) return renewalList;
    const q = searchQuery.toLowerCase();
    return renewalList.filter(
      (r) =>
        r.companyName.toLowerCase().includes(q) ||
        r.serviceName.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [renewalList, searchQuery]);

  const monthlyTotals = useMemo(() => {
    return filteredMonthly.reduce(
      (acc, curr) => ({
        invoiced: acc.invoiced + curr.invoiced,
        received: acc.received + curr.received,
        paymentDue: acc.paymentDue + curr.paymentDue,
      }),
      { invoiced: 0, received: 0, paymentDue: 0 }
    );
  }, [filteredMonthly]);

  const overallMonthlyCollectionRate =
    monthlyTotals.invoiced > 0
      ? Math.min(100, Math.round((monthlyTotals.received / monthlyTotals.invoiced) * 100))
      : 0;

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

  return (
    <div className="space-y-4">
      {/* Live Search inside active tab */}
      {activeTab !== "followups" && (
        <div className="flex justify-end">
          <div className="relative w-full sm:w-72">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${
                activeTab === "financial"
                  ? "months or payments"
                  : activeTab === "clients"
                  ? "clients or reps"
                  : activeTab === "sales-team"
                  ? "salespeople"
                  : "services or renewals"
              }...`}
              className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#0481A2] transition-colors"
            />
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 1: Financial Reports & Verified Payment Ledger */}
      {/* ============================================================== */}
      {activeTab === "financial" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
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
                  Real-time invoice generation, verified payment receipts, and outstanding dues
                </p>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_financial_report",
                    ["Month", "Total Invoiced", "Payments Received", "Payment Due", "Collection Rate %"],
                    monthlyRevenue.map((m) => [
                      m.month,
                      m.invoiced,
                      m.received,
                      m.paymentDue,
                      m.collectionRate,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Financial CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto min-w-[700px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 text-left">Billing Month</th>
                    <th className="py-3 px-4 text-right">Total Invoiced</th>
                    <th className="py-3 px-4 text-right">Payment Received</th>
                    <th className="py-3 px-4 text-right">Payment Due</th>
                    <th className="py-3 px-4 text-right">Collection Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMonthly.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No financial records found.
                      </td>
                    </tr>
                  ) : (
                    filteredMonthly.map((m) => (
                      <tr key={m.month} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">{m.month}</td>
                        <td className="py-3 px-4 text-right font-number font-semibold text-slate-800">
                          {formatINR(m.invoiced)}
                        </td>
                        <td className="py-3 px-4 text-right font-number font-bold text-emerald-700">
                          {formatINR(m.received)}
                        </td>
                        <td className="py-3 px-4 text-right font-number font-bold text-amber-800">
                          {formatINR(m.paymentDue)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              m.collectionRate >= 75
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : m.collectionRate >= 40
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {m.collectionRate}%
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredMonthly.length > 1 && (
                  <tfoot>
                    <tr className="bg-slate-50/90 font-bold border-t-2 border-slate-200">
                      <td className="py-3 px-4 text-slate-900 font-extrabold uppercase text-[11px] tracking-wider">
                        Total ({filteredMonthly.length} Months)
                      </td>
                      <td className="py-3 px-4 text-right font-number font-extrabold text-slate-900">
                        {formatINR(monthlyTotals.invoiced)}
                      </td>
                      <td className="py-3 px-4 text-right font-number font-extrabold text-emerald-700">
                        {formatINR(monthlyTotals.received)}
                      </td>
                      <td className="py-3 px-4 text-right font-number font-extrabold text-amber-800">
                        {formatINR(monthlyTotals.paymentDue)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-[#0481A2] border border-sky-200">
                          {overallMonthlyCollectionRate}%
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* 2. Below Monthly Collection & Billing Summary: Invoiced vs Collected Trend + Invoice Status (Image 1) */}
          {invoiceStatus && (
            <InvoicedVsCollectedAndInvoiceStatusRow
              trendData={sixMonthTrend.length > 0 ? sixMonthTrend : monthlyRevenue}
              invoiceStatus={invoiceStatus}
            />
          )}

          {/* 3. Real Verified Payments Transactions Table (Unchanged) */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <CreditCard size={16} className="text-[#0481A2]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1B3260]">
                    Verified Payment Receipts ({filteredPayments.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    All verified customer payment transactions recorded in Payments module
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_payments_ledger",
                    ["Client", "Code", "Date", "Method", "Reference", "Amount", "Status"],
                    filteredPayments.map((p) => [
                      p.companyName,
                      p.clientCode,
                      p.paymentDate,
                      p.paymentMethod,
                      p.transactionRef,
                      p.amount,
                      p.status,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Payments CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto min-w-[700px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-4 text-left">Client</th>
                    <th className="py-2.5 px-3 text-left">Payment Date</th>
                    <th className="py-2.5 px-3 text-left">Method</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No payment receipts match filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-bold text-slate-900">
                          {p.companyName}
                          <span className="ml-2 text-[10px] font-mono text-slate-400">{p.clientCode}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 font-number">{p.paymentDate}</td>
                        <td className="py-2.5 px-3 text-slate-600">{p.paymentMethod}</td>
                        <td className="py-2.5 px-3 text-right font-bold font-number text-emerald-700">
                          {formatINR(p.amount)}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Below Verified Payment Receipts: Payment Summary (Left, Image 2) + Download Financial Report (Right, Image 3) */}
          {overviewKpis && invoiceStatus && (
            <PaymentSummaryAndDownloadFinancialRow
              overviewKpis={overviewKpis}
              invoiceStatus={invoiceStatus}
              monthlyRevenue={monthlyRevenue}
              clientList={clientList}
              paymentList={paymentList}
              invoiceList={invoiceList}
              salespersonPerformance={filteredEmployees}
            />
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 2: Clients Directory & Ledger */}
      {/* ============================================================== */}
      {activeTab === "clients" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Total Client Accounts</span>
              <span className="text-xl font-black text-slate-900 block mt-0.5">{clientList.length}</span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-emerald-700 block">Active Accounts</span>
              <span className="text-xl font-black text-emerald-900 block mt-0.5">
                {clientList.filter((c) => c.status === "Active").length}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-blue-700 block">Services Assigned</span>
              <span className="text-xl font-black text-blue-900 block mt-0.5">
                {clientList.reduce((sum, c) => sum + c.servicesCount, 0)}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-amber-700 block">Dues Pending</span>
              <span className="text-xl font-black text-amber-900 block mt-0.5">
                {clientList.filter((c) => c.balanceDue > 0).length}
              </span>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Client Financial Directory &amp; Ledger
                </h3>
                <p className="text-xs text-slate-500">
                  Complete contract value, invoiced billing, received payments, and balance due per company
                </p>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_clients_report",
                    [
                      "Company Name",
                      "Client Code",
                      "Assigned Rep",
                      "Contract Value",
                      "Total Invoiced",
                      "Payment Received",
                      "Payment Due",
                      "Services Count",
                      "Status",
                      "Onboarding On",
                    ],
                    clientList.map((c) => [
                      c.companyName,
                      c.clientCode || "",
                      c.assignedRep,
                      c.contractValue,
                      c.totalInvoiced,
                      c.totalReceived,
                      c.balanceDue,
                      c.servicesCount,
                      c.status,
                      c.onboardingDate || c.createdAt,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Client Directory CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto min-w-[820px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 text-left">Client / Company</th>
                    <th className="py-3 px-3 text-left">Code</th>
                    <th className="py-3 px-3 text-left">Assigned Rep</th>
                    <th className="py-3 px-3 text-left">Onboarding On</th>
                    <th className="py-3 px-3 text-center">Services</th>
                    <th className="py-3 px-3 text-right">Total Invoiced</th>
                    <th className="py-3 px-3 text-right">Payment Received</th>
                    <th className="py-3 px-3 text-right">Payment Due</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClients.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No clients found matching query.
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <Link
                            href={`/clients/${c.id}?tab=services`}
                            className="font-bold text-slate-900 hover:text-[#0481A2] hover:underline flex items-center gap-1.5"
                          >
                            <span>{c.companyName}</span>
                            <ArrowRight size={11} className="text-slate-400" />
                          </Link>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                          {c.clientCode || "—"}
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <User size={11} className="text-slate-400" />
                            <span>{c.assignedRep}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} className="text-slate-400" />
                            <span>{formatOnboardingDate(c.onboardingDate || c.createdAt)}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0481A2] font-semibold text-[11px]">
                            {c.servicesCount} services
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-number font-semibold text-slate-900">
                          {formatINR(c.totalInvoiced)}
                        </td>
                        <td className="py-3 px-3 text-right font-number font-bold text-emerald-700">
                          {formatINR(c.totalReceived)}
                        </td>
                        <td className="py-3 px-3 text-right font-number font-bold">
                          <span className={c.balanceDue > 0 ? "text-amber-800" : "text-slate-400"}>
                            {formatINR(c.balanceDue)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              c.balanceDue <= 0.01
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : c.totalReceived > 0
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {c.balanceDue <= 0.01
                              ? "Settled"
                              : c.totalReceived > 0
                              ? "Partially Paid"
                              : "Payment Due"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {conversionFunnel && (
            <ClientGrowthAndFunnelRow
              clientGrowth={clientGrowth}
              conversionFunnel={conversionFunnel}
              totalClientsCount={clientList.length}
            />
          )}

          <DownloadClientReportCard
            clientList={clientList}
            invoiceList={invoiceList}
            paymentList={paymentList}
            renewalList={renewalList}
            clientFollowupsList={clientFollowupsList}
          />
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 3: Sales Team Performance */}
      {/* ============================================================== */}
      {activeTab === "sales-team" && (() => {
        const totalProspects = filteredEmployees.reduce((s, sp) => s + sp.prospectsHandled, 0);
        const totalContactedClients = filteredEmployees.reduce((s, sp) => s + sp.followupsCount, 0);
        const totalConverted = filteredEmployees.reduce((s, sp) => s + sp.convertedClients, 0);
        const totalInvoiced = filteredEmployees.reduce((s, sp) => s + sp.totalRevenue, 0);
        const totalCollected = filteredEmployees.reduce((s, sp) => s + sp.collectedRevenue, 0);
        const totalDue = filteredEmployees.reduce((s, sp) => s + sp.pendingReceivables, 0);
        const totalConvRate =
          totalProspects > 0 ? ((totalConverted / totalProspects) * 100).toFixed(1) : "0.0";

        return (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
                <div>
                  <h3 className="font-bold text-sm text-[#1B3260]">
                    Sales Team Acquisition &amp; Revenue Performance
                  </h3>
                  <p className="text-xs text-slate-500">
                    Real prospects handled, contacted clients, converted clients, revenue collected, and conversion rate
                  </p>
                </div>
                <button
                  onClick={() =>
                    exportTabCsv(
                      "brand360s_sales_team_performance",
                      [
                        "Salesperson",
                        "Prospects Handled",
                        "Contacted Clients",
                        "Converted Clients",
                        "Total Invoiced",
                        "Revenue Collected",
                        "Pending Due",
                        "Conversion Rate %",
                        "Collection Efficiency %",
                      ],
                      [
                        ...filteredEmployees.map((sp) => [
                          sp.name,
                          sp.prospectsHandled,
                          sp.followupsCount,
                          sp.convertedClients,
                          sp.totalRevenue,
                          sp.collectedRevenue,
                          sp.pendingReceivables,
                          sp.conversionRate,
                          sp.collectionEfficiency,
                        ]),
                        [
                          "Total",
                          totalProspects,
                          totalContactedClients,
                          totalConverted,
                          totalInvoiced,
                          totalCollected,
                          totalDue,
                          Number(totalConvRate),
                          totalInvoiced > 0 ? Math.min(100, Math.round((totalCollected / totalInvoiced) * 100)) : 0,
                        ],
                      ]
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
                >
                  <FileSpreadsheet size={13} className="text-emerald-600" />
                  <span>Export Sales Team CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto min-w-[750px] xl:min-w-full">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4 text-left">Salesperson</th>
                      <th className="py-3 px-3 text-center">Prospects Handled</th>
                      <th className="py-3 px-3 text-center">Contacted Clients</th>
                      <th className="py-3 px-3 text-center">Converted Clients</th>
                      <th className="py-3 px-3 text-right">Invoiced</th>
                      <th className="py-3 px-3 text-right">Revenue Collected</th>
                      <th className="py-3 px-3 text-right">Payment Due</th>
                      <th className="py-3 px-4 text-right">Conversion Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEmployees.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          No sales team members found.
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map((sp, idx) => (
                        <tr key={sp.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900">
                            <div className="flex items-center gap-2.5">
                              <span className="w-6 h-6 rounded-full bg-[#0481A2] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                S{idx + 1}
                              </span>
                              <div>
                                <div>{sp.name}</div>
                                <span className="block text-[11px] font-normal text-slate-400">
                                  {sp.email}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-slate-700 font-number">
                            {sp.prospectsHandled.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-slate-700 font-number">
                            {sp.followupsCount}
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-emerald-700 font-number">
                            {sp.convertedClients}
                          </td>
                          <td className="py-3 px-3 text-right font-number font-semibold text-slate-800">
                            {formatINR(sp.totalRevenue)}
                          </td>
                          <td className="py-3 px-3 text-right font-number font-bold text-emerald-700">
                            {formatINR(sp.collectedRevenue)}
                          </td>
                          <td className="py-3 px-3 text-right font-number font-bold text-amber-800">
                            {formatINR(sp.pendingReceivables)}
                          </td>
                          <td className="py-3 px-4 text-right font-bold font-number text-slate-900">
                            {sp.conversionRate.toFixed(1)}%
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {filteredEmployees.length > 0 && (
                    <tfoot>
                      <tr className="bg-slate-50 border-t-2 border-slate-200 font-extrabold text-slate-900">
                        <td className="py-3 px-4 text-left text-[#1B3260]">Total</td>
                        <td className="py-3 px-3 text-center font-number">
                          {totalProspects.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3 text-center font-number">
                          {totalContactedClients.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3 text-center font-number text-emerald-700">
                          {totalConverted.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3 text-right font-number">
                          {formatINR(totalInvoiced)}
                        </td>
                        <td className="py-3 px-3 text-right font-number text-emerald-700">
                          {formatINR(totalCollected)}
                        </td>
                        <td className="py-3 px-3 text-right font-number text-amber-800">
                          {formatINR(totalDue)}
                        </td>
                        <td className="py-3 px-4 text-right font-number text-[#1B3260]">
                          {totalConvRate}%
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>

            {prospectStatusBreakdown && (
              <SalesPerformanceAndProspectStatusRow
                sixMonthTrend={sixMonthTrend}
                clientGrowth={clientGrowth}
                prospectStatusBreakdown={prospectStatusBreakdown}
              />
            )}

            <DownloadSalesTeamReportCard
              salespersonPerformance={filteredEmployees}
              prospectStatusBreakdown={
                prospectStatusBreakdown || {
                  total: 0,
                  converted: 0,
                  interested: 0,
                  contacted: 0,
                  notResponded: 0,
                  lost: 0,
                }
              }
              clientList={clientList}
              invoiceList={invoiceList}
              paymentList={paymentList}
              clientFollowupsList={clientFollowupsList}
            />
          </div>
        );
      })()}

      {/* ============================================================== */}
      {/* Tab 4: Services & Renewals */}
      {/* ============================================================== */}
      {activeTab === "services-renewals" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Service Fulfillment Breakdown (Client-wise Service Schedule) */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Service Fulfillment Breakdown
                </h3>
                <p className="text-xs text-slate-500">
                  Real client service schedules with start dates, due dates, and current delivery status
                </p>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_services_report",
                    ["#", "Client / Company", "Service", "Start Date", "Due Date", "Status", "Total Amount"],
                    filteredServiceRecords.map((s, idx) => [
                      idx + 1,
                      s.companyName,
                      s.serviceName,
                      s.startDate,
                      s.dueDate,
                      s.status,
                      s.totalAmount,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Services CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto min-w-[700px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 text-left w-12">#</th>
                    <th className="py-3 px-3 text-left">Client / Company</th>
                    <th className="py-3 px-3 text-left">Service</th>
                    <th className="py-3 px-3 text-left">Start Date</th>
                    <th className="py-3 px-3 text-left">Due Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredServiceRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No service records found.
                      </td>
                    </tr>
                  ) : (
                    filteredServiceRecords.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-number font-semibold text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-900">
                          <Link
                            href={`/clients/${s.clientId}?tab=services`}
                            className="hover:text-[#0481A2] hover:underline"
                          >
                            {s.companyName}
                          </Link>
                        </td>
                        <td className="py-3 px-3 text-slate-700 font-medium">{s.serviceName}</td>
                        <td className="py-3 px-3 text-slate-600 font-number whitespace-nowrap">
                          {formatOnboardingDate(s.startDate)}
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-number whitespace-nowrap">
                          {formatOnboardingDate(s.dueDate)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center justify-center min-w-[82px] px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              s.status === "Active"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : s.status === "Completed"
                                ? "bg-sky-50 text-sky-700 border-sky-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Renewals Ledger */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <RefreshCw size={16} className="text-[#0481A2]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1B3260]">
                    Service Renewals Schedule ({filteredRenewals.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Live subscription &amp; compliance renewals synchronized with Renewals module
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_renewals_report",
                    ["Client", "Service", "Renewal Date", "Amount", "Cycle Status", "Renewal Status", "Payment Status"],
                    filteredRenewals.map((r) => [
                      r.companyName,
                      r.serviceName,
                      r.renewalDate,
                      r.renewalAmount,
                      r.status,
                      r.renewalStatus,
                      r.paymentStatus,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Renewals CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto min-w-[700px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-4 text-left">Client</th>
                    <th className="py-2.5 px-3 text-left">Service</th>
                    <th className="py-2.5 px-3 text-left">Renewal Date</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-center">Renewal Status</th>
                    <th className="py-2.5 px-4 text-center">Payment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRenewals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No renewal records found.
                      </td>
                    </tr>
                  ) : (
                    filteredRenewals.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-bold text-slate-900">
                          {r.companyName}
                          <span className="ml-2 text-[10px] font-mono text-slate-400">{r.clientCode}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 font-medium">{r.serviceName}</td>
                        <td className="py-2.5 px-3 text-slate-600 font-number">{r.renewalDate}</td>
                        <td className="py-2.5 px-3 text-right font-bold font-number text-slate-900">
                          {formatINR(r.renewalAmount)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              r.renewalStatus === "Renewed"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : r.status === "Overdue"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-sky-50 text-[#0481A2] border-sky-200"
                            }`}
                          >
                            {r.renewalStatus === "Renewed" ? "Renewed" : r.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              r.paymentStatus === "Paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {r.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {serviceStatusSummary && (
            <ServiceStatusAndRenewalRow
              serviceStatusTrend={serviceStatusTrend}
              serviceStatusSummary={serviceStatusSummary}
            />
          )}

          <DownloadServicesRenewalReportCard
            serviceList={serviceList}
            serviceStatusSummary={
              serviceStatusSummary || {
                total: 0,
                active: 0,
                completed: 0,
                delayed: 0,
                renewalsDue30Days: 0,
                renewalsCompleted: 0,
                overdueRenewals: 0,
                renewalCompletionRate: 0,
              }
            }
            renewalList={renewalList}
          />
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 5: Follow-ups & Pipeline */}
      {/* ============================================================== */}
      {activeTab === "followups" && followupReport && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500 block">New Uncontacted Leads</span>
              <span className="text-xl font-black text-slate-900 block mt-0.5 font-number">
                {followupReport.newLeads.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-blue-700 block">Active Lead Follow-ups</span>
              <span className="text-xl font-black text-blue-900 block mt-0.5 font-number">
                {followupReport.activeFollowups}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-[#0481A2] block">Client Follow-ups</span>
              <span className="text-xl font-black text-slate-900 block mt-0.5 font-number">
                {followupReport.clientFollowupsTotal}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-amber-700 block">Due Today / Overdue</span>
              <span className="text-xl font-black text-amber-900 block mt-0.5 font-number">
                {followupReport.today} / {followupReport.overdue}
              </span>
            </div>
          </div>

          {/* Client Follow-ups Ledger */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Client Follow-up Tasks ({clientFollowupsList.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Registered client account follow-ups scheduled across the CRM
                </p>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_client_followups",
                    ["Client", "Contact Person", "Assigned To", "Title", "Type", "Due Date", "Status"],
                    clientFollowupsList.map((cf) => [
                      cf.companyName,
                      cf.contactPerson,
                      cf.assignedTo,
                      cf.title,
                      cf.followUpType,
                      cf.dueDate,
                      cf.status,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Client Follow-ups CSV</span>
              </button>
            </div>
            <div className="overflow-x-auto min-w-[700px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 text-left">Client</th>
                    <th className="py-3 px-3 text-left">Title</th>
                    <th className="py-3 px-3 text-left">Assigned To</th>
                    <th className="py-3 px-3 text-left">Type</th>
                    <th className="py-3 px-3 text-left">Due Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clientFollowupsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No client follow-up records found.
                      </td>
                    </tr>
                  ) : (
                    clientFollowupsList.map((cf) => (
                      <tr key={cf.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-bold text-slate-900">{cf.companyName}</td>
                        <td className="py-2.5 px-3 text-slate-700">{cf.title}</td>
                        <td className="py-2.5 px-3 text-slate-700">{cf.assignedTo}</td>
                        <td className="py-2.5 px-3 text-slate-600">{cf.followUpType}</td>
                        <td className="py-2.5 px-3 text-slate-600 font-number">{cf.dueDate}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            {cf.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Communication Channel Distribution */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Communication Channel Distribution
                </h3>
                <p className="text-xs text-slate-500">
                  Proportion of calls, meetings, emails, and messaging across all {followupReport.total.toLocaleString("en-IN")} tracked tasks
                </p>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_followups_distribution",
                    ["Channel Type", "Count", "Percentage %"],
                    followupReport.byType.map((b) => [b.type, b.count, `${b.pct}%`])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Channel CSV</span>
              </button>
            </div>

            <div className="p-5 space-y-4">
              {followupReport.byType.map((item) => (
                <div key={item.type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <div className="flex items-center gap-2">
                      {item.type === "Phone Call" && <PhoneCall size={14} className="text-sky-600" />}
                      {item.type === "Email" && <Mail size={14} className="text-purple-600" />}
                      {item.type === "Meeting" && <Calendar size={14} className="text-emerald-600" />}
                      {item.type === "WhatsApp" && <MessageSquare size={14} className="text-emerald-500" />}
                      <span>{item.type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-900 font-bold">{item.count.toLocaleString("en-IN")} tasks</span>
                      <span className="text-slate-400 font-medium">({item.pct}%)</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-[#0481A2] h-full rounded-full transition-all duration-300"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <FollowupAnalyticsRow followupReport={followupReport} />

          <DownloadFollowupReportCard followupReport={followupReport} />
        </div>
      )}
    </div>
  );
}
