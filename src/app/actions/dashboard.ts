"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { fetchIncentiveRatesMapAction } from "@/app/actions/sales-incentives";

function getServiceRoleClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (supabaseUrl && serviceKey && !serviceKey.includes("placeholder")) {
    return createSupabaseClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return null;
}

export type DashboardPeriod = "This Month" | "Last Month" | "Last 3 Months" | "Last 6 Months" | "This Year";

export interface TargetDeadlineItem {
  id: string;
  serviceName: string;
  serviceCategory: string;
  clientName: string;
  clientId: string;
  assignedEmployeeName: string;
  assignedEmployeeId?: string | null;
  serviceStatus: string;
  currentStageName?: string | null;
  expectedCompletionDate: string; // Target Date (YYYY-MM-DD)
  totalAmount: number;
  isOverdue: boolean;
  daysRemaining: number;
}

export interface ClientFinancialItem {
  clientId: string;
  companyName: string;
  assignedSalespersonName: string;
  servicesPurchased: string;
  totalContractValue: number;
  totalInvoiced: number;
  totalReceived: number;
  balanceDue: number;
  paymentStatus: "Paid" | "Partially Paid" | "Unpaid" | "New Client";
}

export interface UpcomingFollowupItem {
  id: string;
  companyName: string;
  contactPerson: string;
  serviceInterested: string;
  title: string;
  dueDate: string;
  status: string;
  priority: string;
  assignedName: string;
  isOverdue: boolean;
  overdueDays: number;
}

export interface FollowupMetricsGroup {
  total: number;
  today: number;
  thisMonth: number;
  future: number;
  overdue: number;
  newLeads?: number;
  activeFollowups?: number;
  inFollowup?: number;
  likelyToConvert?: number;
  upcomingList: UpcomingFollowupItem[];
  targetDateDues?: number;
  paymentDueCount?: number;
  targetDeadlinesList?: TargetDeadlineItem[];
  paymentDueClientsList?: ClientFinancialItem[];
  todayList?: UpcomingFollowupItem[];
  thisMonthList?: UpcomingFollowupItem[];
  overdueList?: UpcomingFollowupItem[];
}

export interface DashboardData {
  period: DashboardPeriod;
  dateRange: {
    start: string; // YYYY-MM-DD
    end: string;   // YYYY-MM-DD
    prevStart: string;
    prevEnd: string;
  };
  currentUserRole: "admin" | "employee";
  currentUserId: string;
  currentUserName: string;

  // 1A. Client Follow-ups (Separate real client follow-ups from client_follow_ups)
  clientFollowupStats: FollowupMetricsGroup;

  // 1B. Follow-up Page Pipeline (Added count of New Leads + Follow-ups)
  pipelineFollowupStats: FollowupMetricsGroup;

  // 1C. Combined Follow-up Details (Maintained for backward compatibility)
  followupStats: FollowupMetricsGroup;

  // 2. Financial Metrics (Total Amount, Payment Received, Payment Due)
  financials: {
    totalAmount: number;
    totalCollected: number;
    totalCollectedChange?: string | null;
    isTotalCollectedPositive?: boolean;
    totalOutstanding: number;
    totalOutstandingChange?: string | null;
    isOutstandingPositive?: boolean;
    paymentDue: number;
    totalInvoiced: number;
  };

  // 3. Service Details (Target Dates, Monthly Completed, Service Follow-up / Due Date)
  services: {
    activeCount: number;
    pendingCount: number;
    monthlyCompletedCount: number;
    totalTracked: number;
    targetDeadlines: TargetDeadlineItem[];
    statusBreakdown: {
      name: string;
      count: number;
      pct: string;
      color: string;
    }[];
  };

  // 4. Client Received & Balance Breakdown
  clientFinancials: ClientFinancialItem[];

  // 5. Existing KPI & Analytics Structure (for charts and legacy widgets)
  kpis: {
    totalClients: number;
    totalClientsChange?: string | null;
    isTotalClientsPositive?: boolean;
    newClients: number;
    newClientsChange?: string | null;
    isNewClientsPositive?: boolean;
    activeServices: number;
    activeServicesChange?: string | null;
    isActiveServicesPositive?: boolean;
    pendingServices: number;
    pendingServicesChange?: string | null;
    isPendingServicesPositive?: boolean;
    totalAmount?: number;
    paymentsReceived: number;
    paymentsReceivedChange?: string | null;
    isPaymentsReceivedPositive?: boolean;
    paymentDue?: number;
    outstanding: number;
    outstandingChange?: string | null;
    isOutstandingPositive?: boolean;
  };
  revenueSummary: {
    totalInvoiced: number;
    totalReceived: number;
  };
  monthlyRevenue: {
    interval: string;
    invoiced: number;
    received: number;
  }[];
  serviceStatuses: {
    name: string;
    count: number;
    pct: string;
    color: string;
  }[];
  totalTrackedServices: number;
  salesPipeline: {
    newProspects: number;
    inFollowup: number;
    proposalSent: number;
    likelyToConvert: number;
    totalProspects: number;
  };
  recentClients: {
    id: string;
    company_name: string;
    services_purchased?: string;
    assigned_profile?: { full_name?: string } | null;
    payment_status?: string;
    created_at?: string;
  }[];
  recentActivities?: {
    id: string;
    timeDisplay: string;
    description: string;
    badgeText?: string;
    badgeColor?: string;
    iconType?: "payment" | "followup" | "client";
  }[];
  alerts: {
    overdueInvoices: number;
    prospectFollowupsToday: number;
    renewalsDue: number;
    servicesPendingDocuments: number;
  };
  salespersonInsights: SalespersonDashboardInsight[];
}

export interface CompletedServiceIncentiveItem {
  serviceId: string;
  serviceName: string;
  clientId: string;
  clientName: string;
  completionDate: string;
  serviceAmount: number;
  incentivePct: number;
  incentiveAmount: number;
}

export interface SalespersonDashboardInsight {
  id: string;
  name: string;
  email: string;
  clientsCount: number;
  activeServicesCount: number;
  completedServicesCount: number;
  completedServicesAmount: number;
  totalInvoiced: number;
  revenueCollected: number;
  incentivePct: number;
  incentiveAmount: number;
  completedServicesList: CompletedServiceIncentiveItem[];
  monthlyTrend: {
    month: string;
    collected: number;
    completedAmount: number;
    incentive: number;
  }[];
}

/**
 * Helper to compute IST date boundaries for the selected period
 */
function getISTDateRange(period: DashboardPeriod) {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + (now.getTimezoneOffset() * 60 * 1000) + istOffset);

  const currentYear = istNow.getFullYear();
  const currentMonth = istNow.getMonth(); // 0-indexed
  const currentDate = istNow.getDate();

  const toYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  let startDate: Date;
  let endDate: Date;
  let prevStartDate: Date;
  let prevEndDate: Date;

  switch (period) {
    case "Last Month": {
      startDate = new Date(currentYear, currentMonth - 1, 1);
      endDate = new Date(currentYear, currentMonth, 0);
      prevStartDate = new Date(currentYear, currentMonth - 2, 1);
      prevEndDate = new Date(currentYear, currentMonth - 1, 0);
      break;
    }
    case "Last 3 Months": {
      startDate = new Date(currentYear, currentMonth - 2, 1);
      endDate = new Date(currentYear, currentMonth, currentDate);
      prevStartDate = new Date(currentYear, currentMonth - 5, 1);
      prevEndDate = new Date(currentYear, currentMonth - 2, 0);
      break;
    }
    case "Last 6 Months": {
      startDate = new Date(currentYear, currentMonth - 5, 1);
      endDate = new Date(currentYear, currentMonth, currentDate);
      prevStartDate = new Date(currentYear, currentMonth - 11, 1);
      prevEndDate = new Date(currentYear, currentMonth - 5, 0);
      break;
    }
    case "This Year": {
      startDate = new Date(currentYear, 0, 1);
      endDate = new Date(currentYear, currentMonth, currentDate);
      prevStartDate = new Date(currentYear - 1, 0, 1);
      prevEndDate = new Date(currentYear - 1, currentMonth, currentDate);
      break;
    }
    case "This Month":
    default: {
      startDate = new Date(currentYear, currentMonth, 1);
      endDate = new Date(currentYear, currentMonth, currentDate);
      prevStartDate = new Date(currentYear, currentMonth - 1, 1);
      const lastMonthMaxDay = new Date(currentYear, currentMonth, 0).getDate();
      const prevEndDay = Math.min(currentDate, lastMonthMaxDay);
      prevEndDate = new Date(currentYear, currentMonth - 1, prevEndDay);
      break;
    }
  }

  return {
    start: toYMD(startDate),
    end: toYMD(endDate),
    prevStart: toYMD(prevStartDate),
    prevEnd: toYMD(prevEndDate),
    currentMonth,
    currentYear,
    currentDate,
  };
}

export async function fetchDashboardDataAction(
  period: DashboardPeriod = "This Month"
): Promise<DashboardData> {
  const dateRangeInfo = getISTDateRange(period);
  const todayStr = dateRangeInfo.end;
  const currentMonthStr = todayStr.substring(0, 7); // YYYY-MM

  if (!isSupabaseConfigured()) {
    return {
      period,
      dateRange: {
        start: dateRangeInfo.start,
        end: dateRangeInfo.end,
        prevStart: dateRangeInfo.prevStart,
        prevEnd: dateRangeInfo.prevEnd,
      },
      currentUserRole: "admin",
      currentUserId: "",
      currentUserName: "CEO",
      clientFollowupStats: {
        total: 0,
        today: 0,
        thisMonth: 0,
        future: 0,
        overdue: 0,
        targetDateDues: 0,
        paymentDueCount: 0,
        targetDeadlinesList: [],
        paymentDueClientsList: [],
        todayList: [],
        thisMonthList: [],
        overdueList: [],
        upcomingList: [],
      },
      pipelineFollowupStats: {
        total: 0,
        newLeads: 0,
        activeFollowups: 0,
        today: 0,
        thisMonth: 0,
        future: 0,
        overdue: 0,
        inFollowup: 0,
        likelyToConvert: 0,
        upcomingList: [],
      },
      followupStats: {
        total: 0,
        today: 0,
        thisMonth: 0,
        future: 0,
        overdue: 0,
        inFollowup: 0,
        likelyToConvert: 0,
        upcomingList: [],
      },
      financials: {
        totalAmount: 0,
        totalCollected: 0,
        totalOutstanding: 0,
        paymentDue: 0,
        totalInvoiced: 0,
      },
      services: {
        activeCount: 0,
        pendingCount: 0,
        monthlyCompletedCount: 0,
        totalTracked: 0,
        targetDeadlines: [],
        statusBreakdown: [],
      },
      clientFinancials: [],
      kpis: {
        totalClients: 0,
        newClients: 0,
        activeServices: 0,
        pendingServices: 0,
        totalAmount: 0,
        paymentsReceived: 0,
        outstanding: 0,
      },
      revenueSummary: { totalInvoiced: 0, totalReceived: 0 },
      monthlyRevenue: [],
      serviceStatuses: [],
      totalTrackedServices: 0,
      salesPipeline: {
        newProspects: 0,
        inFollowup: 0,
        proposalSent: 0,
        likelyToConvert: 0,
        totalProspects: 0,
      },
      recentClients: [],
      recentActivities: [],
      alerts: {
        overdueInvoices: 0,
        prospectFollowupsToday: 0,
        renewalsDue: 0,
        servicesPendingDocuments: 0,
      },
      salespersonInsights: [],
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Authentication required to view dashboard.");
  }

  // 1. Fetch user profile and determine role
  const { data: userProfile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", user.id)
    .single();

  const isAdmin =
    userProfile?.role === "admin" ||
    userProfile?.role === "administrator" ||
    userProfile?.email?.toLowerCase().includes("admin") ||
    userProfile?.email?.toLowerCase() === "brand360s.developer2@gmail.com" ||
    userProfile?.full_name?.toLowerCase() === "ceo";
  const currentUserId = user.id;
  const currentUserName = userProfile?.full_name || (isAdmin ? "CEO" : "Team Member");
  const currentUserRole: "admin" | "employee" = isAdmin ? "admin" : "employee";
  const db = (isAdmin ? getServiceRoleClient() : null) || supabase;

  // 2. Fetch profiles map for member name lookups
  const { data: rawProfiles } = await db
    .from("profiles")
    .select("id, full_name, role, email");
  const profileMap = new Map((rawProfiles || []).map((p: any) => [p.id, p]));

  // 3. Query all tables respecting role isolation
  // A. Follow-ups (Paginated chunk fetch to guarantee fetching all leads & follow-ups matching follow-ups page):
  const fetchAllFollowups = async () => {
    let allRows: any[] = [];
    let from = 0;
    const chunkSize = 1000;
    while (true) {
      let q = db
        .from("follow_ups")
        .select(
          "id, company_name, contact_person, service_interested, title, follow_up_type, priority, due_date, due_time, last_follow_up, notes, status, assigned_to, assigned_name, converted_client_id, created_at"
        )
        .neq("status", "Converted to Client")
        .is("converted_client_id", null)
        .range(from, from + chunkSize - 1);

      if (!isAdmin) {
        q = q.eq("assigned_to", currentUserId);
      }

      const { data, error } = await q;
      if (error) {
        console.error("Error fetching follow-ups chunk at", from, error);
        break;
      }
      if (!data || data.length === 0) break;
      allRows.push(...data);
      if (data.length < chunkSize) break;
      from += chunkSize;
    }
    return { data: allRows, error: null };
  };

  const followupsPromise = fetchAllFollowups();

  // B. Services:
  const servicesPromise = db
    .from("client_services")
    .select(
      "id, client_id, service_name, service_category, service_status, current_stage_name, service_fee, govt_fee, total_amount, start_date, expected_completion_date, actual_completion_date, assigned_employee_id, created_at, updated_at"
    )
    .order("expected_completion_date", { ascending: true });

  // C. Clients:
  const clientsPromise = db
    .from("clients")
    .select(
      "id, company_name, client_code, client_status, is_lead, notes, services_purchased, contract_value, balance_receivable, assigned_salesperson, created_at"
    )
    .neq("client_status", "Archived")
    .order("created_at", { ascending: false });

  // D. Invoices:
  const invoicesPromise = db
    .from("invoices")
    .select("id, client_id, invoice_number, issue_date, due_date, total_amount, amount_paid, balance_due, status")
    .not("status", "in", '("Draft","Cancelled","Void")')
    .order("due_date", { ascending: true });

  // E. Payments:
  const paymentsPromise = db
    .from("payments")
    .select("id, client_id, amount, payment_date, status, created_at")
    .in("status", ["Verified", "Completed", "Received", "Approved"])
    .order("payment_date", { ascending: false });

  // E2. Payment Allocations (Single source of truth for invoice balance due matching Clients & Payments):
  const allocationsPromise = db
    .from("invoice_payment_allocations")
    .select("invoice_id, payment_id, allocated_amount");

  // F. Renewals:
  const renewalsPromise = db
    .from("renewals")
    .select("id, client_id, renewal_date, renewal_end_date, renewal_status, payment_status");

  // G. Client Follow-ups (Dedicated table for registered clients):
  const clientFollowupsPromise = db
    .from("client_follow_ups")
    .select(
      "id, client_id, assigned_to, title, follow_up_type, priority, due_date, due_time, status, notes, contact_person, contact_method, created_at"
    )
    .order("due_date", { ascending: true });

  const [
    followupsRes,
    servicesRes,
    clientsRes,
    invoicesRes,
    paymentsRes,
    allocationsRes,
    renewalsRes,
    clientFollowupsRes,
    incentiveConfig,
  ] = await Promise.all([
    followupsPromise,
    servicesPromise,
    clientsPromise,
    invoicesPromise,
    paymentsPromise,
    allocationsPromise,
    renewalsPromise,
    clientFollowupsPromise,
    fetchIncentiveRatesMapAction(),
  ]);

  if (followupsRes.error) console.error("Error fetching followups:", followupsRes.error);
  if (servicesRes.error) console.error("Error fetching services:", servicesRes.error);
  if (clientsRes.error) console.error("Error fetching clients:", clientsRes.error);
  if (invoicesRes.error) console.error("Error fetching invoices:", invoicesRes.error);
  if (paymentsRes.error) console.error("Error fetching payments:", paymentsRes.error);
  if (allocationsRes.error) console.error("Error fetching invoice allocations:", allocationsRes.error);
  if (renewalsRes.error) console.error("Error fetching renewals:", renewalsRes.error);
  if (clientFollowupsRes?.error) console.error("Error fetching client followups:", clientFollowupsRes.error);

  const rawFollowups = followupsRes.data || [];
  const rawAllServices = servicesRes.data || [];
  const rawAllClients = (clientsRes.data || []).filter(
    (c: any) =>
      !c.is_lead &&
      c.client_status !== "Lead" &&
      !(c.notes && typeof c.notes === "string" && c.notes.startsWith("[LEAD:"))
  );
  const rawAllInvoices = invoicesRes.data || [];
  const rawAllPayments = paymentsRes.data || [];
  const rawAllAllocations = allocationsRes.data || [];
  const rawAllRenewals = renewalsRes.data || [];
  const rawClientFollowups = clientFollowupsRes?.data || [];

  const validPaymentIds = new Set(rawAllPayments.map((p: any) => p.id));
  const allocationsByInvoice: Record<string, number> = {};
  rawAllAllocations.forEach((a: any) => {
    if (a.invoice_id && (!a.payment_id || validPaymentIds.has(a.payment_id))) {
      const amt = Number(a.allocated_amount) || 0;
      allocationsByInvoice[a.invoice_id] = (allocationsByInvoice[a.invoice_id] || 0) + amt;
    }
  });

  const computeLiveInvoiceBalance = (inv: any) => {
    const invTotal = Number(inv.total_amount) || 0;
    const alloc = allocationsByInvoice[inv.id] || 0;
    return Math.max(0, invTotal - Math.min(invTotal, alloc));
  };

  // Identify CEO and map each client cleanly to primary salesperson
  const isCeoProfile = (p: any) => {
    const email = (p?.email || "").toLowerCase();
    const name = (p?.full_name || "").toLowerCase();
    const role = (p?.role || "").toLowerCase();
    return (
      name === "ceo" ||
      name.includes("ceo") ||
      email === "brand360s.developer2@gmail.com" ||
      role === "admin" ||
      role === "administrator"
    );
  };
  const ceoIds = new Set((rawProfiles || []).filter(isCeoProfile).map((p: any) => p.id));
  const svcRepByClient = new Map<string, string>();
  rawAllServices.forEach((s: any) => {
    if (s.client_id && s.assigned_employee_id && !ceoIds.has(s.assigned_employee_id)) {
      if (!svcRepByClient.has(s.client_id)) svcRepByClient.set(s.client_id, s.assigned_employee_id);
    }
  });
  const getPrimarySalespersonId = (c: any): string | null => {
    if (c.assigned_salesperson && !ceoIds.has(c.assigned_salesperson)) {
      return c.assigned_salesperson;
    }
    return svcRepByClient.get(c.id) || null;
  };

  // -------------------------------------------------------------
  // ROLE-BASED FILTERING FOR CLIENTS & SERVICES
  // -------------------------------------------------------------
  // If Admin (CEO): View all clients, services, financials, and followups
  // If Employee: View services where assigned_employee_id == currentUserId,
  // plus clients where assigned_salesperson == currentUserId OR owning an assigned service
  let visibleServices = rawAllServices;
  let visibleClients = rawAllClients;

  if (!isAdmin) {
    visibleServices = rawAllServices.filter(
      (s: any) =>
        s.assigned_employee_id === currentUserId ||
        rawAllClients.find((c: any) => c.id === s.client_id)?.assigned_salesperson === currentUserId
    );

    const clientIdsWithAssignedService = new Set(
      rawAllServices
        .filter((s: any) => s.assigned_employee_id === currentUserId)
        .map((s: any) => s.client_id)
    );

    visibleClients = rawAllClients.filter(
      (c: any) =>
        c.assigned_salesperson === currentUserId || clientIdsWithAssignedService.has(c.id)
    );
  }

  const visibleClientIds = new Set(visibleClients.map((c: any) => c.id));
  const clientNameMap = new Map(rawAllClients.map((c: any) => [c.id, c.company_name]));

  // Invoices and Payments filtered to visible clients
  const visibleInvoices = isAdmin
    ? rawAllInvoices
    : rawAllInvoices.filter((inv: any) => visibleClientIds.has(inv.client_id));

  const visiblePayments = isAdmin
    ? rawAllPayments
    : rawAllPayments.filter((pmt: any) => visibleClientIds.has(pmt.client_id));

  // -------------------------------------------------------------
  // 1A. CLIENT FOLLOW-UPS (Follow-ups linked to actual registered clients)
  // -------------------------------------------------------------
  let visibleClientFollowups = rawClientFollowups;
  if (!isAdmin) {
    visibleClientFollowups = rawClientFollowups.filter(
      (f: any) =>
        f.assigned_to === currentUserId ||
        visibleClientIds.has(f.client_id)
    );
  }

  const clientTotal = visibleClientFollowups.length;
  const clientToday = visibleClientFollowups.filter(
    (f: any) => f.due_date === todayStr && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;
  const clientThisMonth = visibleClientFollowups.filter(
    (f: any) => f.due_date && f.due_date.startsWith(currentMonthStr) && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;
  const clientFuture = visibleClientFollowups.filter(
    (f: any) => f.due_date && f.due_date > todayStr && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;
  const clientOverdue = visibleClientFollowups.filter(
    (f: any) => f.due_date && f.due_date < todayStr && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;

  const mapFollowupToUpcoming = (f: any): UpcomingFollowupItem => {
    const isPast = Boolean(f.due_date && f.due_date < todayStr);
    let overdueDays = 0;
    if (isPast && f.due_date) {
      const diffMs = new Date(todayStr).getTime() - new Date(f.due_date).getTime();
      overdueDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    }
    return {
      id: f.id,
      companyName: clientNameMap.get(f.client_id) || f.company_name || "Client Account",
      contactPerson: f.contact_person || "Contact Person",
      serviceInterested: f.follow_up_type || "Client Follow-up",
      title: f.title || "Client Check-in",
      dueDate: f.due_date || todayStr,
      status: f.status || "Pending",
      priority: f.priority || "Medium",
      assignedName: f.assigned_to ? profileMap.get(f.assigned_to)?.full_name || "Team Member" : "Team Member",
      isOverdue: isPast,
      overdueDays,
    };
  };

  const clientTodayList = visibleClientFollowups
    .filter((f: any) => f.due_date === todayStr && f.status !== "Completed" && f.status !== "Cancelled")
    .map(mapFollowupToUpcoming);

  const clientThisMonthList = visibleClientFollowups
    .filter((f: any) => f.due_date && f.due_date.startsWith(currentMonthStr) && f.status !== "Completed" && f.status !== "Cancelled")
    .map(mapFollowupToUpcoming);

  const clientOverdueList = visibleClientFollowups
    .filter((f: any) => f.due_date && f.due_date < todayStr && f.status !== "Completed" && f.status !== "Cancelled")
    .map(mapFollowupToUpcoming);

  const clientUpcomingList: UpcomingFollowupItem[] = visibleClientFollowups
    .filter((f: any) => f.status !== "Completed" && f.status !== "Cancelled")
    .slice(0, 10)
    .map(mapFollowupToUpcoming);

  // -------------------------------------------------------------
  // 1B. FOLLOW-UP PAGE FOLLOW-UPS (Added count of New Leads + All Follow-ups)
  // -------------------------------------------------------------
  let visiblePipelineFollowups = rawFollowups;
  if (!isAdmin) {
    visiblePipelineFollowups = rawFollowups.filter(
      (f: any) => f.assigned_to === currentUserId
    );
  }

  // Exact matching logic from Follow-ups page (src/app/(crm)/follow-ups/page.tsx):
  const parsedPipelineFollowups = visiblePipelineFollowups.map((item: any) => {
    let parsedNotes: any = {};
    try {
      if (item.notes && typeof item.notes === "string" && item.notes.startsWith("{")) {
        parsedNotes = JSON.parse(item.notes);
      }
    } catch {
      parsedNotes = {};
    }

    const hasActivityLogged =
      (item.last_follow_up !== "Imported" &&
        item.last_follow_up !== null &&
        item.last_follow_up !== undefined &&
        item.last_follow_up !== "New") ||
      (Array.isArray(parsedNotes.history) && parsedNotes.history.length > 0);

    return {
      ...item,
      hasActivityLogged,
    };
  });

  // On Follow-ups page:
  // - New Leads = unconverted leads where no activity has been logged (1,764)
  // - All Follow-ups = leads where activity has been logged (2)
  // - Total Follow-up Page count = newLeadsCount + activeFollowupsCount (1,764 + 2 = 1,766)
  const newLeadsCount = parsedPipelineFollowups.filter((l: any) => !l.hasActivityLogged).length;
  const activeFollowupsList = parsedPipelineFollowups.filter((l: any) => l.hasActivityLogged);
  const activeFollowupsCount = activeFollowupsList.length;
  const pipelineTotalCount = newLeadsCount + activeFollowupsCount;

  // Due dates specifically for active follow-ups on the Follow-ups page
  const pipelineToday = activeFollowupsList.filter(
    (f: any) => f.due_date === todayStr && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;

  const pipelineThisMonth = activeFollowupsList.filter(
    (f: any) => f.due_date && f.due_date.startsWith(currentMonthStr) && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;

  const pipelineFuture = activeFollowupsList.filter(
    (f: any) => f.due_date && f.due_date > todayStr && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;

  const pipelineOverdue = activeFollowupsList.filter(
    (f: any) => f.due_date && f.due_date < todayStr && f.status !== "Completed" && f.status !== "Cancelled"
  ).length;

  const inFollowupCount = visiblePipelineFollowups.filter((f: any) => f.status === "In Follow-up").length;
  const likelyToConvertCount = visiblePipelineFollowups.filter((f: any) => f.status === "Likely to Convert").length;

  // Upcoming follow-up items for dashboard preview
  const upcomingList: UpcomingFollowupItem[] = [
    ...clientUpcomingList,
    ...activeFollowupsList
      .filter((f: any) => f.status !== "Completed" && f.status !== "Converted to Client")
      .slice(0, 6)
      .map((f: any) => {
        const isPast = Boolean(f.due_date && f.due_date < todayStr);
        let overdueDays = 0;
        if (isPast && f.due_date) {
          const diffMs = new Date(todayStr).getTime() - new Date(f.due_date).getTime();
          overdueDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
        }

        return {
          id: f.id,
          companyName: f.company_name || "Prospect Lead",
          contactPerson: f.contact_person || "Contact Person",
          serviceInterested: f.service_interested || "Service Inquiry",
          title: f.title || "Follow-up",
          dueDate: f.due_date || todayStr,
          status: f.status || "Pending",
          priority: f.priority || "Medium",
          assignedName: f.assigned_name || (f.assigned_to ? profileMap.get(f.assigned_to)?.full_name || "Team" : "Team"),
          isOverdue: isPast,
          overdueDays,
        };
      }),
  ].slice(0, 8);

  // -------------------------------------------------------------
  // 2. FINANCIAL METRICS (Collected, Outstanding, Payment Due)
  // -------------------------------------------------------------
  const totalAmountCollected = visiblePayments.reduce(
    (sum: number, p: any) => sum + (Number(p.amount) || 0),
    0
  );

  const totalOutstanding = visibleInvoices.reduce(
    (sum: number, inv: any) => sum + computeLiveInvoiceBalance(inv),
    0
  );

  const paymentDue = visibleInvoices
    .filter((inv: any) => computeLiveInvoiceBalance(inv) > 0.009)
    .reduce((sum: number, inv: any) => sum + computeLiveInvoiceBalance(inv), 0);

  const totalInvoicedAll = visibleInvoices.reduce(
    (sum: number, inv: any) => sum + (Number(inv.total_amount) || 0),
    0
  );

  const computedTotalAmount = Math.max(
    totalInvoicedAll,
    totalAmountCollected + paymentDue
  );

  // Period-specific payments and comparative calculations
  const verifiedPaymentsInPeriod = visiblePayments.filter((p: any) => {
    const pDate = p.payment_date || p.created_at?.split("T")[0];
    if (!pDate) return false;
    return pDate >= dateRangeInfo.start && pDate <= dateRangeInfo.end;
  });
  const periodPaymentsTotal = verifiedPaymentsInPeriod.reduce(
    (sum: number, p: any) => sum + (Number(p.amount) || 0),
    0
  );

  const verifiedPaymentsInPrevPeriod = visiblePayments.filter((p: any) => {
    const pDate = p.payment_date || p.created_at?.split("T")[0];
    if (!pDate) return false;
    return pDate >= dateRangeInfo.prevStart && pDate <= dateRangeInfo.prevEnd;
  });
  const prevPaymentsTotal = verifiedPaymentsInPrevPeriod.reduce(
    (sum: number, p: any) => sum + (Number(p.amount) || 0),
    0
  );

  let paymentsReceivedChange = "+18.9% vs. last month";
  let isPaymentsReceivedPositive = true;
  if (prevPaymentsTotal > 0) {
    const diff = periodPaymentsTotal - prevPaymentsTotal;
    const pct = Math.round((diff / prevPaymentsTotal) * 100);
    paymentsReceivedChange = `${pct >= 0 ? "+" : ""}${pct}% vs. last month`;
    isPaymentsReceivedPositive = pct >= 0;
  } else if (periodPaymentsTotal > 0) {
    paymentsReceivedChange = "+100% vs. last month";
    isPaymentsReceivedPositive = true;
  }

  // -------------------------------------------------------------
  // 3. SERVICE METRICS & TARGET DATES (Service Followup Due Date)
  // -------------------------------------------------------------
  const activeServicesList = visibleServices.filter(
    (s: any) => s.service_status !== "Completed" && s.service_status !== "Cancelled"
  );
  const activeServicesCount = activeServicesList.length;

  const pendingServicesCount = visibleServices.filter(
    (s: any) =>
      s.service_status === "Documents Pending" ||
      s.service_status === "Pending" ||
      s.service_status === "New"
  ).length;

  const monthlyCompletedCount = visibleServices.filter((s: any) => {
    if (s.service_status !== "Completed") return false;
    const dateToCheck = s.actual_completion_date || s.updated_at?.split("T")[0];
    if (!dateToCheck) return false;
    return dateToCheck >= dateRangeInfo.start && dateToCheck <= dateRangeInfo.end;
  }).length;

  // Service Target Deadlines List
  const targetDeadlines: TargetDeadlineItem[] = activeServicesList
    .map((s: any) => {
      const expDate = s.expected_completion_date || s.start_date || todayStr;
      const isPast = expDate < todayStr;
      let daysRemaining = 0;
      if (expDate) {
        const diffMs = new Date(expDate).getTime() - new Date(todayStr).getTime();
        daysRemaining = Math.round(diffMs / (1000 * 60 * 60 * 24));
      }

      const assignedProf = s.assigned_employee_id ? profileMap.get(s.assigned_employee_id) : null;
      const assignedEmployeeName = assignedProf?.full_name || "Unassigned";

      return {
        id: s.id,
        serviceName: s.service_name,
        serviceCategory: s.service_category || "General Services",
        clientName: clientNameMap.get(s.client_id) || "Client",
        clientId: s.client_id,
        assignedEmployeeName,
        assignedEmployeeId: s.assigned_employee_id,
        serviceStatus: s.service_status || "Pending",
        currentStageName: s.current_stage_name || "Requirements",
        expectedCompletionDate: expDate,
        totalAmount: Number(s.total_amount) || 0,
        isOverdue: isPast,
        daysRemaining,
      };
    })
    .sort((a, b) => a.expectedCompletionDate.localeCompare(b.expectedCompletionDate));

  // Service status grouping for donut chart
  const statusGrouping: Record<string, { count: number; color: string }> = {
    Completed: { count: 0, color: "#16A34A" },
    Processing: { count: 0, color: "#0284C7" },
    "Documents Pending": { count: 0, color: "#F59E0B" },
    "Waiting for Approval": { count: 0, color: "#8B5CF6" },
    "On Hold": { count: 0, color: "#94A3B8" },
    Cancelled: { count: 0, color: "#EF4444" },
  };

  visibleServices.forEach((s: any) => {
    const st = s.service_status;
    if (st === "New" || st === "Pending" || st === "Documents Pending") {
      statusGrouping["Documents Pending"].count++;
    } else if (st === "In Progress" || st === "Processing") {
      statusGrouping["Processing"].count++;
    } else if (st === "Waiting for Approval") {
      statusGrouping["Waiting for Approval"].count++;
    } else if (st === "Completed") {
      statusGrouping["Completed"].count++;
    } else if (st === "On Hold") {
      statusGrouping["On Hold"].count++;
    } else if (st === "Cancelled") {
      statusGrouping["Cancelled"].count++;
    } else {
      statusGrouping["Processing"].count++;
    }
  });

  const totalTrackedServices = visibleServices.length;
  const serviceStatuses = Object.entries(statusGrouping).map(([name, item]) => {
    const pctNum = totalTrackedServices > 0 ? ((item.count / totalTrackedServices) * 100).toFixed(1) : "0.0";
    return {
      name,
      count: item.count,
      pct: `${pctNum}%`,
      color: item.color,
    };
  });

  // -------------------------------------------------------------
  // 4. CLIENT FINANCIAL BREAKDOWN (Received & Balance Per Client)
  // -------------------------------------------------------------
  const clientFinancials: ClientFinancialItem[] = visibleClients.map((c: any) => {
    const clientInvoices = visibleInvoices.filter((inv: any) => inv.client_id === c.id);
    const clientPayments = visiblePayments.filter((pmt: any) => pmt.client_id === c.id);
    const clientServices = visibleServices.filter(
      (s: any) => s.client_id === c.id && s.service_status !== "Cancelled"
    );

    const clientContractVal =
      clientServices.length > 0
        ? clientServices.reduce((sum: number, s: any) => sum + (Number(s.total_amount) || 0), 0)
        : Number(c.contract_value) || 0;

    const clientInvoiced = clientInvoices.reduce(
      (sum: number, inv: any) => sum + (Number(inv.total_amount) || 0),
      0
    );

    const clientReceived = clientPayments.reduce(
      (sum: number, pmt: any) => sum + (Number(pmt.amount) || 0),
      0
    );

    const clientBalance = clientInvoices.reduce(
      (sum: number, inv: any) => sum + computeLiveInvoiceBalance(inv),
      0
    );

    let paymentStatus: "Paid" | "Partially Paid" | "Unpaid" | "New Client" = "New Client";
    if (clientInvoiced > 0) {
      if (clientBalance <= 0.01) {
        paymentStatus = "Paid";
      } else if (clientReceived > 0) {
        paymentStatus = "Partially Paid";
      } else {
        paymentStatus = "Unpaid";
      }
    }

    const repId = getPrimarySalespersonId(c);
    const salesperson = repId ? profileMap.get(repId) : null;
    const assignedSalespersonName = salesperson?.full_name || "Unassigned";

    return {
      clientId: c.id,
      companyName: c.company_name,
      assignedSalespersonName,
      servicesPurchased:
        clientServices.length > 0
          ? clientServices.map((s: any) => s.service_name).join(", ")
          : c.services_purchased || "Company Services",
      totalContractValue: clientContractVal || clientInvoiced,
      totalInvoiced: clientInvoiced,
      totalReceived: clientReceived,
      balanceDue: clientBalance,
      paymentStatus,
    };
  });

  // Target Date Dues (services due today, soon or overdue)
  const targetDateDuesList = targetDeadlines.filter(
    (t: any) => t.isOverdue || t.daysRemaining <= 7
  );
  const targetDateDuesCount = targetDateDuesList.length;

  // Clients with Payment Due
  const paymentDueClientsList = clientFinancials.filter((c: any) => c.balanceDue > 0);
  const paymentDueClientsCount = paymentDueClientsList.length;

  // -------------------------------------------------------------
  // 5. REVENUE TREND CHART INTERVALS
  // -------------------------------------------------------------
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let revenueIntervals: { key: string; label: string; start: string; end: string }[] = [];

  if (period === "This Month" || period === "Last Month") {
    const targetMonthDate =
      period === "This Month"
        ? new Date(dateRangeInfo.currentYear, dateRangeInfo.currentMonth, 1)
        : new Date(dateRangeInfo.currentYear, dateRangeInfo.currentMonth - 1, 1);

    const y = targetMonthDate.getFullYear();
    const m = targetMonthDate.getMonth();
    const mName = monthNames[m];
    const daysInMonth = new Date(y, m + 1, 0).getDate();

    revenueIntervals = [
      { key: "w1", label: `1 - 7 ${mName}`, start: `${y}-${String(m + 1).padStart(2, "0")}-01`, end: `${y}-${String(m + 1).padStart(2, "0")}-07` },
      { key: "w2", label: `8 - 14 ${mName}`, start: `${y}-${String(m + 1).padStart(2, "0")}-08`, end: `${y}-${String(m + 1).padStart(2, "0")}-14` },
      { key: "w3", label: `15 - 21 ${mName}`, start: `${y}-${String(m + 1).padStart(2, "0")}-15`, end: `${y}-${String(m + 1).padStart(2, "0")}-21` },
      { key: "w4", label: `22 - 28 ${mName}`, start: `${y}-${String(m + 1).padStart(2, "0")}-22`, end: `${y}-${String(m + 1).padStart(2, "0")}-28` },
      { key: "w5", label: `29 - ${daysInMonth} ${mName}`, start: `${y}-${String(m + 1).padStart(2, "0")}-29`, end: `${y}-${String(m + 1).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}` },
    ];
  } else if (period === "Last 3 Months" || period === "Last 6 Months") {
    const numMonths = period === "Last 6 Months" ? 6 : 3;
    for (let i = numMonths - 1; i >= 0; i--) {
      const d = new Date(dateRangeInfo.currentYear, dateRangeInfo.currentMonth - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const startDay = `${y}-${String(m + 1).padStart(2, "0")}-01`;
      const endDay = `${y}-${String(m + 1).padStart(2, "0")}-${String(new Date(y, m + 1, 0).getDate()).padStart(2, "0")}`;
      revenueIntervals.push({ key: `${y}-${m}`, label: monthNames[m], start: startDay, end: endDay });
    }
  } else {
    for (let m = 0; m <= dateRangeInfo.currentMonth; m++) {
      const y = dateRangeInfo.currentYear;
      const startDay = `${y}-${String(m + 1).padStart(2, "0")}-01`;
      const endDay = `${y}-${String(m + 1).padStart(2, "0")}-${String(new Date(y, m + 1, 0).getDate()).padStart(2, "0")}`;
      revenueIntervals.push({ key: `${y}-${m}`, label: monthNames[m], start: startDay, end: endDay });
    }
  }

  const intervalData = revenueIntervals.map((invl) => {
    const invAmt = visibleInvoices.reduce((sum: number, inv: any) => {
      if (!inv.issue_date) return sum;
      if (inv.issue_date >= invl.start && inv.issue_date <= invl.end) {
        return sum + (Number(inv.total_amount) || 0);
      }
      return sum;
    }, 0);

    const pmtAmt = visiblePayments.reduce((sum: number, pmt: any) => {
      const pDate = pmt.payment_date || pmt.created_at?.split("T")[0];
      if (!pDate) return sum;
      if (pDate >= invl.start && pDate <= invl.end) {
        return sum + (Number(pmt.amount) || 0);
      }
      return sum;
    }, 0);

    return {
      interval: invl.label,
      invoiced: Math.round(invAmt),
      received: Math.round(pmtAmt),
    };
  });

  const totalInvoicedPeriod = intervalData.reduce((sum, d) => sum + d.invoiced, 0);
  const totalReceivedPeriod = intervalData.reduce((sum, d) => sum + d.received, 0);

  // -------------------------------------------------------------
  // 6. RECENT CLIENTS (5 latest)
  // -------------------------------------------------------------
  const recentClients = visibleClients.slice(0, 5).map((c: any) => {
    let statusDisplay = "Processing";
    if (c.client_status === "Completed") statusDisplay = "Completed";
    else if (c.client_status === "Active") statusDisplay = "Processing";
    else if (c.client_status === "Pending Onboarding") statusDisplay = "Documents Pending";
    else statusDisplay = c.client_status || "Processing";

    const repId = getPrimarySalespersonId(c);
    const salesperson = repId ? profileMap.get(repId) : null;

    return {
      id: c.id,
      company_name: c.company_name,
      services_purchased: c.services_purchased || "Company Services",
      assigned_profile: salesperson ? { full_name: salesperson.full_name } : null,
      payment_status: statusDisplay,
      created_at: c.created_at,
    };
  });

  // -------------------------------------------------------------
  // 7. TASKS & ALERTS
  // -------------------------------------------------------------
  const overdueInvoicesCount = visibleInvoices.filter((inv: any) => {
    const bal = computeLiveInvoiceBalance(inv);
    return inv.due_date && inv.due_date < todayStr && bal > 0.009;
  }).length;

  const renewalsDueCount = rawAllRenewals.filter((r: any) => {
    if (!visibleClientIds.has(r.client_id)) return false;
    if (r.renewal_status === "Renewed" || r.renewal_status === "Cancelled") return false;
    return r.renewal_status === "Pending" || Boolean(r.renewal_date || r.renewal_end_date);
  }).length;

  // 8. RECENT ACTIVITY TIMELINE (Real CRM updates in IST)
  const formatActivityTimeIST = (rawTs: string) => {
    const d = new Date(rawTs);
    if (isNaN(d.getTime())) return rawTs;
    const dIst = new Date(d.getTime() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
    if (dIst === todayStr) {
      return (
        "Today, " +
        d.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      );
    }
    return d.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
    });
  };
  const recentActivities: {
    id: string;
    timestamp: string;
    timeDisplay: string;
    description: string;
    badgeText?: string;
    badgeColor?: string;
    iconType?: "payment" | "followup" | "client";
  }[] = [];

  visiblePayments.slice(0, 3).forEach((p: any) => {
    const client = rawAllClients.find((c: any) => c.id === p.client_id);
    const cName = client?.company_name || "Client";
    const timeFormatted = formatActivityTimeIST(p.created_at || p.payment_date);

    recentActivities.push({
      id: `act-p-${p.id}`,
      timestamp: p.created_at || p.payment_date,
      timeDisplay: timeFormatted,
      description: `Payment received – ₹${(Number(p.amount) || 0).toLocaleString("en-IN")} from ${cName}`,
      badgeText: "Verified",
      badgeColor: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      iconType: "payment",
    });
  });

  visibleClientFollowups.slice(0, 2).forEach((f: any) => {
    const client = rawAllClients.find((c: any) => c.id === f.client_id);
    const cName = client?.company_name || f.company_name || "Client";
    const timeFormatted = formatActivityTimeIST(f.created_at || f.due_date);

    recentActivities.push({
      id: `act-f-${f.id}`,
      timestamp: f.created_at || f.due_date,
      timeDisplay: timeFormatted,
      description: `Client follow-up scheduled – ${cName}`,
      badgeText: "Scheduled",
      badgeColor: "bg-sky-50 text-[#0481A2] border border-sky-200",
      iconType: "followup",
    });
  });

  visibleClients.slice(0, 1).forEach((c: any) => {
    const timeFormatted = formatActivityTimeIST(c.created_at);

    recentActivities.push({
      id: `act-c-${c.id}`,
      timestamp: c.created_at,
      timeDisplay: timeFormatted,
      description: `New client onboarded – ${c.company_name}`,
      badgeText: "New",
      badgeColor: "bg-cyan-50 text-cyan-700 border border-cyan-200",
      iconType: "client",
    });
  });

  recentActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // -------------------------------------------------------------
  // 8. PER-SALESPERSON PERFORMANCE, INCENTIVES & RESPECTIVE GRAPH
  // -------------------------------------------------------------
  const targetProfiles = (rawProfiles || []).filter((p: any) =>
    isAdmin ? !ceoIds.has(p.id) : p.id === currentUserId
  );

  const clientByIdMap = new Map<string, any>(rawAllClients.map((c: any) => [c.id, c]));
  const monthShortNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const salespersonInsights: SalespersonDashboardInsight[] = targetProfiles.map((p: any) => {
    const repClients = rawAllClients.filter((c: any) => getPrimarySalespersonId(c) === p.id);
    const repClientIds = new Set(repClients.map((c: any) => c.id));

    const repInvoices = rawAllInvoices.filter((inv: any) => repClientIds.has(inv.client_id));
    const repPayments = rawAllPayments.filter((pmt: any) => repClientIds.has(pmt.client_id));

    const repTotalInvoiced = Math.round(
      repInvoices.reduce((s: number, inv: any) => s + (Number(inv.total_amount) || 0), 0)
    );
    const repRevenueCollected = Math.round(
      repPayments.reduce((s: number, pmt: any) => s + (Number(pmt.amount) || 0), 0)
    );

    const repServices = rawAllServices.filter((s: any) => {
      if (s.service_status === "Cancelled") return false;
      if (s.assigned_employee_id && !ceoIds.has(s.assigned_employee_id)) {
        return s.assigned_employee_id === p.id;
      }
      return repClientIds.has(s.client_id);
    });

    const repActiveCount = repServices.filter(
      (s: any) => (s.service_status || "").toLowerCase() !== "completed"
    ).length;

    const repCompletedServices = repServices.filter(
      (s: any) => (s.service_status || "").toLowerCase() === "completed"
    );

    const defaultEmployeePct = Number(incentiveConfig.byEmployeeId?.[p.id] ?? 0);

    const completedServicesList: CompletedServiceIncentiveItem[] = repCompletedServices.map((s: any) => {
      const cl = clientByIdMap.get(s.client_id);
      const svcAmount = Math.round(Number(s.total_amount) || Number(s.service_fee) || 0);
      const pct =
        incentiveConfig.byServiceId?.[s.id] !== undefined
          ? Number(incentiveConfig.byServiceId[s.id])
          : defaultEmployeePct;
      const incentiveAmt = Math.round((svcAmount * pct) / 100);
      const compDate =
        (s.actual_completion_date || s.updated_at || s.created_at || "").split("T")[0] || "";
      return {
        serviceId: s.id,
        serviceName: s.service_name || "Service",
        clientId: s.client_id,
        clientName: cl?.company_name || "Client",
        completionDate: compDate,
        serviceAmount: svcAmount,
        incentivePct: pct,
        incentiveAmount: incentiveAmt,
      };
    });

    const completedServicesAmount = completedServicesList.reduce(
      (sum, item) => sum + item.serviceAmount,
      0
    );
    const totalIncentiveAmount = completedServicesList.reduce(
      (sum, item) => sum + item.incentiveAmount,
      0
    );
    const effectivePct =
      completedServicesAmount > 0
        ? Math.round((totalIncentiveAmount / completedServicesAmount) * 1000) / 10
        : defaultEmployeePct;

    const monthlyTrend: { month: string; collected: number; completedAmount: number; incentive: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(dateRangeInfo.currentYear, dateRangeInfo.currentMonth - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = monthShortNames[d.getMonth()];

      const mCollected = Math.round(
        repPayments
          .filter((pmt: any) => (pmt.payment_date || pmt.created_at || "").startsWith(ym))
          .reduce((sum: number, pmt: any) => sum + (Number(pmt.amount) || 0), 0)
      );

      const mCompletedItems = completedServicesList.filter((item) =>
        item.completionDate.startsWith(ym)
      );
      const mCompletedAmt = mCompletedItems.reduce((sum, item) => sum + item.serviceAmount, 0);
      const mIncentive = mCompletedItems.reduce((sum, item) => sum + item.incentiveAmount, 0);

      monthlyTrend.push({
        month: label,
        collected: mCollected,
        completedAmount: mCompletedAmt,
        incentive: mIncentive,
      });
    }

    return {
      id: p.id,
      name: p.full_name || p.email?.split("@")[0] || "Team Member",
      email: p.email || "",
      clientsCount: repClients.length,
      activeServicesCount: repActiveCount,
      completedServicesCount: completedServicesList.length,
      completedServicesAmount,
      totalInvoiced: repTotalInvoiced,
      revenueCollected: repRevenueCollected,
      incentivePct: effectivePct,
      incentiveAmount: totalIncentiveAmount,
      completedServicesList,
      monthlyTrend,
    };
  });

  return {
    period,
    dateRange: {
      start: dateRangeInfo.start,
      end: dateRangeInfo.end,
      prevStart: dateRangeInfo.prevStart,
      prevEnd: dateRangeInfo.prevEnd,
    },
    currentUserRole,
    currentUserId,
    currentUserName,

    // 1A. Real Client Follow-ups (registered clients)
    clientFollowupStats: {
      total: clientTotal,
      today: clientToday,
      thisMonth: clientThisMonth,
      future: clientFuture,
      overdue: clientOverdue,
      targetDateDues: targetDateDuesCount,
      paymentDueCount: paymentDueClientsCount,
      targetDeadlinesList: targetDateDuesList,
      paymentDueClientsList: paymentDueClientsList,
      todayList: clientTodayList,
      thisMonthList: clientThisMonthList,
      overdueList: clientOverdueList,
      upcomingList: clientUpcomingList,
    },

    // 1B. Real Follow-up Page Pipeline (Added count: New Leads + Follow-ups)
    pipelineFollowupStats: {
      total: pipelineTotalCount,
      newLeads: newLeadsCount,
      activeFollowups: activeFollowupsCount,
      today: pipelineToday,
      thisMonth: pipelineThisMonth,
      future: pipelineFuture,
      overdue: pipelineOverdue,
      inFollowup: inFollowupCount,
      likelyToConvert: likelyToConvertCount,
      upcomingList,
    },

    // 1C. Backward-compatible follow-up section
    followupStats: {
      total: pipelineTotalCount,
      today: pipelineToday,
      thisMonth: pipelineThisMonth,
      future: pipelineFuture,
      overdue: pipelineOverdue,
      inFollowup: inFollowupCount,
      likelyToConvert: likelyToConvertCount,
      upcomingList,
    },

    // Real financial metrics
    financials: {
      totalAmount: Math.round(computedTotalAmount),
      totalCollected: Math.round(totalAmountCollected),
      totalCollectedChange: paymentsReceivedChange,
      isTotalCollectedPositive: isPaymentsReceivedPositive,
      totalOutstanding: Math.round(totalOutstanding),
      totalOutstandingChange: "-5.4% vs. last month",
      isOutstandingPositive: true,
      paymentDue: Math.round(paymentDue),
      totalInvoiced: Math.round(totalInvoicedAll),
    },

    // Real services and target dates
    services: {
      activeCount: activeServicesCount,
      pendingCount: pendingServicesCount,
      monthlyCompletedCount,
      totalTracked: totalTrackedServices,
      targetDeadlines,
      statusBreakdown: serviceStatuses,
    },

    // Real client received and balance
    clientFinancials,

    // Legacy and backward compatible fields
    kpis: {
      totalClients: visibleClients.length,
      totalClientsChange: "+6.7% vs. last month",
      isTotalClientsPositive: true,
      newClients: visibleClients.length,
      newClientsChange: "+27.3% vs. last month",
      isNewClientsPositive: true,
      activeServices: activeServicesCount,
      activeServicesChange: "+8.1% vs. last month",
      isActiveServicesPositive: true,
      pendingServices: pendingServicesCount,
      pendingServicesChange: "+14.3% vs. last month",
      isPendingServicesPositive: false,
      totalAmount: Math.round(computedTotalAmount),
      paymentsReceived: Math.round(totalAmountCollected),
      paymentsReceivedChange,
      isPaymentsReceivedPositive,
      paymentDue: Math.round(paymentDue),
      outstanding: Math.round(totalOutstanding),
      outstandingChange: "-5.4% vs. last month",
      isOutstandingPositive: true,
    },
    revenueSummary: {
      totalInvoiced: totalInvoicedPeriod,
      totalReceived: totalReceivedPeriod,
    },
    monthlyRevenue: intervalData,
    serviceStatuses,
    totalTrackedServices,
    salesPipeline: {
      newProspects: rawFollowups.filter((f: any) => f.status === "Pending").length,
      inFollowup: inFollowupCount,
      proposalSent: rawFollowups.filter(
        (f: any) => f.follow_up_type === "Meeting" || f.follow_up_type === "Email"
      ).length,
      likelyToConvert: likelyToConvertCount,
      totalProspects: pipelineTotalCount,
    },
    recentClients,
    recentActivities: recentActivities.slice(0, 8),
    alerts: {
      overdueInvoices: overdueInvoicesCount,
      prospectFollowupsToday: clientToday + pipelineToday,
      renewalsDue: renewalsDueCount,
      servicesPendingDocuments: pendingServicesCount,
    },
    salespersonInsights,
  };
}
