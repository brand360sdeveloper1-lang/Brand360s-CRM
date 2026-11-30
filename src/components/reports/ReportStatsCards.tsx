"use client";

import { IndianRupee, CheckCircle2, Clock, FileText, Users, Layers } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { ReportSummaryKpis } from "@/app/actions/reports";

interface ReportStatsCardsProps {
  kpis: ReportSummaryKpis;
}

export function ReportStatsCards({ kpis }: ReportStatsCardsProps) {
  const cards = [
    {
      label: "Total Amount",
      value: formatINR(kpis.totalAmount),
      sublabel: "Contract & invoice volume",
      icon: IndianRupee,
      iconBg: "bg-purple-100",
      iconColor: "text-purple-700",
    },
    {
      label: "Payment Received",
      value: formatINR(kpis.paymentsReceived),
      sublabel: `${kpis.collectionRate}% collected funds`,
      icon: CheckCircle2,
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-700",
    },
    {
      label: "Payment Due",
      value: formatINR(kpis.paymentDue),
      sublabel: "Pending receivable balance",
      icon: Clock,
      iconBg: kpis.paymentDue > 0 ? "bg-amber-100" : "bg-slate-100",
      iconColor: kpis.paymentDue > 0 ? "text-amber-800" : "text-slate-600",
    },
    {
      label: "Total Invoiced",
      value: formatINR(kpis.totalInvoiced),
      sublabel: "Official tax invoices issued",
      icon: FileText,
      iconBg: "bg-sky-100",
      iconColor: "text-[#0481A2]",
    },
    {
      label: "Total Clients",
      value: kpis.totalClients.toString(),
      sublabel: "Registered accounts",
      icon: Users,
      iconBg: "bg-blue-100",
      iconColor: "text-[#243E76]",
    },
    {
      label: "Active Services",
      value: kpis.activeServices.toString(),
      sublabel: `${kpis.completedServices} jobs completed`,
      icon: Layers,
      iconBg: "bg-teal-100",
      iconColor: "text-teal-700",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5 sm:gap-4 w-full">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100/90 shadow-2xs relative overflow-hidden flex items-start justify-between gap-3 transition-all duration-200 hover:shadow-xs min-h-[96px] min-w-0"
          >
            {/* Subtle organic decorative wave */}
            <div className="pointer-events-none absolute right-0 bottom-0 w-24 h-16 opacity-35">
              <svg viewBox="0 0 120 80" fill="none" className="w-full h-full">
                <path
                  d="M120 80C90 75 70 50 80 20C90 -5 110 5 120 0V80Z"
                  fill="#0481A2"
                  opacity="0.25"
                />
                <path
                  d="M120 80C80 80 50 65 60 40C70 15 100 25 120 15V80Z"
                  fill="#38BDF8"
                  opacity="0.2"
                />
              </svg>
            </div>

            {/* Content (Value, Label, Sublabel) */}
            <div className="z-10 min-w-0 flex-1">
              <div className="text-lg sm:text-xl font-extrabold text-[#111827] tracking-tight leading-tight font-sans font-number whitespace-nowrap">
                {card.value}
              </div>
              <p className="text-xs font-semibold text-slate-500 mt-1 leading-snug">
                {card.label}
              </p>
              {card.sublabel && (
                <p className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">
                  {card.sublabel}
                </p>
              )}
            </div>

            {/* Icon */}
            <div
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 z-10 transition-transform duration-200 group-hover:scale-105 shadow-2xs ${card.iconBg} ${card.iconColor}`}
            >
              <Icon size={19} className="shrink-0 stroke-[2.2]" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
