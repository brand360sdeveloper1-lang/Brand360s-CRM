"use client";

import { useState } from "react";
import { 
  BarChart as RechartsBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { BarChart3 } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface ServiceStatusItem {
  name: string;
  count: number;
  pct: string;
  color: string;
}

interface RevenueIntervalItem {
  interval: string;
  invoiced: number;
  received: number;
}

interface SalesServiceAnalyticsCardProps {
  serviceStatuses?: ServiceStatusItem[];
  totalServices?: number;
  revenueData?: RevenueIntervalItem[];
  selectedPeriod?: string;
  onPeriodChange?: (period: string) => void;
}

export function SalesServiceAnalyticsCard({
  serviceStatuses = [],
  totalServices = 10,
  revenueData = [],
  selectedPeriod = "This Month",
  onPeriodChange,
}: SalesServiceAnalyticsCardProps) {
  const [activePeriod, setActivePeriod] = useState(selectedPeriod);

  // Period switch handler
  const handlePeriodClick = (p: string) => {
    setActivePeriod(p);
    if (onPeriodChange) onPeriodChange(p);
  };

  // Default service breakdown matching real CRM services
  const defaultServices: ServiceStatusItem[] = serviceStatuses.length > 0 ? serviceStatuses : [
    { name: "Completed", count: 1, pct: "10.0%", color: "#10B981" },
    { name: "Processing", count: 4, pct: "40.0%", color: "#0284C7" },
    { name: "Documents Pending", count: 5, pct: "50.0%", color: "#F59E0B" },
    { name: "Waiting for Approval", count: 0, pct: "0.0%", color: "#8B5CF6" },
    { name: "On Hold", count: 0, pct: "0.0%", color: "#94A3B8" },
    { name: "Cancelled", count: 0, pct: "0.0%", color: "#EF4444" },
  ];

  const total = defaultServices.reduce((sum, d) => sum + d.count, 0) || totalServices;

  // Real interval data or November weekly timeline
  const chartData: RevenueIntervalItem[] = revenueData.length > 0 ? revenueData : [
    { interval: "1 - 7 Nov", invoiced: 0, received: 0 },
    { interval: "8 - 14 Nov", invoiced: 0, received: 0 },
    { interval: "15 - 21 Nov", invoiced: 234565, received: 128100 },
    { interval: "22 - 28 Nov", invoiced: 86740, received: 25000 },
    { interval: "29 - 30 Nov", invoiced: 0, received: 5720 },
  ];

  const formatYAxis = (value: number) => {
    if (value === 0) return "₹0";
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1).replace(/\.0$/, "")}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
    return `₹${value}`;
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full space-y-4">
      {/* 1. Header with Icon, Title, Subtitle, and Period Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-[#0481A2] flex items-center justify-center shrink-0 border border-sky-100">
            <BarChart3 size={17} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1B3260] tracking-tight">
              Sales &amp; Service Analytics
            </h3>
            <p className="text-xs text-slate-500">
              Track your business performance and service trends
            </p>
          </div>
        </div>

        {/* Period Selector Pills */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          {["This Month", "Last 3 Months", "Last 6 Months"].map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => handlePeriodClick(period)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                activePeriod === period
                  ? "bg-[#1B3260] text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {period}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Side-by-side Layout: Donut Chart on Left, Bar Chart on Right */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1">
        {/* Left Sub-section: Service Status Donut Chart & Legend */}
        <div className="md:col-span-5 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-3">
          {/* Donut Chart with Center Text */}
          <div className="relative w-[140px] h-[140px] shrink-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={defaultServices}
                  innerRadius={46}
                  outerRadius={68}
                  paddingAngle={2}
                  dataKey="count"
                >
                  {defaultServices.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} services`, name]}
                  contentStyle={{ backgroundColor: "#FFFFFF", borderRadius: "8px", border: "1px solid #E2E8F0", fontSize: "11px" }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-black text-slate-900 font-sans font-number">{total}</span>
              <span className="text-[10px] text-slate-400 font-medium -mt-0.5">Services</span>
            </div>
          </div>

          {/* Donut Legend */}
          <div className="space-y-1 text-xs min-w-[150px]">
            {defaultServices.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-slate-700">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 truncate text-[11px] font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-slate-900 ml-2 font-sans font-number text-[11px] whitespace-nowrap">
                  {item.count} <span className="font-normal text-slate-400 text-[10px]">({item.pct})</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Divider for md screens */}
        <div className="hidden md:block w-px h-40 bg-slate-100 mx-auto" />

        {/* Right Sub-section: Revenue Trend Bar Chart */}
        <div className="md:col-span-6 flex flex-col justify-between h-full space-y-2">
          {/* Revenue Trend Header & Legend */}
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-800">Revenue Trend</h4>
              <p className="text-[11px] text-slate-400">Invoiced vs. Payments Received</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                <span>Invoiced Amount</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#1E3A8A]" />
                <span>Payments Received</span>
              </div>
            </div>
          </div>

          {/* Bar Chart Container */}
          <div className="h-[155px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F8FAFC" />
                <XAxis 
                  dataKey="interval" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 10, fill: "#64748B" }} 
                />
                <YAxis 
                  tickFormatter={formatYAxis} 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 10, fill: "#64748B" }} 
                />
                <Tooltip
                  formatter={(value: any) => [`₹${(Number(value) || 0).toLocaleString('en-IN')}`, ""]}
                  contentStyle={{ backgroundColor: "#FFFFFF", borderRadius: "8px", border: "1px solid #E2E8F0", fontSize: "11px" }}
                />
                <Bar dataKey="invoiced" name="Invoiced Amount" fill="#38BDF8" radius={[3, 3, 0, 0]} barSize={10} />
                <Bar dataKey="received" name="Payments Received" fill="#1E3A8A" radius={[3, 3, 0, 0]} barSize={10} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
