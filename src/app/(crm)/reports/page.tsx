"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  fetchComprehensiveReportsAction,
  ComprehensiveReportData,
} from "@/app/actions/reports";
import { ReportsHeader } from "@/components/reports/ReportsHeader";
import { ReportStatsCards } from "@/components/reports/ReportStatsCards";
import { ReportsContentTabs } from "@/components/reports/ReportsContentTabs";
import { Calendar, ShieldAlert, Loader2 } from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ComprehensiveReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState<
    "this-month" | "last-month" | "last-3-months" | "last-6-months" | "this-year" | "all"
  >("all");

  const { error: toastError, success: toastSuccess } = useToast();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchComprehensiveReportsAction(dateRange);
      setReportData(data);
    } catch {
      toastError("Error", "Could not load report metrics.");
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, toastError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportCsv = () => {
    if (!reportData) return;

    // Helper for safe CSV quoting
    const escapeCsv = (val: string | number | undefined | null) => {
      if (val === undefined || val === null) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvLines: string[] = [];

    // 1. KPI Summary
    csvLines.push("BRAND360s CRM - COMPREHENSIVE BUSINESS REPORT");
    csvLines.push(`Generated:,"${new Date().toLocaleString()}"`);
    csvLines.push(`Reporting Period:,"${dateRange}"`);
    csvLines.push(`User Role:,"${reportData.currentUserRole === "admin" ? "Administrator" : "Employee"}"`);
    csvLines.push("");
    csvLines.push("=== EXECUTIVE KPI SUMMARY ===");
    csvLines.push("Metric,Value");
    csvLines.push(`Total Amount,${reportData.kpis.totalAmount}`);
    csvLines.push(`Payment Received,${reportData.kpis.paymentsReceived}`);
    csvLines.push(`Payment Due,${reportData.kpis.paymentDue}`);
    csvLines.push(`Total Invoiced,${reportData.kpis.totalInvoiced}`);
    csvLines.push(`Total Clients,${reportData.kpis.totalClients}`);
    csvLines.push(`Active Services,${reportData.kpis.activeServices}`);
    csvLines.push(`Completed Services,${reportData.kpis.completedServices}`);
    csvLines.push(`Total Follow-ups,${reportData.kpis.totalFollowups}`);
    csvLines.push(`Collection Rate (%),${reportData.kpis.collectionRate}%`);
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

    // 3. Employee Performance
    csvLines.push("=== EMPLOYEE SALES & COLLECTION PERFORMANCE ===");
    csvLines.push("Employee Name,System Role,Email,Clients Managed,Total Revenue (₹),Collected (₹),Pending Due (₹),Follow-ups,Collection Efficiency (%)");
    reportData.salespersonPerformance.forEach((sp) => {
      csvLines.push(
        [
          escapeCsv(sp.name),
          escapeCsv(sp.role),
          escapeCsv(sp.email),
          escapeCsv(sp.clientsAssigned),
          escapeCsv(sp.totalRevenue),
          escapeCsv(sp.collectedRevenue),
          escapeCsv(sp.pendingReceivables),
          escapeCsv(sp.followupsCount),
          escapeCsv(`${sp.collectionEfficiency}%`),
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
    csvLines.push("Company Name,Client Code,Assigned Executive,Total Invoiced (₹),Total Received (₹),Balance Due (₹),Services Active,Status,Account Created");
    (reportData.clientList || []).forEach((c) => {
      csvLines.push(
        [
          escapeCsv(c.companyName),
          escapeCsv(c.clientCode || "—"),
          escapeCsv(c.assignedRep),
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

    // 6. Follow-ups Channel Distribution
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
      csvLines.push("");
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

  // 2. Strict permission check: only CEO and Yogeetha can view reports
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
            The Reports &amp; Analytics module is restricted to authorized accounts (CEO &amp; Yogeetha) only. You do not have permission to access company report analytics.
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

  return (
    <div className="space-y-6">
      {/* 1. Header with Export */}
      <ReportsHeader
        onRefresh={loadData}
        isLoading={isLoading}
        onExportCsv={handleExportCsv}
        userRole={reportData?.currentUserRole === "admin" ? "Administrator" : "Employee"}
      />

      {/* 2. Date Range Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1B3260]">
          <Calendar size={15} className="text-[#0481A2]" />
          <span>Reporting Period:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "All Time" },
              { key: "this-month", label: "This Month" },
              { key: "last-month", label: "Last Month" },
              { key: "last-3-months", label: "Last 3 Months" },
              { key: "last-6-months", label: "Last 6 Months" },
              { key: "this-year", label: "This Year" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              onClick={() => setDateRange(item.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
                dateRange === item.key
                  ? "bg-[#243E76] text-white shadow-2xs font-semibold"
                  : "bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Summary KPI Cards */}
      {reportData && <ReportStatsCards kpis={reportData.kpis} />}

      {/* 4. Categorized Reports Tabs */}
      {reportData && (
        <ReportsContentTabs
          monthlyRevenue={reportData.monthlyRevenue}
          salespersonPerformance={reportData.salespersonPerformance}
          serviceBreakdown={reportData.serviceBreakdown}
          clientGrowth={reportData.clientGrowth}
          clientList={reportData.clientList}
          followupReport={reportData.followupReport}
          dateRange={dateRange}
        />
      )}
    </div>
  );
}
