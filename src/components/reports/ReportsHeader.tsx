"use client";

import { RefreshCw, FileSpreadsheet, Printer, Download } from "lucide-react";

interface ReportsHeaderProps {
  onRefresh: () => void;
  isLoading: boolean;
  onExportCsv: () => void;
  userRole?: string;
}

export function ReportsHeader({
  onRefresh,
  isLoading,
  onExportCsv,
  userRole = "Administrator",
}: ReportsHeaderProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#1B3260] tracking-tight">
            Reports &amp; Analytics
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E0F3F7] text-[#0481A2] border border-sky-200">
            {userRole}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Real-time financial performance, billing ledger, client directory, and employee sales analytics.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="p-2.5 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-slate-600 rounded-2xl shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh report metrics"
          aria-label="Refresh report metrics"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin text-[#0481A2]" : ""} />
        </button>

        <button
          onClick={handlePrint}
          type="button"
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-2xl border border-slate-200 shadow-2xs transition-colors cursor-pointer"
          title="Print or Save as PDF"
        >
          <Printer size={15} className="text-slate-500" />
          <span>Print / PDF</span>
        </button>

        <button
          onClick={onExportCsv}
          type="button"
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-2xl shadow-2xs transition-colors cursor-pointer"
        >
          <FileSpreadsheet size={15} />
          <span>Export Master CSV</span>
        </button>
      </div>
    </div>
  );
}
