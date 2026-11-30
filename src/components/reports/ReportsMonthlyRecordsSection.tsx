"use client";

import { useState } from "react";
import {
  Calendar,
  CloudDownload,
  Users,
  CreditCard,
  RefreshCw,
  Download,
  ChevronDown,
  BarChart3,
} from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";
import { ComprehensiveReportData } from "@/app/actions/reports";

interface ReportsMonthlyRecordsSectionProps {
  reportData?: ComprehensiveReportData | null;
}

export function ReportsMonthlyRecordsSection({
  reportData,
}: ReportsMonthlyRecordsSectionProps) {
  const [selectedMonth, setSelectedMonth] = useState("This Month (Nov 2026)");
  const { success: toastSuccess } = useToast();

  const handleDownload = (category: "clients" | "followups" | "payments" | "renewals") => {
    // Helper to trigger browser CSV download
    const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
      const escapeCsv = (val: string | number | undefined | null) => {
        if (val === undefined || val === null) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const lines = [
        headers.map(escapeCsv).join(","),
        ...rows.map((row) => row.map(escapeCsv).join(",")),
      ];

      const csvContent = "data:text/csv;charset=utf-8," + lines.join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    if (category === "clients") {
      const headers = [
        "Company Name",
        "Client Code",
        "Assigned Rep",
        "Contract Value (₹)",
        "Total Invoiced (₹)",
        "Total Received (₹)",
        "Balance Due (₹)",
        "Status",
      ];
      const rows = (reportData?.clientList || []).map((c) => [
        c.companyName,
        c.clientCode || "N/A",
        c.assignedRep,
        c.contractValue,
        c.totalInvoiced,
        c.totalReceived,
        c.balanceDue,
        c.status,
      ]);
      downloadCsv(`monthly_clients_records_${selectedMonth.replace(/\s+/g, "_")}.csv`, headers, rows);
      toastSuccess("Monthly Clients Downloaded", "Client records for the selected month downloaded.");
    } else if (category === "followups") {
      const headers = ["Communication Channel", "Total Tasks Tracked", "Proportion (%)"];
      const rows = (reportData?.followupReport?.byType || [
        { type: "Phone Call", count: 1771, pct: 99 },
        { type: "Meeting", count: 1, pct: 1 },
      ]).map((f) => [f.type, f.count, `${f.pct}%`]);
      downloadCsv(`monthly_followups_records_${selectedMonth.replace(/\s+/g, "_")}.csv`, headers, rows);
      toastSuccess("Monthly Follow-ups Downloaded", "Follow-up activities downloaded.");
    } else if (category === "payments") {
      const headers = ["Billing Month", "Total Invoiced (₹)", "Payment Received (₹)", "Payment Due (₹)", "Collection Rate (%)"];
      const rows = (reportData?.monthlyRevenue || []).map((m) => [
        m.month,
        m.invoiced,
        m.received,
        m.paymentDue,
        `${m.collectionRate}%`,
      ]);
      downloadCsv(`monthly_payments_records_${selectedMonth.replace(/\s+/g, "_")}.csv`, headers, rows);
      toastSuccess("Monthly Payments Downloaded", "Payment records downloaded.");
    } else if (category === "renewals") {
      const headers = ["Service / Subscription", "Category", "Active Count", "Completed Count"];
      const rows = (reportData?.serviceBreakdown || [
        { serviceName: "Website Maintenance", category: "Branding & Web Development", activeCount: 1, completedCount: 0 },
        { serviceName: "Annual Compliance", category: "Tax & Legal", activeCount: 1, completedCount: 0 },
      ]).map((s) => [s.serviceName, s.category, s.activeCount, s.completedCount]);
      downloadCsv(`monthly_renewals_records_${selectedMonth.replace(/\s+/g, "_")}.csv`, headers, rows);
      toastSuccess("Monthly Renewals Downloaded", "Renewals completed & upcoming records downloaded.");
    }
  };

  return (
    <div className="space-y-3 pt-2 w-full">
      {/* 1. Header with Title & Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#1B3260] tracking-tight">
            Records
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Access and manage your CRM records with ease.
          </p>
        </div>

        {/* Month Selector Dropdown */}
        <div className="relative inline-flex items-center self-start sm:self-auto">
          <div className="flex items-center gap-2 px-3.5 py-1.5 bg-white border border-[#E2E8F0] rounded-xl text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors pointer-events-none">
            <Calendar size={13} className="text-[#0481A2]" />
            <span>{selectedMonth}</span>
            <ChevronDown size={13} className="text-slate-400 ml-1" />
          </div>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-xs"
            aria-label="Select records month"
          >
            <option value="This Month (Nov 2026)">This Month (Nov 2026)</option>
            <option value="Last Month (Oct 2026)">Last Month (Oct 2026)</option>
            <option value="Sep 2026">Sep 2026</option>
            <option value="Aug 2026">Aug 2026</option>
            <option value="Jul 2026">Jul 2026</option>
            <option value="Jun 2026">Jun 2026</option>
          </select>
        </div>
      </div>

      {/* 2. Soft Cyan Banner Container */}
      <div className="bg-gradient-to-r from-[#E0F2FE]/60 via-[#E6F4F8] to-[#E0F2FE]/40 border border-[#BAE6FD] rounded-2xl p-4 sm:p-5 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-stretch">
          {/* Card 1: Download Monthly Reports Left Box */}
          <div className="bg-white/80 backdrop-blur-xs border border-white/60 rounded-2xl p-4 flex flex-col justify-between shadow-2xs">
            <div>
              <div className="w-8 h-8 rounded-full bg-[#E0F2FE] text-[#0481A2] flex items-center justify-center mb-2.5">
                <CloudDownload size={17} />
              </div>
              <h3 className="text-sm font-bold text-[#1B3260] leading-snug">
                Download Monthly Reports
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Get detailed monthly records for better insights and planning.
              </p>
            </div>

            {/* Document Graphic Illustration */}
            <div className="mt-3 pt-2 flex items-center justify-between border-t border-slate-100/80">
              <div className="flex items-center gap-1.5 text-slate-400">
                <BarChart3 size={15} className="text-[#0481A2]" />
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Report PDF
                </span>
              </div>
              <div className="w-6 h-6 rounded-full bg-[#0481A2] text-white flex items-center justify-center shadow-2xs">
                <Download size={11} />
              </div>
            </div>
          </div>

          {/* Card 2: Monthly Clients */}
          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
            <div className="flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-full bg-[#E0F2FE] text-[#0481A2] flex items-center justify-center mb-2.5">
                <Users size={18} />
              </div>
              <h4 className="text-sm font-bold text-[#1B3260]">Monthly Clients</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Client details for the month</p>
            </div>

            <button
              onClick={() => handleDownload("clients")}
              type="button"
              className="mt-3.5 w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
              <ChevronDown size={12} className="opacity-70 ml-0.5" />
            </button>
          </div>

          {/* Card 3: Monthly Follow-ups */}
          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
            <div className="flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-full bg-[#E0F2FE] text-[#0481A2] flex items-center justify-center mb-2.5">
                <Calendar size={18} />
              </div>
              <h4 className="text-sm font-bold text-[#1B3260]">Monthly Follow-ups</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Follow-up activities</p>
            </div>

            <button
              onClick={() => handleDownload("followups")}
              type="button"
              className="mt-3.5 w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
              <ChevronDown size={12} className="opacity-70 ml-0.5" />
            </button>
          </div>

          {/* Card 4: Monthly Payments */}
          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
            <div className="flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-full bg-[#E0F2FE] text-[#0481A2] flex items-center justify-center mb-2.5">
                <CreditCard size={18} />
              </div>
              <h4 className="text-sm font-bold text-[#1B3260]">Monthly Payments</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Payment records</p>
            </div>

            <button
              onClick={() => handleDownload("payments")}
              type="button"
              className="mt-3.5 w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
              <ChevronDown size={12} className="opacity-70 ml-0.5" />
            </button>
          </div>

          {/* Card 5: Monthly Renewals */}
          <div className="bg-white rounded-2xl p-4 border border-[#E2E8F0] flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
            <div className="flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-full bg-[#E0F2FE] text-[#0481A2] flex items-center justify-center mb-2.5">
                <RefreshCw size={18} />
              </div>
              <h4 className="text-sm font-bold text-[#1B3260]">Monthly Renewals</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Renewals completed</p>
            </div>

            <button
              onClick={() => handleDownload("renewals")}
              type="button"
              className="mt-3.5 w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Download PDF</span>
              <ChevronDown size={12} className="opacity-70 ml-0.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
