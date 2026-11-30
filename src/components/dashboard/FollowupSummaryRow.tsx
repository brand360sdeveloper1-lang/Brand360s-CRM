"use client";

import Link from "next/link";
import { CheckSquare, Calendar, Clock, TrendingUp, AlertCircle, ArrowRight } from "lucide-react";

interface FollowupSummaryRowProps {
  total?: number;
  today?: number;
  thisMonth?: number;
  future?: number;
  overdue?: number;
  userRole?: string;
}

export function FollowupSummaryRow({
  total = 0,
  today = 0,
  thisMonth = 0,
  future = 0,
  overdue = 0,
  userRole = "Administrator",
}: FollowupSummaryRowProps) {
  const cards = [
    {
      label: "Total Follow-ups",
      value: total,
      sublabel: userRole === "Administrator" ? "All active CRM prospects" : "Your assigned follow-ups",
      icon: CheckSquare,
      iconColor: "text-[#243E76]",
      iconBg: "bg-indigo-50",
      borderColor: "border-slate-200/80 hover:border-[#243E76]/40",
    },
    {
      label: "Today's Follow-up",
      value: today,
      sublabel: "Due for contact today",
      icon: Calendar,
      iconColor: "text-[#0481A2]",
      iconBg: "bg-sky-50",
      borderColor: "border-slate-200/80 hover:border-[#0481A2]/40",
    },
    {
      label: "Monthly Follow-up",
      value: thisMonth,
      sublabel: "Scheduled this month",
      icon: Clock,
      iconColor: "text-purple-600",
      iconBg: "bg-purple-50",
      borderColor: "border-slate-200/80 hover:border-purple-300",
    },
    {
      label: "Future Follow-ups",
      value: future,
      sublabel: "Scheduled for later dates",
      icon: TrendingUp,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
      borderColor: "border-slate-200/80 hover:border-emerald-300",
    },
    {
      label: "Overdue Follow-ups",
      value: overdue,
      sublabel: "Action required immediately",
      icon: AlertCircle,
      iconColor: overdue > 0 ? "text-rose-600" : "text-slate-400",
      iconBg: overdue > 0 ? "bg-rose-50" : "bg-slate-50",
      borderColor: overdue > 0 ? "border-rose-200 hover:border-rose-300" : "border-slate-200/80",
    },
  ];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
      <div className="flex items-center justify-between mb-3.5">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Follow-up Command Center</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0481A2] border border-sky-200">
              Real-time
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {userRole === "Administrator"
              ? "Comprehensive prospect follow-up pipeline across all sales reps"
              : "Your personal prospect pipeline and follow-up schedule"}
          </p>
        </div>
        <Link
          href="/follow-ups"
          className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] flex items-center gap-1 transition-colors"
        >
          <span>Open Follow-ups</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div
              key={i}
              className={`p-3.5 rounded-xl border ${c.borderColor} bg-slate-50/40 hover:bg-white hover:shadow-2xs transition-all flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-slate-600 truncate">{c.label}</span>
                <div className={`w-7 h-7 rounded-lg ${c.iconBg} ${c.iconColor} flex items-center justify-center shrink-0`}>
                  <Icon size={14} />
                </div>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {c.value.toLocaleString("en-IN")}
                </p>
                <p className="text-[10.5px] text-slate-400 mt-0.5 truncate">{c.sublabel}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
