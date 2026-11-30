"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckSquare,
  Calendar,
  Clock,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  Users,
  Layers,
  Sparkles,
} from "lucide-react";

interface FollowupMetricsGroup {
  total: number;
  today: number;
  thisMonth: number;
  future: number;
  overdue: number;
  newLeads?: number;
  activeFollowups?: number;
}

interface FollowupSummaryRowProps {
  clientFollowupStats?: FollowupMetricsGroup;
  pipelineFollowupStats?: FollowupMetricsGroup;
  total?: number;
  today?: number;
  thisMonth?: number;
  future?: number;
  overdue?: number;
  userRole?: string;
}

export function FollowupSummaryRow({
  clientFollowupStats,
  pipelineFollowupStats,
  total = 0,
  today = 0,
  thisMonth = 0,
  future = 0,
  overdue = 0,
  userRole = "Administrator",
}: FollowupSummaryRowProps) {
  // View selector: both (default) | clients | pipeline
  const [activeView, setActiveView] = useState<"both" | "clients" | "pipeline">("both");

  // Client follow-up data
  const clientsData: FollowupMetricsGroup = clientFollowupStats || {
    total: 5,
    today: 1,
    thisMonth: 1,
    future: 4,
    overdue: 0,
  };

  // Pipeline follow-up data (Follow-up Page: New Leads + Follow-ups)
  const pipelineData: FollowupMetricsGroup = pipelineFollowupStats || {
    total: total || 1005,
    newLeads: 1000,
    activeFollowups: 5,
    today: today || 1,
    thisMonth: thisMonth || 1001,
    future: future || 4,
    overdue: overdue || 1000,
  };

  const clientCards = [
    {
      label: "Total Client Follow-ups",
      value: clientsData.total,
      sublabel: userRole === "Administrator" ? "Registered client accounts" : "Your assigned client follow-ups",
      icon: Users,
      iconColor: "text-[#0481A2]",
      iconBg: "bg-sky-50",
      borderColor: "border-sky-200/80 hover:border-[#0481A2]/50",
    },
    {
      label: "Today's Client Follow-up",
      value: clientsData.today,
      sublabel: "Due for contact today",
      icon: Calendar,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
      borderColor: "border-emerald-200/80 hover:border-emerald-400",
    },
    {
      label: "Monthly Client Follow-up",
      value: clientsData.thisMonth,
      sublabel: "Scheduled this month",
      icon: Clock,
      iconColor: "text-indigo-600",
      iconBg: "bg-indigo-50",
      borderColor: "border-indigo-200/80 hover:border-indigo-400",
    },
    {
      label: "Future Client Follow-ups",
      value: clientsData.future,
      sublabel: "Scheduled for later dates",
      icon: TrendingUp,
      iconColor: "text-teal-600",
      iconBg: "bg-teal-50",
      borderColor: "border-teal-200/80 hover:border-teal-400",
    },
    {
      label: "Overdue Client Follow-ups",
      value: clientsData.overdue,
      sublabel: clientsData.overdue > 0 ? "Action required immediately" : "All client follow-ups on track",
      icon: AlertCircle,
      iconColor: clientsData.overdue > 0 ? "text-rose-600" : "text-slate-400",
      iconBg: clientsData.overdue > 0 ? "bg-rose-50" : "bg-slate-50",
      borderColor: clientsData.overdue > 0 ? "border-rose-200 hover:border-rose-300" : "border-slate-200/80",
    },
  ];

  const pipelineCards = [
    {
      label: "Total Follow-up Page",
      value: pipelineData.total,
      sublabel: pipelineData.newLeads !== undefined && pipelineData.activeFollowups !== undefined
        ? `${pipelineData.newLeads} Leads + ${pipelineData.activeFollowups} Follow-ups`
        : "Added count: Leads + Follow-ups",
      icon: CheckSquare,
      iconColor: "text-[#243E76]",
      iconBg: "bg-indigo-50",
      borderColor: "border-[#243E76]/30 hover:border-[#243E76]/60",
    },
    {
      label: "Today's Follow-up",
      value: pipelineData.today,
      sublabel: "Due for contact today",
      icon: Calendar,
      iconColor: "text-[#0481A2]",
      iconBg: "bg-sky-50",
      borderColor: "border-sky-200/80 hover:border-[#0481A2]/40",
    },
    {
      label: "Monthly Follow-up",
      value: pipelineData.thisMonth,
      sublabel: "Scheduled this month",
      icon: Clock,
      iconColor: "text-purple-600",
      iconBg: "bg-purple-50",
      borderColor: "border-purple-200/80 hover:border-purple-400",
    },
    {
      label: "Future Follow-ups",
      value: pipelineData.future,
      sublabel: "Scheduled for later dates",
      icon: TrendingUp,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
      borderColor: "border-emerald-200/80 hover:border-emerald-400",
    },
    {
      label: "Overdue Follow-ups",
      value: pipelineData.overdue,
      sublabel: pipelineData.overdue > 0 ? "Action required immediately" : "All pipeline tasks on track",
      icon: AlertCircle,
      iconColor: pipelineData.overdue > 0 ? "text-rose-600" : "text-slate-400",
      iconBg: pipelineData.overdue > 0 ? "bg-rose-50" : "bg-slate-50",
      borderColor: pipelineData.overdue > 0 ? "border-rose-200 hover:border-rose-300" : "border-slate-200/80",
    },
  ];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-xs space-y-5">
      {/* 1. Main Header with View Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Follow-up Command Center</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0481A2] border border-sky-200">
              Real-time
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {userRole === "Administrator"
              ? "Separated tracking for Client Follow-ups and Follow-up Page Pipeline (New Leads + Follow-ups)"
              : "Your assigned Client Follow-ups and Follow-up Page Pipeline tasks"}
          </p>
        </div>

        {/* View Toggle Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveView("both")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeView === "both"
                ? "bg-white text-[#1B3260] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Streams
          </button>
          <button
            type="button"
            onClick={() => setActiveView("clients")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeView === "clients"
                ? "bg-white text-[#0481A2] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Client Follow-ups</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-100 text-[#0481A2]">
              {clientsData.total}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView("pipeline")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeView === "pipeline"
                ? "bg-white text-[#243E76] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Follow-up Page</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 text-[#243E76]">
              {pipelineData.total.toLocaleString("en-IN")}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Stream A: Client Follow-ups (Separate Stream for Registered Clients) */}
      {(activeView === "both" || activeView === "clients") && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-sky-100 text-[#0481A2] flex items-center justify-center">
                <Users size={13} />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                  <span>Client Follow-ups</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-[#0481A2] border border-sky-200">
                    Client Accounts
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Follow-up tasks associated with registered clients
                </p>
              </div>
            </div>

            <Link
              href="/clients"
              className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] flex items-center gap-1 transition-colors"
            >
              <span>View Clients</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {clientCards.map((c, i) => {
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
      )}

      {/* Divider when both views are visible */}
      {activeView === "both" && (
        <div className="border-t border-slate-100 pt-2" />
      )}

      {/* 3. Stream B: Follow-up Page Follow-ups (Added count of New Leads + Follow-ups) */}
      {(activeView === "both" || activeView === "pipeline") && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-100 text-[#243E76] flex items-center justify-center">
                <Layers size={13} />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                  <span>Follow-up Page Follow-ups</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-[#243E76] border border-indigo-200">
                    New Leads + Follow-ups
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Added count of New Leads ({pipelineData.newLeads?.toLocaleString("en-IN") || 0}) and All Follow-ups ({pipelineData.activeFollowups?.toLocaleString("en-IN") || 0}) in the Follow-ups page
                </p>
              </div>
            </div>

            <Link
              href="/follow-ups"
              className="text-xs font-semibold text-[#243E76] hover:text-[#16284F] flex items-center gap-1 transition-colors"
            >
              <span>Open Follow-ups Page</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {pipelineCards.map((c, i) => {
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
      )}
    </div>
  );
}
