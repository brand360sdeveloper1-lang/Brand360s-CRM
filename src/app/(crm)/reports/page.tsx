"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  fetchComprehensiveReportsAction,
  ComprehensiveReportData,
} from "@/app/actions/reports";
import { ReportsHeader } from "@/components/reports/ReportsHeader";
import { ReportsAnalyticsOverview } from "@/components/reports/ReportsAnalyticsOverview";
import { ReportsContentTabs, ReportSubTab } from "@/components/reports/ReportsContentTabs";
import { ReportsBottomSections } from "@/components/reports/ReportsBottomSections";
import {
  ShieldAlert,
  Loader2,
  Wallet,
  Users,
  Award,
  Layers,
  Calendar,
} from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ComprehensiveReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | ReportSubTab>("overview");
  const [dateRange, setDateRange] = useState<
    | "last-30-days"
    | "this-month"
    | "last-month"
    | "last-3-months"
    | "last-6-months"
    | "this-year"
    | "all"
  >("last-30-days");
  const [selectedSalesperson, setSelectedSalesperson] = useState<string>("all");

  const { error: toastError, success: toastSuccess } = useToast();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchComprehensiveReportsAction(dateRange, selectedSalesperson);
      setReportData(data);
    } catch {
      toastError("Error", "Could not load report metrics.");
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, selectedSalesperson, toastError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportCsv = () => {
    if (!reportData) return;

    const escapeCsv = (val: string | number | undefined | null) => {
      if (val === undefined || val === null) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvLines: string[] = [];

    // 1. KPI Summary
    const selectedRepName =
      reportData.salespeopleList.find((sp) => sp.id === selectedSalesperson)?.name ||
      selectedSalesperson;
    csvLines.push("BRAND360s CRM - COMPREHENSIVE BUSINESS REPORT");
    csvLines.push(`Generated:,"${new Date().toLocaleString()}"`);
    csvLines.push(`Reporting Period:,"${dateRange}"`);
    csvLines.push(`Salesperson Filter:,"${selectedRepName}"`);
    csvLines.push("");
    csvLines.push("=== EXECUTIVE KPI SUMMARY ===");
    csvLines.push("Metric,Value");
    csvLines.push(`Revenue Collected,${reportData.overviewKpis.revenueCollected}`);
    csvLines.push(`Outstanding Dues,${reportData.overviewKpis.outstandingDues}`);
    csvLines.push(`Total Invoiced,${reportData.overviewKpis.totalInvoiced}`);
    csvLines.push(`Total Clients,${reportData.kpis.totalClients}`);
    csvLines.push(`New Clients (Period),${reportData.overviewKpis.newClients}`);
    csvLines.push(`Active Services,${reportData.overviewKpis.activeServices}`);
    csvLines.push(`Completed Services,${reportData.kpis.completedServices}`);
    csvLines.push(`Renewals Due Soon / Overdue,${reportData.overviewKpis.renewalsDue}`);
    csvLines.push(`Pending Renewals Total,${reportData.overviewKpis.pendingRenewalsCount}`);
    csvLines.push(`Collection Rate (%),${reportData.overviewKpis.collectionRate}%`);
    csvLines.push("");

    // 2. Monthly Financial Breakdown
    csvLines.push("=== MONTHLY FINANCIAL LEDGER ===");
    csvLines.push("Billing Month,Invoiced Amount (₹),Received Amount (₹),Payment Due (₹),Collection Rate (%)");
    reportData.monthlyRevenue.forEach((m) => {
      csvLines.push(
        [
          escapeCsv(m.month),
          escapeCsv(m.invoiced),
          escapeCsv(m.received),
          escapeCsv(m.paymentDue),
          escapeCsv(`${m.collectionRate}%`),
        ].join(",")
      );
    });
    csvLines.push("");

    // 3. Salesperson Performance
    csvLines.push("=== SALESPERSON PERFORMANCE ===");
    csvLines.push(
      "Salesperson,Prospects Handled,Follow-ups Logged,Converted Clients,Invoiced (₹),Revenue Collected (₹),Pending Due (₹),Conversion Rate (%)"
    );
    reportData.salespersonPerformance.forEach((sp) => {
      csvLines.push(
        [
          escapeCsv(sp.name),
          escapeCsv(sp.prospectsHandled),
          escapeCsv(sp.followupsCount),
          escapeCsv(sp.convertedClients),
          escapeCsv(sp.totalRevenue),
          escapeCsv(sp.collectedRevenue),
          escapeCsv(sp.pendingReceivables),
          escapeCsv(`${sp.conversionRate}%`),
        ].join(",")
      );
    });
    csvLines.push("");

    // 4. Service Fulfillment
    csvLines.push("=== SERVICE FULFILLMENT BREAKDOWN ===");
    csvLines.push("Service Name,Category,Active Deliverables,Completed,Pending,Renewals Due,Total Value (₹),Completion Rate (%)");
    reportData.serviceBreakdown.forEach((sb) => {
      csvLines.push(
        [
          escapeCsv(sb.serviceName),
          escapeCsv(sb.category),
          escapeCsv(sb.activeCount),
          escapeCsv(sb.completedCount),
          escapeCsv(sb.pendingCount),
          escapeCsv(sb.renewalsDueCount),
          escapeCsv(sb.totalValue),
          escapeCsv(`${sb.completionRate}%`),
        ].join(",")
      );
    });
    csvLines.push("");

    // 5. Client Directory Ledger
    csvLines.push("=== CLIENT DIRECTORY & FINANCIAL ACCOUNTS ===");
    csvLines.push(
      "Company Name,Client Code,Assigned Representative,Contract Value (₹),Total Invoiced (₹),Total Received (₹),Balance Due (₹),Services Count,Status,Account Created"
    );
    (reportData.clientList || []).forEach((c) => {
      csvLines.push(
        [
          escapeCsv(c.companyName),
          escapeCsv(c.clientCode || "—"),
          escapeCsv(c.assignedRep),
          escapeCsv(c.contractValue),
          escapeCsv(c.totalInvoiced),
          escapeCsv(c.totalReceived),
          escapeCsv(c.balanceDue),
          escapeCsv(c.servicesCount),
          escapeCsv(c.status),
          escapeCsv(c.createdAt),
        ].join(",")
      );
    });
    csvLines.push("");

    // 6. Renewals Schedule
    csvLines.push("=== SERVICE RENEWALS ===");
    csvLines.push("Client,Service,Renewal Date,Amount (₹),Cycle Status,Renewal Status,Payment Status");
    (reportData.renewalList || []).forEach((r) => {
      csvLines.push(
        [
          escapeCsv(r.companyName),
          escapeCsv(r.serviceName),
          escapeCsv(r.renewalDate),
          escapeCsv(r.renewalAmount),
          escapeCsv(r.status),
          escapeCsv(r.renewalStatus),
          escapeCsv(r.paymentStatus),
        ].join(",")
      );
    });
    csvLines.push("");

    // 7. Follow-ups Channel Distribution
    if (reportData.followupReport) {
      csvLines.push("=== FOLLOW-UP & COMMUNICATION CHANNELS ===");
      csvLines.push("Channel / Activity Type,Tasks Tracked,Share of Pipeline (%)");
      reportData.followupReport.byType.forEach((bt) => {
        csvLines.push(
          [
            escapeCsv(bt.type),
            escapeCsv(bt.count),
            escapeCsv(`${bt.pct}%`),
          ].join(",")
        );
      });
    }

    const csvContent = "data:text/csv;charset=utf-8," + csvLines.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `brand360s_crm_master_report_${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toastSuccess("Master Report Exported", "Comprehensive multi-section CSV downloaded.");
  };

  // 1. Initial loading screen
  if (isLoading && !reportData) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0481A2]" />
        <p className="text-xs font-medium text-slate-500">Checking authorization &amp; loading metrics...</p>
      </div>
    );
  }

  // 2. Strict permission check: only CEO can view reports
  if (reportData && !reportData.isAuthorized) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm text-center relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto mb-4 shadow-2xs">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-[#1B3260] mb-2 font-heading tracking-tight">
            Access Restricted
          </h2>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            The Reports &amp; Analytics module is restricted to the CEO only. You do not have permission to access company report analytics.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#243E76] hover:bg-[#1B3260] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const tabs: { key: "overview" | ReportSubTab; label: string; icon: any }[] = [
    { key: "overview", label: "Overview", icon: null },
    { key: "financial", label: "Financial", icon: Wallet },
    { key: "clients", label: "Clients", icon: Users },
    { key: "sales-team", label: "Sales Team", icon: Award },
    { key: "services-renewals", label: "Services & Renewals", icon: Layers },
    { key: "followups", label: "Follow-ups", icon: Calendar },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Header with Filters (Date Range, Salesperson, and Export) */}
      <ReportsHeader
        onRefresh={loadData}
        isLoading={isLoading}
        onExportCsv={handleExportCsv}
        dateRange={dateRange}
        onDateRangeChange={(val) => setDateRange(val)}
        selectedSalesperson={selectedSalesperson}
        onSalespersonChange={(val) => setSelectedSalesperson(val)}
        salespeopleList={reportData?.salespeopleList || []}
        userRole="Administrator"
      />

      {/* 2. Top Segmented Pill Navigation Bar matching uploaded image */}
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
              {Icon && <Icon size={14} />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Main Content Area based on activeTab */}
      {reportData && activeTab === "overview" && (
        <ReportsAnalyticsOverview
          overviewKpis={reportData.overviewKpis}
          revenuePoints={reportData.revenueOverviewPoints}
          invoiceStatus={reportData.invoiceStatus}
          salespersonPerformance={reportData.salespersonPerformance}
          conversionFunnel={reportData.conversionFunnel}
          onViewFullSalesReport={() => setActiveTab("sales-team")}
        />
      )}

      {reportData && activeTab !== "overview" && (
        <ReportsContentTabs
          activeTab={activeTab}
          monthlyRevenue={reportData.monthlyRevenue}
          sixMonthTrend={reportData.sixMonthTrend}
          invoiceStatus={reportData.invoiceStatus}
          overviewKpis={reportData.overviewKpis}
          conversionFunnel={reportData.conversionFunnel}
          prospectStatusBreakdown={reportData.prospectStatusBreakdown}
          salespersonPerformance={reportData.salespersonPerformance}
          serviceBreakdown={reportData.serviceBreakdown}
          serviceList={reportData.serviceList}
          serviceStatusTrend={reportData.serviceStatusTrend}
          serviceStatusSummary={reportData.serviceStatusSummary}
          clientGrowth={reportData.clientGrowth}
          clientList={reportData.clientList}
          paymentList={reportData.paymentList}
          invoiceList={reportData.invoiceList}
          renewalList={reportData.renewalList}
          clientFollowupsList={reportData.clientFollowupsList}
          followupReport={reportData.followupReport}
          dateRange={dateRange}
        />
      )}

      {/* 4. Preserved Downloading Monthly Reports Section (Overview Tab) */}
      {reportData && activeTab === "overview" && (
        <ReportsBottomSections
          clientList={reportData.clientList}
          paymentList={reportData.paymentList}
          invoiceList={reportData.invoiceList}
          renewalList={reportData.renewalList}
          serviceList={reportData.serviceList}
          clientFollowupsList={reportData.clientFollowupsList}
          leadFollowupsList={reportData.leadFollowupsList}
          monthlyRevenue={reportData.monthlyRevenue}
          followupReport={reportData.followupReport}
        />
      )}
    </div>
  );
}
