"use client";

import { Calendar, Users, Download, RefreshCw, Printer } from "lucide-react";
import { SalespersonOption } from "@/app/actions/reports";

interface ReportsHeaderProps {
  onRefresh: () => void;
  isLoading: boolean;
  onExportCsv: () => void;
  dateRange: string;
  onDateRangeChange: (val: any) => void;
  selectedSalesperson: string;
  onSalespersonChange: (val: string) => void;
  salespeopleList: SalespersonOption[];
  userRole?: string;
}

export function ReportsHeader({
  onRefresh,
  isLoading,
  onExportCsv,
  dateRange,
  onDateRangeChange,
  selectedSalesperson,
  onSalespersonChange,
  salespeopleList = [],
  userRole = "Administrator",
}: ReportsHeaderProps) {
  const dateRangeOptions = [
    { key: "last-30-days", label: "Last 30 days" },
    { key: "this-month", label: "This Month" },
    { key: "last-month", label: "Last Month" },
    { key: "last-3-months", label: "Last 3 Months" },
    { key: "last-6-months", label: "Last 6 Months" },
    { key: "this-year", label: "This Year" },
    { key: "all", label: "All Time" },
  ];

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
      {/* Title & Subtitle matching Mockup 1 */}
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#1B3260] tracking-tight">
            Reports &amp; Analytics
          </h1>
          {userRole && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E0F3F7] text-[#0481A2] border border-sky-200">
              {userRole}
            </span>
          )}
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Track sales activity, client growth and revenue performance.
        </p>
      </div>

      {/* Right side controls matching Image 1 */}
      <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
        {/* Refresh button */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh reports"
          aria-label="Refresh reports"
        >
          <RefreshCw size={15} className={isLoading ? "animate-spin text-[#0481A2]" : ""} />
        </button>

        {/* Date Range Selector Dropdown */}
        <div className="relative inline-flex items-center">
          <div className="absolute left-3 text-slate-500 pointer-events-none">
            <Calendar size={14} />
          </div>
          <select
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value)}
            className="pl-8 pr-7 py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#0481A2] appearance-none"
          >
            {dateRangeOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute right-2.5 text-slate-400 pointer-events-none text-[10px]">
            ▼
          </div>
        </div>

        {/* Salesperson Selector Dropdown */}
        <div className="relative inline-flex items-center">
          <div className="absolute left-3 text-slate-500 pointer-events-none">
            <Users size={14} />
          </div>
          <select
            value={selectedSalesperson}
            onChange={(e) => onSalespersonChange(e.target.value)}
            className="pl-8 pr-7 py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#0481A2] appearance-none max-w-[170px] truncate"
          >
            {salespeopleList && salespeopleList.length > 0 ? (
              salespeopleList.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))
            ) : (
              <option value="all">All salespeople</option>
            )}
          </select>
          <div className="absolute right-2.5 text-slate-400 pointer-events-none text-[10px]">
            ▼
          </div>
        </div>

        {/* Export Report Button */}
        <button
          onClick={onExportCsv}
          type="button"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
        >
          <Download size={14} />
          <span>Export Report</span>
        </button>
      </div>
    </div>
  );
}
