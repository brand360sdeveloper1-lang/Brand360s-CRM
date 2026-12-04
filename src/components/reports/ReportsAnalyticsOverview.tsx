"use client";

import {
  FileText,
  Hourglass,
  AlertTriangle,
  Percent,
  Database,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { OverviewKpis } from "@/app/actions/reports";

interface ReportsAnalyticsOverviewProps {
  overviewKpis: OverviewKpis;
}

export function ReportsAnalyticsOverview({
  overviewKpis,
}: ReportsAnalyticsOverviewProps) {
  const renderSparkline = (variant: number) => {
    const paths = [
      "M 0 32 Q 25 22, 48 26 T 78 14 T 100 6",
      "M 0 28 Q 25 18, 45 25 T 76 16 T 100 10",
      "M 0 30 Q 28 24, 50 18 T 78 14 T 100 8",
      "M 0 34 Q 25 26, 48 22 T 76 14 T 100 8",
      "M 0 29 Q 25 18, 52 24 T 78 16 T 100 10",
    ];
    const d = paths[variant % paths.length];
    return (
      <div className="w-16 sm:w-20 h-8 shrink-0 pointer-events-none">
        <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={`sparkGrad-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <path d={d} fill="none" stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" />
          <path d={`${d} L 100 40 L 0 40 Z`} fill={`url(#sparkGrad-${variant})`} />
        </svg>
      </div>
    );
  };

  const metricCards = [
    {
      title: "Total Invoiced",
      value: formatINR(overviewKpis.totalInvoiced),
      iconComponent: FileText,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Payment Received",
      value: formatINR(overviewKpis.revenueCollected),
      iconComponent: Database,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Outstanding Dues",
      value: formatINR(overviewKpis.outstandingDues),
      iconComponent: Hourglass,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Overdue Amount",
      value: formatINR(overviewKpis.overdueAmount),
      iconComponent: AlertTriangle,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
    {
      title: "Collection Rate",
      value: `${overviewKpis.collectionRate}%`,
      iconComponent: Percent,
      iconBg: "bg-sky-50 text-[#0481A2] border-sky-100",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {metricCards.map((card, idx) => {
        const IconComp = card.iconComponent;
        return (
          <div
            key={idx}
            className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                <IconComp size={16} />
              </div>
              {renderSparkline(idx)}
            </div>

            <div className="mt-3">
              <p className="text-[11px] font-medium text-slate-500 truncate">{card.title}</p>
              <div className="text-xl sm:text-[22px] font-extrabold text-slate-900 font-sans font-number tracking-tight mt-0.5 leading-tight">
                {card.value}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
