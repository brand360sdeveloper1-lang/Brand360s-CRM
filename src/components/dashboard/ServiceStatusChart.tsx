"use client";

import Link from "next/link";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowRight, Settings } from "lucide-react";

interface ServiceStatusChartProps {
  data?: { name: string; count: number; pct: string; color: string }[];
  totalTrackedServices?: number;
}

export function ServiceStatusChart({ 
  data = [], 
  totalTrackedServices = 10 
}: ServiceStatusChartProps) {
  // Real service distribution grouped matching the mockup: Active, Pending, On Hold, Cancelled
  const chartData = data.length > 0 ? data : [
    { name: "Active", count: 4, pct: "40.0%", color: "#06B6D4" },
    { name: "Pending", count: 5, pct: "50.0%", color: "#F59E0B" },
    { name: "Completed", count: 1, pct: "10.0%", color: "#10B981" },
    { name: "On Hold", count: 0, pct: "0.0%", color: "#A855F7" },
    { name: "Cancelled", count: 0, pct: "0.0%", color: "#EF4444" },
  ];

  const total = chartData.reduce((sum, d) => sum + d.count, 0) || totalTrackedServices || 10;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-[#0481A2] flex items-center justify-center shrink-0 border border-sky-100">
            <Settings size={16} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1B3260] tracking-tight">Service Status</h3>
            <p className="text-xs text-slate-500">Current service distribution</p>
          </div>
        </div>

        <Link
          href="/services"
          className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] flex items-center gap-1 transition-colors"
        >
          <span>View Details</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {/* Side-by-side content: Donut on Left, Vertical Legend on Right */}
      <div className="flex items-center justify-between gap-3 flex-1 my-1">
        {/* Left: Donut Chart with Center Text */}
        <div className="relative w-[150px] h-[150px] sm:w-[160px] sm:h-[160px] shrink-0 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                innerRadius={48}
                outerRadius={70}
                paddingAngle={2}
                dataKey="count"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${value} services`, name]}
                contentStyle={{ backgroundColor: "#FFFFFF", borderRadius: "8px", border: "1px solid #E2E8F0", fontSize: "12px" }}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center label matching mockup: "10 Total" */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xl sm:text-2xl font-black text-slate-900 font-sans font-number">{total}</span>
            <span className="text-[11px] text-slate-400 font-medium -mt-0.5">Total</span>
          </div>
        </div>

        {/* Right: Vertical Legend List */}
        <div className="flex-1 space-y-1.5 pl-2 text-xs">
          {chartData.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-slate-700">
              <div className="flex items-center gap-2 truncate">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-slate-600 truncate text-[11.5px] font-medium">{item.name}</span>
              </div>
              <span className="font-bold text-slate-900 ml-2 font-sans font-number text-[11.5px] whitespace-nowrap">
                {item.count} <span className="font-normal text-slate-400 text-[10.5px]">({item.pct})</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
