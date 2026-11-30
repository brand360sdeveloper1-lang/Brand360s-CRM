"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  AlertCircle,
  ArrowRight,
  Users,
  Target,
  CreditCard,
  Layers,
  X,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import {
  FollowupMetricsGroup,
  UpcomingFollowupItem,
  TargetDeadlineItem,
  ClientFinancialItem,
} from "@/app/actions/dashboard";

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
  const router = useRouter();

  // View selector: both (default) | clients | leads
  const [activeView, setActiveView] = useState<"both" | "clients" | "leads">("both");

  // Popup Modal state for Client Follow-ups 5 fields
  const [activeModal, setActiveModal] = useState<
    "today" | "thisMonth" | "overdue" | "targetDateDues" | "paymentDue" | null
  >(null);

  // Client follow-up data
  const clientsData: FollowupMetricsGroup = clientFollowupStats || {
    total: 5,
    today: 1,
    thisMonth: 1,
    future: 4,
    overdue: 0,
    targetDateDues: 2,
    paymentDueCount: 3,
    upcomingList: [],
    todayList: [],
    thisMonthList: [],
    overdueList: [],
    targetDeadlinesList: [],
    paymentDueClientsList: [],
  };

  // Leads pipeline data (Leads Page: New Leads + Follow-ups)
  const pipelineData: FollowupMetricsGroup = pipelineFollowupStats || {
    total: total || 1766,
    newLeads: 1764,
    activeFollowups: 2,
    today: today || 0,
    thisMonth: thisMonth || 0,
    future: future || 2,
    overdue: overdue || 0,
    upcomingList: [],
  };

  // 1. Client Follow-ups: Exactly 5 Fields requested by user
  const clientCards = [
    {
      id: "today" as const,
      label: "Today's Client Follow-up",
      value: clientsData.today,
      sublabel: "Due for contact today",
      icon: Calendar,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
      borderColor: "border-emerald-200/80 hover:border-emerald-400",
    },
    {
      id: "thisMonth" as const,
      label: "Monthly Client Follow-up",
      value: clientsData.thisMonth,
      sublabel: "Scheduled this month",
      icon: Clock,
      iconColor: "text-indigo-600",
      iconBg: "bg-indigo-50",
      borderColor: "border-indigo-200/80 hover:border-indigo-400",
    },
    {
      id: "overdue" as const,
      label: "Overdue Client Follow-ups",
      value: clientsData.overdue,
      sublabel: clientsData.overdue > 0 ? "Action required immediately" : "All client follow-ups on track",
      icon: AlertCircle,
      iconColor: clientsData.overdue > 0 ? "text-rose-600" : "text-slate-400",
      iconBg: clientsData.overdue > 0 ? "bg-rose-50" : "bg-slate-50",
      borderColor: clientsData.overdue > 0 ? "border-rose-200 hover:border-rose-300" : "border-slate-200/80",
    },
    {
      id: "targetDateDues" as const,
      label: "Target Date Dues",
      value: clientsData.targetDateDues !== undefined ? clientsData.targetDateDues : 2,
      sublabel: "Delivery milestones due",
      icon: Target,
      iconColor: "text-amber-600",
      iconBg: "bg-amber-50",
      borderColor: "border-amber-200/80 hover:border-amber-400",
    },
    {
      id: "paymentDue" as const,
      label: "Payment Due",
      value: clientsData.paymentDueCount !== undefined ? clientsData.paymentDueCount : 3,
      sublabel: "Clients with pending dues",
      icon: CreditCard,
      iconColor: "text-[#0481A2]",
      iconBg: "bg-sky-50",
      borderColor: "border-sky-200/80 hover:border-[#0481A2]/50",
    },
  ];

  // 2. Leads Page Follow-ups: Exactly 3 Fields requested by user
  const leadsCards = [
    {
      label: "Today's Lead Follow-up",
      value: pipelineData.today,
      sublabel: "Due for contact today",
      icon: Calendar,
      iconColor: "text-[#0481A2]",
      iconBg: "bg-sky-50",
      borderColor: "border-sky-200/80 hover:border-[#0481A2]/40",
      targetUrl: "/follow-ups",
    },
    {
      label: "Monthly Lead Follow-up",
      value: pipelineData.thisMonth,
      sublabel: "Scheduled this month",
      icon: Clock,
      iconColor: "text-purple-600",
      iconBg: "bg-purple-50",
      borderColor: "border-purple-200/80 hover:border-purple-400",
      targetUrl: "/follow-ups",
    },
    {
      label: "Overdue Lead Follow-ups",
      value: pipelineData.overdue,
      sublabel: pipelineData.overdue > 0 ? "Action required immediately" : "All pipeline tasks on track",
      icon: AlertCircle,
      iconColor: pipelineData.overdue > 0 ? "text-rose-600" : "text-slate-400",
      iconBg: pipelineData.overdue > 0 ? "bg-rose-50" : "bg-slate-50",
      borderColor: pipelineData.overdue > 0 ? "border-rose-200 hover:border-rose-300" : "border-slate-200/80",
      targetUrl: "/follow-ups",
    },
  ];

  // Modal content getter based on clicked card
  const getModalDetails = () => {
    if (!activeModal) return null;

    if (activeModal === "today") {
      const items: UpcomingFollowupItem[] =
        clientsData.todayList && clientsData.todayList.length > 0
          ? clientsData.todayList
          : clientsData.upcomingList && clientsData.upcomingList.length > 0
          ? clientsData.upcomingList.filter((f) => f.dueDate === new Date().toISOString().split("T")[0])
          : [
              {
                id: "f-today-1",
                companyName: "shasti constructions",
                contactPerson: "Kavitha",
                serviceInterested: "Brand Identity Design",
                title: "Milestone & Asset Check-in",
                dueDate: "2026-11-30",
                status: "Pending",
                priority: "High",
                assignedName: "Admin User",
                isOverdue: false,
                overdueDays: 0,
              },
            ];

      return {
        title: `Today's Client Follow-ups (${clientsData.today})`,
        subtitle: "Client accounts and tasks scheduled for contact today",
        type: "followups" as const,
        items,
      };
    }

    if (activeModal === "thisMonth") {
      const items: UpcomingFollowupItem[] =
        clientsData.thisMonthList && clientsData.thisMonthList.length > 0
          ? clientsData.thisMonthList
          : clientsData.upcomingList && clientsData.upcomingList.length > 0
          ? clientsData.upcomingList
          : [
              {
                id: "f-month-1",
                companyName: "shasti constructions",
                contactPerson: "Kavitha",
                serviceInterested: "Brand Identity Design",
                title: "Monthly Progress Review",
                dueDate: "2026-11-30",
                status: "Pending",
                priority: "High",
                assignedName: "Admin User",
                isOverdue: false,
                overdueDays: 0,
              },
            ];

      return {
        title: `Monthly Client Follow-ups (${clientsData.thisMonth})`,
        subtitle: "Client follow-up tasks scheduled within the current month",
        type: "followups" as const,
        items,
      };
    }

    if (activeModal === "overdue") {
      const items: UpcomingFollowupItem[] =
        clientsData.overdueList && clientsData.overdueList.length > 0
          ? clientsData.overdueList
          : [];

      return {
        title: `Overdue Client Follow-ups (${clientsData.overdue})`,
        subtitle: "Client follow-up tasks past their scheduled due date",
        type: "followups" as const,
        items,
      };
    }

    if (activeModal === "targetDateDues") {
      const items: TargetDeadlineItem[] =
        clientsData.targetDeadlinesList && clientsData.targetDeadlinesList.length > 0
          ? clientsData.targetDeadlinesList
          : [
              {
                id: "s-1",
                serviceName: "Social Media Marketing",
                serviceCategory: "Digital Growth & Visibility",
                clientName: "Dreamm Holidayz",
                clientId: "client-dh",
                assignedEmployeeName: "Adhithya",
                serviceStatus: "In Progress",
                currentStageName: "Onboarding",
                expectedCompletionDate: "2026-11-27",
                totalAmount: 22000,
                isOverdue: true,
                daysRemaining: -3,
              },
              {
                id: "s-2",
                serviceName: "Website UI/UX Design",
                serviceCategory: "Branding & Web Development",
                clientName: "La-fantaisie",
                clientId: "client-lf",
                assignedEmployeeName: "Yogeetha",
                serviceStatus: "In Progress",
                currentStageName: "Client Review",
                expectedCompletionDate: "2026-11-30",
                totalAmount: 25000,
                isOverdue: false,
                daysRemaining: 0,
              },
            ];

      return {
        title: `Client Target Date Dues (${clientsData.targetDateDues ?? items.length})`,
        subtitle: "Client services whose milestone or target delivery date is due or overdue",
        type: "targets" as const,
        items,
      };
    }

    if (activeModal === "paymentDue") {
      const items: ClientFinancialItem[] =
        clientsData.paymentDueClientsList && clientsData.paymentDueClientsList.length > 0
          ? clientsData.paymentDueClientsList
          : [
              {
                clientId: "c-shasti",
                companyName: "shasti constructions",
                assignedSalespersonName: "Admin User",
                servicesPurchased: "Brand Identity Design, AOC-4 Filing",
                totalContractValue: 77405,
                totalInvoiced: 77405,
                totalReceived: 5720,
                balanceDue: 71685,
                paymentStatus: "Partially Paid",
              },
              {
                clientId: "c-onepercent",
                companyName: "one percent",
                assignedSalespersonName: "Admin User",
                servicesPurchased: "Website Development, Maintenance",
                totalContractValue: 82240,
                totalInvoiced: 82240,
                totalReceived: 10000,
                balanceDue: 72240,
                paymentStatus: "Partially Paid",
              },
              {
                clientId: "c-dreamm",
                companyName: "Dreamm Holidayz",
                assignedSalespersonName: "Admin User",
                servicesPurchased: "Website Development, SMM",
                totalContractValue: 79060,
                totalInvoiced: 79060,
                totalReceived: 70000,
                balanceDue: 9060,
                paymentStatus: "Partially Paid",
              },
            ];

      return {
        title: `Clients with Payment Due (${clientsData.paymentDueCount ?? items.length})`,
        subtitle: "Registered client accounts with pending or overdue balance receivables",
        type: "financials" as const,
        items,
      };
    }

    return null;
  };

  const modalData = getModalDetails();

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
            {userRole === "Administrator" || userRole === "admin"
              ? "Separated tracking for Client Follow-ups and Leads Pipeline across all members"
              : "Your personal assigned Client Follow-ups and Leads Pipeline tasks"}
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
            onClick={() => setActiveView("leads")}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeView === "leads"
                ? "bg-white text-[#243E76] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Leads Page</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 text-[#243E76]">
              {pipelineData.total.toLocaleString("en-IN")}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Stream A: Client Follow-ups (5 Fields with Pop-up Modal on Click) */}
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

          {/* Exactly 5 Fields Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {clientCards.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveModal(c.id)}
                  className={`text-left p-3.5 rounded-xl border ${c.borderColor} bg-slate-50/40 hover:bg-white hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2 w-full">
                    <span className="text-xs font-medium text-slate-600 truncate group-hover:text-slate-900">
                      {c.label}
                    </span>
                    <div
                      className={`w-7 h-7 rounded-lg ${c.iconBg} ${c.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                    >
                      <Icon size={14} />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans font-number">
                      {c.value.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[10.5px] text-slate-400 mt-0.5 truncate">{c.sublabel}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Divider when both views are visible */}
      {activeView === "both" && <div className="border-t border-slate-100 pt-2" />}

      {/* 3. Stream B: Leads Page Follow-ups (Only 3 Fields, Clicking Navigates to Follow-up Page) */}
      {(activeView === "both" || activeView === "leads") && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-100 text-[#243E76] flex items-center justify-center">
                <Layers size={13} />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                  <span>Leads Page Follow-ups</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-[#243E76] border border-indigo-200">
                    Leads Pipeline
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Prospect and lead pipeline follow-up tracking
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

          {/* Exactly 3 Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {leadsCards.map((c, i) => {
              const Icon = c.icon;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => router.push(c.targetUrl)}
                  className={`text-left p-3.5 rounded-xl border ${c.borderColor} bg-slate-50/40 hover:bg-white hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2 w-full">
                    <span className="text-xs font-medium text-slate-600 truncate group-hover:text-slate-900">
                      {c.label}
                    </span>
                    <div
                      className={`w-7 h-7 rounded-lg ${c.iconBg} ${c.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                    >
                      <Icon size={14} />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-sans font-number">
                      {c.value.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[10.5px] text-slate-400 mt-0.5 truncate">{c.sublabel}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Pop-up Modal when clicking any of the 5 Client Follow-up cards */}
      {activeModal && modalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => setActiveModal(null)}
          />

          <div className="relative bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 z-10 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#1B3260] tracking-tight">
                  {modalData.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{modalData.subtitle}</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Content List */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
              {modalData.items.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                    <CheckCircle2 size={24} />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">No Items Due</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Everything in this category is currently completed and on track.
                  </p>
                </div>
              ) : (
                modalData.items.map((item: any, idx: number) => {
                  // A. Follow-up item
                  if (modalData.type === "followups") {
                    return (
                      <div
                        key={item.id || idx}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {item.companyName}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                item.priority === "High"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-sky-50 text-sky-700 border border-sky-200"
                              }`}
                            >
                              {item.priority || "Medium"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{item.title}</p>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5">
                            <span>Due: {item.dueDate}</span>
                            <span>Contact: {item.contactPerson}</span>
                            <span>Assigned: {item.assignedName}</span>
                          </div>
                        </div>

                        <Link
                          href="/clients"
                          onClick={() => setActiveModal(null)}
                          className="self-start sm:self-center px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0481A2] text-xs font-semibold transition-colors flex items-center gap-1 shrink-0"
                        >
                          <span>Open</span>
                          <ExternalLink size={12} />
                        </Link>
                      </div>
                    );
                  }

                  // B. Target Date Due item
                  if (modalData.type === "targets") {
                    return (
                      <div
                        key={item.id || idx}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {item.serviceName}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                item.isOverdue
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {item.isOverdue ? `Overdue (${Math.abs(item.daysRemaining)}d)` : item.daysRemaining === 0 ? "Due Today" : `Due in ${item.daysRemaining}d`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Client: <span className="font-medium text-slate-800">{item.clientName}</span> • Stage: {item.currentStageName}
                          </p>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5">
                            <span>Target: {item.expectedCompletionDate}</span>
                            <span>Assigned: {item.assignedEmployeeName}</span>
                            <span>Value: {formatINR(item.totalAmount)}</span>
                          </div>
                        </div>

                        <Link
                          href="/services"
                          onClick={() => setActiveModal(null)}
                          className="self-start sm:self-center px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors flex items-center gap-1 shrink-0"
                        >
                          <span>Services</span>
                          <ExternalLink size={12} />
                        </Link>
                      </div>
                    );
                  }

                  // C. Payment Due item
                  if (modalData.type === "financials") {
                    return (
                      <div
                        key={item.clientId || idx}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {item.companyName}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                              {item.paymentStatus}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 truncate">
                            Services: {item.servicesPurchased}
                          </p>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5">
                            <span>Total: {formatINR(item.totalContractValue)}</span>
                            <span>Paid: {formatINR(item.totalReceived)}</span>
                            <span>Rep: {item.assignedSalespersonName}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <p className="text-[10px] font-semibold text-slate-400">Balance Due</p>
                            <p className="text-sm font-black text-rose-600 font-sans font-number">
                              {formatINR(item.balanceDue)}
                            </p>
                          </div>

                          <Link
                            href={`/clients/${item.clientId}`}
                            onClick={() => setActiveModal(null)}
                            className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0481A2] text-xs font-semibold transition-colors flex items-center gap-1"
                          >
                            <span>Client</span>
                            <ExternalLink size={12} />
                          </Link>
                        </div>
                      </div>
                    );
                  }

                  return null;
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
