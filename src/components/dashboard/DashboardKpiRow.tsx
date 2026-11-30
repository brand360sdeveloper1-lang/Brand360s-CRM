"use client";

import { Users, Layers, CheckCircle2, Clock, IndianRupee, FileWarning } from "lucide-react";
import { StatCard } from "./StatCard";
import { formatINR } from "@/lib/utils";

interface DashboardKpiRowProps {
  totalClients?: number;
  totalClientsChange?: string | null;
  newClients?: number;
  newClientsChange?: string | null;
  activeServices?: number;
  activeServicesChange?: string | null;
  pendingServices?: number;
  pendingServicesChange?: string | null;
  totalAmount?: number;
  paymentsReceived?: number;
  paymentsReceivedChange?: string | null;
  outstanding?: number;
  outstandingChange?: string | null;
  paymentDue?: number;
  monthlyCompleted?: number;
}

export function DashboardKpiRow({
  totalClients = 6,
  totalClientsChange = "+6.7% vs. last month",
  activeServices = 10,
  activeServicesChange = "+8.1% vs. last month",
  totalAmount = 311805,
  paymentsReceived = 153100,
  paymentsReceivedChange = "+18.9% vs. last month",
  outstanding = 158705,
  outstandingChange = "-5.4% vs. last month",
  paymentDue = 158705,
  monthlyCompleted = 0,
}: DashboardKpiRowProps) {
  const cards = [
    {
      label: "Total Clients",
      value: totalClients.toString(),
      icon: Users,
      iconColor: "text-[#2563EB]",
      iconBg: "bg-blue-50",
    },
    {
      label: "Active Services",
      value: activeServices.toString(),
      icon: Layers,
      iconColor: "text-[#0481A2]",
      iconBg: "bg-sky-50",
    },
    {
      label: "Monthly Completed",
      value: monthlyCompleted.toString(),
      icon: CheckCircle2,
      iconColor: "text-emerald-700",
      iconBg: "bg-emerald-50",
    },
    {
      label: "Total Amount",
      value: formatINR(totalAmount),
      icon: IndianRupee,
      iconColor: "text-purple-700",
      iconBg: "bg-purple-50",
    },
    {
      label: "Payment Received",
      value: formatINR(paymentsReceived),
      icon: CheckCircle2,
      iconColor: "text-emerald-700",
      iconBg: "bg-emerald-50",
    },
    {
      label: "Payment Due",
      value: formatINR(paymentDue),
      icon: Clock,
      iconColor: "text-amber-700",
      iconBg: "bg-amber-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4 my-2">
      {cards.map((c) => (
        <StatCard key={c.label} {...c} />
      ))}
    </div>
  );
}
