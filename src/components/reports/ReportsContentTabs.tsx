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
  FollowupReportData,
} from "@/app/actions/reports";
import {
  TrendingUp,
  Users,
  Award,
  Layers,
  FileSpreadsheet,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  PhoneCall,
  Mail,
  Calendar,
  MessageSquare,
  ShieldCheck,
  User,
} from "lucide-react";

interface ReportsContentTabsProps {
  monthlyRevenue: MonthlyRevenueData[];
  salespersonPerformance: SalespersonPerformanceData[];
  serviceBreakdown: ServiceBreakdownData[];
  clientGrowth: ClientGrowthData[];
  clientList?: ClientReportItem[];
  followupReport?: FollowupReportData;
  dateRange?: string;
}

export function ReportsContentTabs({
  monthlyRevenue,
  salespersonPerformance,
  serviceBreakdown,
  clientGrowth,
  clientList = [],
  followupReport,
  dateRange = "all",
}: ReportsContentTabsProps) {
  const [activeTab, setActiveTab] = useState<
    "financial" | "clients" | "employees" | "services" | "followups"
  >("financial");
  const [searchQuery, setSearchQuery] = useState("");

  // Helper to export CSV for individual tab
  const exportTabCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.map((c) => `"${c}"`).join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered datasets based on search
  const filteredMonthly = useMemo(() => {
    if (!searchQuery.trim()) return monthlyRevenue;
    const q = searchQuery.toLowerCase();
    return monthlyRevenue.filter((m) => m.month.toLowerCase().includes(q));
  }, [monthlyRevenue, searchQuery]);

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
    // Strictly exclude CEO (CEO does not handle clients)
    const isCeo = (e: any) => {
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
      ? Math.round((monthlyTotals.received / monthlyTotals.invoiced) * 100)
      : 0;

  const dateRangeLabel = useMemo(() => {
    switch (dateRange) {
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
      {/* Navigation Pill Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              setActiveTab("financial");
              setSearchQuery("");
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "financial"
                ? "bg-[#243E76] text-white shadow-2xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <TrendingUp size={14} />
            <span>Financial &amp; Billing</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("clients");
              setSearchQuery("");
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "clients"
                ? "bg-[#243E76] text-white shadow-2xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <Users size={14} />
            <span>Clients &amp; Directory</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("employees");
              setSearchQuery("");
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "employees"
                ? "bg-[#243E76] text-white shadow-2xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <Award size={14} />
            <span>Employee Performance</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("services");
              setSearchQuery("");
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "services"
                ? "bg-[#243E76] text-white shadow-2xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <Layers size={14} />
            <span>Services &amp; Fulfillment</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("followups");
              setSearchQuery("");
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              activeTab === "followups"
                ? "bg-[#243E76] text-white shadow-2xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <MessageSquare size={14} />
            <span>Follow-ups &amp; Pipeline</span>
          </button>
        </div>

        {/* Live Search inside active tab */}
        {activeTab !== "followups" && (
          <div className="relative w-full sm:w-64">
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
                  ? "months"
                  : activeTab === "clients"
                  ? "clients or reps"
                  : activeTab === "employees"
                  ? "employees"
                  : "services"
              }...`}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#0481A2] transition-colors"
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* Tab 1: Financial Reports & Billing Ledger */}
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
                        No financial records found for the search query.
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
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            overallMonthlyCollectionRate >= 75
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : overallMonthlyCollectionRate >= 40
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {overallMonthlyCollectionRate}%
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 2: Client Growth & Directory Ledger */}
      {/* ============================================================== */}
      {activeTab === "clients" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Growth Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Total Client Accounts</span>
              <span className="text-xl font-black text-slate-900 block mt-0.5">
                {clientList.length}
              </span>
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
                  Complete billing status, revenue, and assigned sales representatives per company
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
                      "Total Amount",
                      "Payment Received",
                      "Payment Due",
                      "Services Count",
                      "Status",
                      "Onboarded Date",
                    ],
                    clientList.map((c) => [
                      c.companyName,
                      c.clientCode || "",
                      c.assignedRep,
                      c.totalInvoiced,
                      c.totalReceived,
                      c.balanceDue,
                      c.servicesCount,
                      c.status,
                      c.createdAt,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Client Directory CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto min-w-[750px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 text-left">Client / Company</th>
                    <th className="py-3 px-3 text-left">Code</th>
                    <th className="py-3 px-3 text-left">Assigned Rep</th>
                    <th className="py-3 px-3 text-center">Services</th>
                    <th className="py-3 px-3 text-right">Total Amount</th>
                    <th className="py-3 px-3 text-right">Payment Received</th>
                    <th className="py-3 px-3 text-right">Payment Due</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredClients.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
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
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 3: Employee Sales Performance */}
      {/* ============================================================== */}
      {activeTab === "employees" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Employee Client Acquisition &amp; Revenue Collection
                </h3>
                <p className="text-xs text-slate-500">
                  Individual sales targets, collections, pending balances, and follow-up logging
                </p>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_employee_performance",
                    [
                      "Employee Name",
                      "Role",
                      "Clients Assigned",
                      "Total Revenue",
                      "Collected Revenue",
                      "Pending Receivables",
                      "Follow-ups Logged",
                      "Efficiency %",
                    ],
                    salespersonPerformance.map((sp) => [
                      sp.name,
                      sp.role,
                      sp.clientsAssigned,
                      sp.totalRevenue,
                      sp.collectedRevenue,
                      sp.pendingReceivables,
                      sp.followupsCount,
                      sp.collectionEfficiency,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <FileSpreadsheet size={13} className="text-emerald-600" />
                <span>Export Employee CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto min-w-[700px] xl:min-w-full">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#243E76] text-white font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4 text-left">Employee Name</th>
                    <th className="py-3 px-3 text-center">Role</th>
                    <th className="py-3 px-3 text-center">Clients Managed</th>
                    <th className="py-3 px-3 text-right">Total Revenue</th>
                    <th className="py-3 px-3 text-right">Payment Received</th>
                    <th className="py-3 px-3 text-right">Payment Due</th>
                    <th className="py-3 px-3 text-center">Follow-ups</th>
                    <th className="py-3 px-4 text-right">Efficiency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No team members found.
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((sp) => (
                      <tr key={sp.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {sp.name}
                          <span className="block text-[11px] font-normal text-slate-400">
                            {sp.email}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              sp.role === "admin"
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-sky-50 text-sky-700 border-sky-200"
                            }`}
                          >
                            {sp.role === "admin" ? "CEO / Admin" : "Sales Rep"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-semibold text-slate-800">
                          {sp.clientsAssigned} accounts
                        </td>
                        <td className="py-3 px-3 text-right font-number font-semibold text-slate-900">
                          {formatINR(sp.totalRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right font-number font-bold text-emerald-700">
                          {formatINR(sp.collectedRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right font-number font-bold text-amber-800">
                          {formatINR(sp.pendingReceivables)}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-600 font-medium">
                          {sp.followupsCount} {sp.followupsCount === 1 ? "task" : "tasks"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              sp.collectionEfficiency >= 60
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : sp.collectionEfficiency >= 40
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-slate-100 text-slate-600 border border-slate-200"
                            }`}
                          >
                            {sp.collectionEfficiency}%
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 4: Services & Fulfillment Breakdown */}
      {/* ============================================================== */}
      {activeTab === "services" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Service Fulfillment &amp; Renewal Volume
                </h3>
                <p className="text-xs text-slate-500">
                  Status breakdown, cumulative billing volume, and renewals due across service catalogue
                </p>
              </div>
              <button
                onClick={() =>
                  exportTabCsv(
                    "brand360s_services_report",
                    [
                      "Service Name",
                      "Category",
                      "Active Jobs",
                      "Completed",
                      "Pending",
                      "Renewals Due",
                      "Total Value",
                      "Completion Rate %",
                    ],
                    serviceBreakdown.map((s) => [
                      s.serviceName,
                      s.category,
                      s.activeCount,
                      s.completedCount,
                      s.pendingCount,
                      s.renewalsDueCount,
                      s.totalValue,
                      s.completionRate,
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
                    <th className="py-3 px-4 text-left">Service Name</th>
                    <th className="py-3 px-3 text-left">Category</th>
                    <th className="py-3 px-3 text-center">Active Jobs</th>
                    <th className="py-3 px-3 text-center">Completed</th>
                    <th className="py-3 px-3 text-center">Renewals Due</th>
                    <th className="py-3 px-4 text-right">Cumulative Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredServices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No service records found.
                      </td>
                    </tr>
                  ) : (
                    filteredServices.map((s) => (
                      <tr key={s.serviceName} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">{s.serviceName}</td>
                        <td className="py-3 px-3 text-slate-500">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium text-[11px]">
                            {s.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-[#0481A2]">
                          {s.activeCount}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-emerald-700">
                          {s.completedCount}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-amber-700">
                          {s.renewalsDueCount}
                        </td>
                        <td className="py-3 px-4 text-right font-number font-bold text-slate-900">
                          {formatINR(s.totalValue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* Tab 5: Follow-ups & Conversion Pipeline */}
      {/* ============================================================== */}
      {activeTab === "followups" && followupReport && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Total Tasks Tracked</span>
              <span className="text-xl font-black text-slate-900 block mt-0.5">
                {followupReport.total}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-blue-700 block">Due Today</span>
              <span className="text-xl font-black text-blue-900 block mt-0.5">
                {followupReport.today}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-amber-700 block">In Follow-up</span>
              <span className="text-xl font-black text-amber-900 block mt-0.5">
                {followupReport.inFollowup}
              </span>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-emerald-700 block">Likely to Convert</span>
              <span className="text-xl font-black text-emerald-900 block mt-0.5">
                {followupReport.likelyToConvert}
              </span>
            </div>
          </div>

          {/* Communication Channel Breakdown */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-bold text-sm text-[#1B3260]">
                  Communication Channel Distribution
                </h3>
                <p className="text-xs text-slate-500">
                  Proportion of calls, meetings, emails, and messaging logged in CRM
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
                <span>Export Follow-up CSV</span>
              </button>
            </div>

            <div className="p-5 space-y-4">
              {followupReport.byType.map((item) => (
                <div key={item.type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <div className="flex items-center gap-2">
                      {(item.type === "Phone Call" || item.type === "Call") && <PhoneCall size={14} className="text-sky-600" />}
                      {item.type === "Email" && <Mail size={14} className="text-purple-600" />}
                      {(item.type === "Meeting" || item.type === "Client Consultation") && <Calendar size={14} className="text-emerald-600" />}
                      {item.type === "WhatsApp" && <MessageSquare size={14} className="text-emerald-500" />}
                      <span>{item.type === "Call" ? "Phone Call" : item.type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-900 font-bold">{item.count} tasks</span>
                      <span className="text-slate-400 font-medium">({item.pct}%)</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-[#0481A2] h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(item.count > 0 ? 1 : 0, item.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
