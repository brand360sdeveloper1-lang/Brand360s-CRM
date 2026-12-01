"use client";

import { useState } from "react";
import { Calendar, Users, Download, ChevronDown } from "lucide-react";

interface SalespersonOption {
  id: string;
  name: string;
}

interface ReportsExecutiveHeaderProps {
  selectedPeriod: string;
  onPeriodChange: (period: "all" | "this-month" | "last-month" | "last-3-months" | "last-6-months" | "this-year") => void;
  selectedSalesperson: string;
  onSalespersonChange: (salespersonId: string) => void;
  salespeople: SalespersonOption[];
  onExportReport: () => void;
  userRole?: string;
}

export function ReportsExecutiveHeader({
  selectedPeriod,
  onPeriodChange,
  selectedSalesperson,
  onSalespersonChange,
  salespeople = [],
  onExportReport,
}: ReportsExecutiveHeaderProps) {
  const periodOptions: { key: "all" | "this-month" | "last-month" | "last-3-months" | "last-6-months" | "this-year"; label: string }[] = [
    { key: "this-month", label: "Last 30 days" },
    { key: "this-month", label: "This Month" },
    { key: "last-month", label: "Last Month" },
    { key: "last-3-months", label: "Last 3 Months" },
    { key: "last-6-months", label: "Last 6 Months" },
    { key: "this-year", label: "This Year" },
    { key: "all", label: "All Time" },
  ];

  // Helper label display
  const currentPeriodLabel =
    selectedPeriod === "this-month"
      ? "Last 30 days"
      : selectedPeriod === "last-month"
      ? "Last Month"
      : selectedPeriod === "last-3-months"
      ? "Last 3 Months"
      : selectedPeriod === "last-6-months"
      ? "Last 6 Months"
      : selectedPeriod === "this-year"
      ? "This Year"
      : "All Time";

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-1">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold font-heading text-[#1B3260] tracking-tight">
          Reports &amp; Analytics
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Track sales activity, client growth and revenue performance.
        </p>
      </div>

      {/* Right Controls: Period dropdown, Salespeople dropdown, Export CTA */}
      <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
        {/* 1. Date Range Dropdown */}
        <div className="relative inline-flex items-center">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer pointer-events-none">
            <Calendar size={14} className="text-slate-500 shrink-0" />
            <span>{currentPeriodLabel}</span>
            <ChevronDown size={13} className="text-slate-400 ml-1" />
          </div>
          <select
            value={selectedPeriod}
            onChange={(e) => onPeriodChange(e.target.value as any)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-xs"
            aria-label="Filter by time period"
          >
            <option value="this-month">Last 30 days</option>
            <option value="this-month">This Month</option>
            <option value="last-month">Last Month</option>
            <option value="last-3-months">Last 3 Months</option>
            <option value="last-6-months">Last 6 Months</option>
            <option value="this-year">This Year</option>
            <option value="all">All Time</option>
          </select>
        </div>

        {/* 2. Salespeople Dropdown */}
        <div className="relative inline-flex items-center">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer pointer-events-none">
            <Users size={14} className="text-slate-500 shrink-0" />
            <span>
              {selectedSalesperson === "all"
                ? "All salespeople"
                : salespeople.find((s) => s.id === selectedSalesperson)?.name || "All salespeople"}
            </span>
            <ChevronDown size={13} className="text-slate-400 ml-1" />
          </div>
          <select
            value={selectedSalesperson}
            onChange={(e) => onSalespersonChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-xs"
            aria-label="Filter by salesperson"
          >
            <option value="all">All salespeople</option>
            {salespeople.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.name}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Export Report CTA Button */}
        <button
          onClick={onExportReport}
          type="button"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
        >
          <Download size={14} />
          <span>Export Report</span>
        </button>
      </div>
    </div>
  );
}
