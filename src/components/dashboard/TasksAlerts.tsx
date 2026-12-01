"use client";

import Link from "next/link";
import { 
  Bell, 
  Calendar, 
  RefreshCw, 
  FileText, 
  ChevronRight,
  ArrowRight
} from "lucide-react";

interface TasksAlertsProps {
  overdueCount?: number;
  followupsTodayCount?: number;
  renewalsDueCount?: number;
  servicesPendingDocsCount?: number;
}

export function TasksAlerts({ 
  overdueCount = 0,
  followupsTodayCount = 1,
  renewalsDueCount = 1,
  servicesPendingDocsCount = 5,
}: TasksAlertsProps) {
  const alerts = [
    {
      id: "1",
      label: "Overdue Payments & Invoices",
      count: overdueCount,
      href: "/invoices",
      icon: Calendar,
      cardBg: "bg-rose-50/70 hover:bg-rose-50 border-rose-100",
      iconColor: "text-rose-500",
      badgeColor: "bg-rose-100 text-rose-700",
    },
    {
      id: "2",
      label: "Follow-ups Due Today",
      count: followupsTodayCount,
      href: "/follow-ups",
      icon: Calendar,
      cardBg: "bg-sky-50/70 hover:bg-sky-50 border-sky-100",
      iconColor: "text-sky-600",
      badgeColor: "bg-sky-100 text-sky-700",
    },
    {
      id: "3",
      label: "Upcoming Service Renewals",
      count: renewalsDueCount,
      href: "/renewals",
      icon: RefreshCw,
      cardBg: "bg-amber-50/70 hover:bg-amber-50 border-amber-100",
      iconColor: "text-amber-600",
      badgeColor: "bg-amber-100 text-amber-700",
    },
    {
      id: "4",
      label: "Services Pending Documents",
      count: servicesPendingDocsCount,
      href: "/services",
      icon: FileText,
      cardBg: "bg-purple-50/70 hover:bg-purple-50 border-purple-100",
      iconColor: "text-purple-600",
      badgeColor: "bg-purple-100 text-purple-700",
    },
  ];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full">
      {/* Header matching mockup */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0 border border-rose-100">
            <Bell size={16} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1B3260] tracking-tight">Upcoming Tasks &amp; Alerts</h3>
            <p className="text-xs text-slate-500">Your attention required</p>
          </div>
        </div>

        <Link
          href="/follow-ups"
          className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] flex items-center gap-1 transition-colors"
        >
          <span>View All</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {/* 4 Pastel Alert Rows */}
      <div className="space-y-2 flex-1 flex flex-col justify-around my-1">
        {alerts.map((alert) => {
          const Icon = alert.icon;
          return (
            <Link
              key={alert.id}
              href={alert.href}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${alert.cardBg} transition-all text-xs group shadow-2xs`}
            >
              <div className="flex items-center gap-3">
                <Icon size={15} className={alert.iconColor} />
                <span className="font-semibold text-slate-800 group-hover:text-slate-900">{alert.label}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs font-sans font-number ${alert.badgeColor}`}>
                  {alert.count}
                </span>
                <ChevronRight size={14} className="text-slate-400 group-hover:text-slate-600 transition-colors" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
