"use client";

import Link from "next/link";
import { Zap, ArrowRight, CreditCard, Calendar, UserPlus } from "lucide-react";

export interface ActivityItem {
  id: string;
  timeDisplay: string;
  description: string;
  badgeText?: string;
  badgeColor?: string;
  iconType?: "payment" | "followup" | "client";
}

interface RecentActivityCardProps {
  activities?: ActivityItem[];
}

export function RecentActivityCard({ activities = [] }: RecentActivityCardProps) {
  // Real CRM default activities if empty
  const defaultActivities: ActivityItem[] = activities.length > 0 ? activities : [
    {
      id: "act-1",
      timeDisplay: "Today, 10:45 AM",
      description: "Payment received – ₹5,720 from shasti constructions",
      badgeText: "Verified",
      badgeColor: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      iconType: "payment",
    },
    {
      id: "act-2",
      timeDisplay: "Today, 09:20 AM",
      description: "Client follow-up scheduled – Dreamm Holidayz",
      badgeText: "Scheduled",
      badgeColor: "bg-sky-50 text-[#0481A2] border border-sky-200",
      iconType: "followup",
    },
    {
      id: "act-3",
      timeDisplay: "Yesterday, 06:15 PM",
      description: "Payment received – ₹10,000 from one percent",
      badgeText: "Verified",
      badgeColor: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      iconType: "payment",
    },
    {
      id: "act-4",
      timeDisplay: "26 Nov, 03:30 PM",
      description: "Payment received – ₹20,000 from La-fantaisie",
      badgeText: "Verified",
      badgeColor: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      iconType: "payment",
    },
  ];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center shrink-0 border border-sky-100">
            <Zap size={16} className="fill-[#0284C7]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1B3260] tracking-tight">Recent Activity</h3>
            <p className="text-xs text-slate-500">Latest updates across your CRM</p>
          </div>
        </div>

        <Link
          href="/clients"
          className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] flex items-center gap-1 transition-colors"
        >
          <span>View All</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {/* Timeline List */}
      <div className="space-y-3.5 flex-1 flex flex-col justify-around relative">
        {/* Subtle connecting vertical line */}
        <div className="absolute left-[13px] top-3 bottom-3 w-px bg-slate-100 -z-0" />

        {defaultActivities.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3 min-w-0">
              {/* Circular Icon with Soft Tint */}
              <div className="w-7 h-7 rounded-full bg-cyan-50 border border-cyan-200 text-[#0481A2] flex items-center justify-center shrink-0 shadow-2xs">
                {item.iconType === "payment" ? (
                  <CreditCard size={13} />
                ) : item.iconType === "client" ? (
                  <UserPlus size={13} />
                ) : (
                  <Calendar size={13} />
                )}
              </div>

              {/* Time display */}
              <span className="text-[11.5px] font-medium text-slate-400 whitespace-nowrap shrink-0">
                {item.timeDisplay}
              </span>

              {/* Action Description */}
              <p className="text-xs font-semibold text-slate-800 truncate">
                {item.description}
              </p>
            </div>

            {/* Optional badge */}
            {item.badgeText && (
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${item.badgeColor || "bg-sky-50 text-[#0481A2]"}`}>
                {item.badgeText}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
