"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { BarChart2, PieChart as PieChartIcon } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface RevenuePoint {
  date: string;
  revenue: number;
  previousPeriod: number;
}

interface InvoiceBreakdown {
  total: number;
  paid: number;
  pending: number;
  overdue: number;
  draft: number;
}

interface ReportsVisualChartsRowProps {
  revenuePoints?: RevenuePoint[];
  invoiceStatus?: InvoiceBreakdown;
}

export function ReportsVisualChartsRow({
  revenuePoints = [],
  invoiceStatus = {
    total: 10,
    paid: 3,
    pending: 7,
    overdue: 0,
    draft: 0,
  },
}: ReportsVisualChartsRowProps) {
  // Real or structured revenue trend points matching media_1796037545331_ca02d211.jpg
  const chartData: RevenuePoint[] =
    revenuePoints.length > 0
      ? revenuePoints
      : [
          { date: "Nov 01", revenue: 28500, previousPeriod: 18000 },
          { date: "Nov 07", revenue: 49200, previousPeriod: 32000 },
          { date: "Nov 14", revenue: 65100, previousPeriod: 41000 },
          { date: "Nov 21", revenue: 112000, previousPeriod: 74000 },
          { date: "Nov 30", revenue: 158820, previousPeriod: 96000 },
        ];

  // Invoice status distribution for the donut
  const donutData = [
    { name: "Paid", count: invoiceStatus.paid, color: "#06B6D4" }, // Cyan / Teal
    { name: "Pending", count: invoiceStatus.pending, color: "#1E3A8A" }, // Deep Navy
    { name: "Overdue", count: invoiceStatus.overdue, color: "#F59E0B" }, // Amber
    { name: "Draft", count: invoiceStatus.draft, color: "#CBD5E1" }, // Slate light
  ];

  const formatYAxis = (val: number) => {
    if (val === 0) return "₹0";
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(1).replace(/\.0$/, "")}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
    return `₹${val}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch w-full">
      {/* 1. Left Card: Revenue Overview (Area Chart) */}
      <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        {/* Header & Legend */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <BarChart2 size={18} className="text-[#0481A2]" />
            <h3 className="text-base font-bold text-[#1B3260] tracking-tight">
              Revenue Overview
            </h3>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" />
              <span>Revenue</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              <span>Previous Period</span>
            </div>
          </div>
        </div>

        {/* Area Chart */}
        <div className="h-[230px] sm:h-[250px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueOverviewGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "#64748B", fontWeight: 500 }}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "#64748B", fontWeight: 500 }}
              />
              <Tooltip
                formatter={(val: any, name: any) => [
                  formatINR(Number(val) || 0),
                  name === "revenue" ? "Current Revenue" : "Previous Period",
                ]}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: "12px",
                  border: "1px solid #E2E8F0",
                  fontSize: "12px",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)",
                }}
              />
              {/* Previous period line */}
              <Area
                type="monotone"
                dataKey="previousPeriod"
                stroke="#94A3B8"
                strokeWidth={2}
                strokeDasharray="4 4"
                fill="none"
                dot={{ r: 3, fill: "#94A3B8" }}
              />
              {/* Primary current revenue area */}
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#06B6D4"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#revenueOverviewGrad)"
                dot={{ r: 4, fill: "#06B6D4", stroke: "#FFFFFF", strokeWidth: 2 }}
                activeDot={{ r: 6, fill: "#0481A2", stroke: "#FFFFFF", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Right Card: Invoice Status (Donut Chart) */}
      <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <PieChartIcon size={18} className="text-[#0481A2]" />
            <h3 className="text-base font-bold text-[#1B3260] tracking-tight">
              Invoice Status
            </h3>
          </div>
        </div>

        {/* Donut and Legend */}
        <div className="flex items-center justify-around gap-4 flex-1 py-3">
          {/* Donut Chart with Centered Total */}
          <div className="relative w-[150px] h-[150px] shrink-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  innerRadius={48}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="count"
                >
                  {donutData.map((entry, idx) => (
                    <Cell key={`donut-cell-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`${val} invoices`, name]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "8px",
                    border: "1px solid #E2E8F0",
                    fontSize: "11px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-900 font-sans font-number">
                {invoiceStatus.total}
              </span>
              <span className="text-xs text-slate-400 font-medium -mt-0.5">Total</span>
            </div>
          </div>

          {/* Status Breakdown Legend */}
          <div className="space-y-2 text-xs min-w-[110px]">
            {donutData.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-slate-600 font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-slate-900 font-sans font-number">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
