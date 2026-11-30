"use client";

import { Users, FileText, CheckCircle2, TrendingUp } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface ReportsOverviewKpisProps {
  totalRevenue: number;
  newClients: number;
  invoicesPaid: number;
  followupsCompleted: number;
  collectionRate?: number;
}

export function ReportsOverviewKpis({
  totalRevenue = 158820,
  newClients = 5,
  invoicesPaid = 3,
  followupsCompleted = 2,
  collectionRate = 49,
}: ReportsOverviewKpisProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
      {/* 1. Total Revenue Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E2E8F0] shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          {/* Top Left Icon */}
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 text-[#0481A2] flex items-center justify-center shrink-0">
            <span className="text-base font-extrabold font-sans font-number">₹</span>
          </div>
          {/* Mini Sparkline Chart */}
          <div className="w-20 h-8 shrink-0 text-sky-400">
            <svg viewBox="0 0 100 40" fill="none" className="w-full h-full">
              <path
                d="M2 30 Q 25 15, 45 24 T 80 12 T 98 4"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M2 30 Q 25 15, 45 24 T 80 12 T 98 4 L 98 40 L 2 40 Z"
                fill="#38BDF8"
                fillOpacity="0.1"
              />
            </svg>
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-500">Total Revenue</p>
          <div className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight leading-tight mt-0.5 font-sans font-number">
            {formatINR(totalRevenue)}
          </div>
          <div className="flex items-center gap-1 text-xs font-medium text-emerald-600 mt-2">
            <TrendingUp size={13} />
            <span>12.8% from previous period</span>
          </div>
        </div>
      </div>

      {/* 2. New Clients Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E2E8F0] shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          {/* Top Left Icon */}
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 text-[#0284C7] flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          {/* Mini Sparkline Chart */}
          <div className="w-20 h-8 shrink-0 text-sky-400">
            <svg viewBox="0 0 100 40" fill="none" className="w-full h-full">
              <path
                d="M2 32 Q 22 26, 45 18 T 75 16 T 98 6"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M2 32 Q 22 26, 45 18 T 75 16 T 98 6 L 98 40 L 2 40 Z"
                fill="#38BDF8"
                fillOpacity="0.1"
              />
            </svg>
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-500">New Clients</p>
          <div className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight leading-tight mt-0.5 font-sans font-number">
            {newClients}
          </div>
          <div className="flex items-center gap-1 text-xs font-medium text-emerald-600 mt-2">
            <TrendingUp size={13} />
            <span>8.2% from previous period</span>
          </div>
        </div>
      </div>

      {/* 3. Invoices Paid Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E2E8F0] shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          {/* Top Left Icon */}
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-[#2563EB] flex items-center justify-center shrink-0">
            <FileText size={18} />
          </div>
          {/* Mini Sparkline Chart */}
          <div className="w-20 h-8 shrink-0 text-sky-400">
            <svg viewBox="0 0 100 40" fill="none" className="w-full h-full">
              <path
                d="M2 30 Q 30 32, 50 20 T 80 14 T 98 8"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M2 30 Q 30 32, 50 20 T 80 14 T 98 8 L 98 40 L 2 40 Z"
                fill="#38BDF8"
                fillOpacity="0.1"
              />
            </svg>
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-500">Invoices Paid</p>
          <div className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight leading-tight mt-0.5 font-sans font-number">
            {invoicesPaid}
          </div>
          <p className="text-xs font-medium text-slate-500 mt-2">
            {collectionRate}% collection rate
          </p>
        </div>
      </div>

      {/* 4. Follow-ups Completed Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E2E8F0] shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          {/* Top Left Icon */}
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          {/* Mini Sparkline Chart */}
          <div className="w-20 h-8 shrink-0 text-sky-400">
            <svg viewBox="0 0 100 40" fill="none" className="w-full h-full">
              <path
                d="M2 34 Q 25 24, 52 24 T 78 12 T 98 6"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M2 34 Q 25 24, 52 24 T 78 12 T 98 6 L 98 40 L 2 40 Z"
                fill="#38BDF8"
                fillOpacity="0.1"
              />
            </svg>
          </div>
        </div>

        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-500">Follow-ups Completed</p>
          <div className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight leading-tight mt-0.5 font-sans font-number">
            {followupsCompleted}
          </div>
          <div className="flex items-center gap-1 text-xs font-medium text-emerald-600 mt-2">
            <TrendingUp size={13} />
            <span>15.4% from previous period</span>
          </div>
        </div>
      </div>
    </div>
  );
}
