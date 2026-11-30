"use client";

import { useState } from "react";
import Link from "next/link";
import { Layers, Calendar, Clock, ArrowRight, CheckCircle2, AlertTriangle, User } from "lucide-react";
import { formatINR } from "@/lib/utils";
import type { TargetDeadlineItem } from "@/app/actions/dashboard";

interface ServiceDeadlinesCardProps {
  deadlines?: TargetDeadlineItem[];
  activeCount?: number;
  monthlyCompletedCount?: number;
  userRole?: string;
}

export function ServiceDeadlinesCard({
  deadlines = [],
  activeCount = 0,
  monthlyCompletedCount = 0,
  userRole = "Administrator",
}: ServiceDeadlinesCardProps) {
  const [filter, setFilter] = useState<"all" | "due_soon" | "overdue">("all");

  const filteredDeadlines = deadlines.filter((item) => {
    if (filter === "due_soon") {
      return !item.isOverdue && item.daysRemaining <= 7 && item.daysRemaining >= 0;
    }
    if (filter === "overdue") {
      return item.isOverdue;
    }
    return true;
  });

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Not set";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return dateStr;
    }
  };

  const overdueCount = deadlines.filter((d) => d.isOverdue).length;
  const dueSoonCount = deadlines.filter((d) => !d.isOverdue && d.daysRemaining <= 7 && d.daysRemaining >= 0).length;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full">
      {/* Header */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-50 text-[#0481A2] flex items-center justify-center font-bold">
                <Calendar size={15} />
              </div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Service Target Dates &amp; Follow-up
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {userRole === "Administrator"
                ? "Tracking delivery deadlines and milestone follow-ups across all clients"
                : "Your assigned services, milestone deadlines, and target completion dates"}
            </p>
          </div>

          {/* Quick Metrics Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 size={13} />
              <span>Monthly Completed: {monthlyCompletedCount}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-[#243E76] border border-blue-200">
              <Layers size={13} />
              <span>Active Services: {activeCount}</span>
            </span>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center justify-between gap-2 pt-3 pb-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "all"
                  ? "bg-[#243E76] text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Deadlines ({deadlines.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("due_soon")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "due_soon"
                  ? "bg-[#0481A2] text-white shadow-2xs"
                  : "bg-sky-50 text-[#0481A2] hover:bg-sky-100"
              }`}
            >
              Due Soon ({dueSoonCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("overdue")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "overdue"
                  ? "bg-rose-600 text-white shadow-2xs"
                  : "bg-rose-50 text-rose-700 hover:bg-rose-100"
              }`}
            >
              Overdue ({overdueCount})
            </button>
          </div>

          <Link
            href="/services"
            className="text-xs font-semibold text-[#0481A2] hover:text-[#036c88] flex items-center gap-1 shrink-0"
          >
            <span>All Services</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        {/* List of Target Dates */}
        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
          {filteredDeadlines.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              No service deadlines in this category.
            </div>
          ) : (
            filteredDeadlines.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 px-2 rounded-xl transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {item.serviceName}
                    </span>
                    <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      {item.serviceCategory}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
                    <span className="font-semibold text-slate-700">Client: {item.clientName}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <User size={12} className="text-slate-400" />
                      <span>{item.assignedEmployeeName}</span>
                    </span>
                    {item.currentStageName && (
                      <>
                        <span>•</span>
                        <span className="text-sky-700 font-medium">Stage: {item.currentStageName}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:text-right shrink-0">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Target: {formatDate(item.expectedCompletionDate)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium block">
                      Value: {formatINR(item.totalAmount)}
                    </span>
                  </div>

                  <span
                    className={`text-[10.5px] font-bold px-2.5 py-1 rounded-lg shrink-0 whitespace-nowrap border ${
                      item.isOverdue
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : item.daysRemaining === 0
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : item.daysRemaining <= 7
                        ? "bg-sky-50 text-[#0481A2] border-sky-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {item.isOverdue
                      ? `Overdue (${Math.abs(item.daysRemaining)}d)`
                      : item.daysRemaining === 0
                      ? "Due Today"
                      : item.daysRemaining <= 7
                      ? `Due in ${item.daysRemaining}d`
                      : "On Track"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
