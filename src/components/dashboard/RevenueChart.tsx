"use client";

import { useState, useEffect } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { Maximize2, ChevronDown } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface RevenueInterval {
  interval: string;
  invoiced: number;
  received: number;
}

interface RevenueChartProps {
  data?: RevenueInterval[];
  thisMonthData?: RevenueInterval[];
  lastMonthData?: RevenueInterval[];
  periodLabel?: string;
  totalInvoiced?: number;
  totalReceived?: number;
  onPeriodChange?: (period: "This Month" | "Last Month") => void;
}

export function RevenueChart({ 
  data = [], 
  thisMonthData,
  lastMonthData,
  periodLabel = "This Month",
  totalInvoiced = 0,
  totalReceived = 0,
  onPeriodChange,
}: RevenueChartProps) {
  const [selectedMonth, setSelectedMonth] = useState<"This Month" | "Last Month">(
    periodLabel === "Last Month" ? "Last Month" : "This Month"
  );

  useEffect(() => {
    if (periodLabel === "Last Month" || periodLabel === "This Month") {
      setSelectedMonth(periodLabel);
    }
  }, [periodLabel]);

  // Determine active dataset
  let activeData: RevenueInterval[] = data;
  if (selectedMonth === "This Month" && thisMonthData && thisMonthData.length > 0) {
    activeData = thisMonthData;
  } else if (selectedMonth === "Last Month" && lastMonthData && lastMonthData.length > 0) {
    activeData = lastMonthData;
  } else if (activeData.length === 0) {
    activeData = [
      { interval: "1 - 7 Nov", invoiced: 0, received: 0 },
      { interval: "8 - 14 Nov", invoiced: 0, received: 0 },
      { interval: "15 - 21 Nov", invoiced: 82240, received: 50440 },
      { interval: "22 - 28 Nov", invoiced: 173400, received: 102660 },
      { interval: "29 - 30 Nov", invoiced: 56165, received: 5720 },
    ];
  }

  const calcTotalInvoiced = activeData.reduce((sum, d) => sum + d.invoiced, 0);
  const calcTotalReceived = activeData.reduce((sum, d) => sum + d.received, 0);

  const handleDropdownChange = (newVal: "This Month" | "Last Month") => {
    setSelectedMonth(newVal);
    if (onPeriodChange) {
      onPeriodChange(newVal);
    }
  };

  const formatYAxis = (value: number) => {
    if (value === 0) return "₹0";
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1).replace(/\.0$/, "")}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
    return `₹${value}`;
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight">Revenue Trend</h3>
          <p className="text-xs text-slate-500">Invoiced vs. Payments Received</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Dropdown for This Month / Last Month */}
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => handleDropdownChange(e.target.value as "This Month" | "Last Month")}
              aria-label="Select Revenue Period"
              className="appearance-none text-xs font-semibold text-[#0481A2] bg-[#E0F2F7] hover:bg-[#D0ECF4] border border-[#CBE5ED] pl-3 pr-7 py-1 rounded-lg cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#0481A2] transition-colors"
            >
              <option value="This Month">This Month</option>
              <option value="Last Month">Last Month</option>
            </select>
            <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#0481A2] pointer-events-none" />
          </div>

          <button 
            type="button"
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Expand"
          >
            <Maximize2 size={13} />
          </button>
        </div>
      </div>

      {/* Chart Area */}
      <div className="h-[210px] w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={activeData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis 
              dataKey="interval" 
              tickLine={false} 
              axisLine={false} 
              tick={{ fontSize: 11, fill: "#64748B" }} 
            />
            <YAxis 
              tickFormatter={formatYAxis} 
              tickLine={false} 
              axisLine={false} 
              tick={{ fontSize: 11, fill: "#64748B" }} 
            />
            <Tooltip
              formatter={(value: any) => [`₹${(Number(value) || 0).toLocaleString('en-IN')}`, ""]}
              contentStyle={{ backgroundColor: "#FFFFFF", borderRadius: "8px", border: "1px solid #E2E8F0", fontSize: "12px", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
            />
            <Bar dataKey="invoiced" name="Invoiced Amount" fill="#38BDF8" radius={[4, 4, 0, 0]} barSize={13} />
            <Bar dataKey="received" name="Payments Received" fill="#1E3A8A" radius={[4, 4, 0, 0]} barSize={13} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Custom Bottom Legend matching image */}
      <div className="flex items-center justify-center gap-6 pt-3 border-t border-slate-100 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] shrink-0" />
          <span>Invoiced Amount ({formatINR(calcTotalInvoiced)})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1E3A8A] shrink-0" />
          <span>Payments Received ({formatINR(calcTotalReceived)})</span>
        </div>
      </div>
    </div>
  );
}
