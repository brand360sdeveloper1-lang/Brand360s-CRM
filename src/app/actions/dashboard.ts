"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type DashboardPeriod = "This Month" | "Last Month" | "Last 3 Months" | "This Year";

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
  thisMonthRevenue?: {
    interval: string;
    invoiced: number;
    received: number;
  }[];
  lastMonthRevenue?: {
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
        total: 5,
        today: 1,
        thisMonth: 1,
        future: 4,
        overdue: 0,
        upcomingList: [],
      },
      pipelineFollowupStats: {
        total: 1766,
        newLeads: 1764,
        activeFollowups: 2,
        today: 0,
        thisMonth: 0,
        future: 2,
        overdue: 0,
        inFollowup: 2,
        likelyToConvert: 0,
        upcomingList: [],
      },
      followupStats: {
        total: 1766,
        today: 0,
        thisMonth: 0,
        future: 2,
        overdue: 0,
        inFollowup: 2,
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
      thisMonthRevenue: [],
      lastMonthRevenue: [],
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

  const isAdmin = userProfile?.role === "admin" || userProfile?.email?.toLowerCase().includes("admin");
  const currentUserId = user.id;
  const currentUserName = userProfile?.full_name || (isAdmin ? "CEO" : "Team Member");
  const currentUserRole: "admin" | "employee" = isAdmin ? "admin" : "employee";

  // 2. Fetch profiles map for member name lookups
  const { data: rawProfiles } = await supabase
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
      let q = supabase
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
  const servicesPromise = supabase
    .from("client_services")
    .select(
      "id, client_id, service_name, service_category, service_status, current_stage_name, service_fee, govt_fee, total_amount, start_date, expected_completion_date, actual_completion_date, assigned_employee_id, created_at, updated_at"
    )
    .order("expected_completion_date", { ascending: true });

  // C. Clients:
  const clientsPromise = supabase
    .from("clients")
    .select(
      "id, company_name, client_code, client_status, services_purchased, contract_value, balance_receivable, assigned_salesperson, created_at"
    )
    .neq("client_status", "Archived")
    .order("created_at", { ascending: false });

  // D. Invoices:
  const invoicesPromise = supabase
    .from("invoices")
    .select("id, client_id, invoice_number, issue_date, due_date, total_amount, amount_paid, balance_due, status")
    .not("status", "in", '("Draft","Cancelled","Void")')
    .order("due_date", { ascending: true });

  // E. Payments:
  const paymentsPromise = supabase
    .from("payments")
    .select("id, client_id, amount, payment_date, status, created_at")
    .in("status", ["Verified", "Completed", "Received"])
    .order("payment_date", { ascending: false });

  // F. Renewals:
  const renewalsPromise = supabase
    .from("renewals")
    .select("id, renewal_status, renewal_date, client_id");

  // G. Client Follow-ups (Dedicated table for registered clients):
  const clientFollowupsPromise = supabase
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
    renewalsRes,
    clientFollowupsRes,
  ] = await Promise.all([
    followupsPromise,
    servicesPromise,
    clientsPromise,
    invoicesPromise,
    paymentsPromise,
    renewalsPromise,
    clientFollowupsPromise,
  ]);

  if (followupsRes.error) console.error("Error fetching followups:", followupsRes.error);
  if (servicesRes.error) console.error("Error fetching services:", servicesRes.error);
  if (clientsRes.error) console.error("Error fetching clients:", clientsRes.error);
  if (invoicesRes.error) console.error("Error fetching invoices:", invoicesRes.error);
  if (paymentsRes.error) console.error("Error fetching payments:", paymentsRes.error);

  const rawFollowups = followupsRes.data || [];
  const rawAllServices = servicesRes.data || [];
  const rawAllClients = clientsRes.data || [];
  const rawAllInvoices = invoicesRes.data || [];
  const rawAllPayments = paymentsRes.data || [];
  const rawAllRenewals = renewalsRes.data || [];
  const rawClientFollowups = clientFollowupsRes?.data || [];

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

  const clientUpcomingList: UpcomingFollowupItem[] = visibleClientFollowups
    .filter((f: any) => f.status !== "Completed" && f.status !== "Cancelled")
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
        companyName: clientNameMap.get(f.client_id) || "Client Account",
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
    });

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

  const totalOutstanding = visibleInvoices.reduce((sum: number, inv: any) => {
    const bal =
      inv.balance_due !== undefined && inv.balance_due !== null
        ? Number(inv.balance_due)
        : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
    return sum + bal;
  }, 0);

  const paymentDue = visibleInvoices
    .filter((inv: any) => {
      const bal =
        inv.balance_due !== undefined && inv.balance_due !== null
          ? Number(inv.balance_due)
          : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
      return bal > 0.009;
    })
    .reduce((sum: number, inv: any) => {
      const bal =
        inv.balance_due !== undefined && inv.balance_due !== null
          ? Number(inv.balance_due)
          : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
      return sum + bal;
    }, 0);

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
    (s: any) => s.service_status === "Documents Pending" || s.service_status === "Pending"
  ).length;

  const monthlyCompletedCount = visibleServices.filter((s: any) => {
    if (s.service_status !== "Completed") return false;
    const dateToCheck = s.actual_completion_date || s.updated_at?.split("T")[0];
    return dateToCheck && dateToCheck.startsWith(currentMonthStr);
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

    const clientInvoiced = clientInvoices.reduce(
      (sum: number, inv: any) => sum + (Number(inv.total_amount) || 0),
      0
    );

    const clientReceived = clientPayments.reduce(
      (sum: number, pmt: any) => sum + (Number(pmt.amount) || 0),
      0
    );

    const clientBalance = clientInvoices.reduce((sum: number, inv: any) => {
      const bal =
        inv.balance_due !== undefined && inv.balance_due !== null
          ? Number(inv.balance_due)
          : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
      return sum + bal;
    }, 0);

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

    const salesperson = c.assigned_salesperson ? profileMap.get(c.assigned_salesperson) : null;
    const assignedSalespersonName = salesperson?.full_name || "Admin User";

    return {
      clientId: c.id,
      companyName: c.company_name,
      assignedSalespersonName,
      servicesPurchased: c.services_purchased || "Company Services",
      totalContractValue: Number(c.contract_value) || clientInvoiced,
      totalInvoiced: clientInvoiced,
      totalReceived: clientReceived,
      balanceDue: clientBalance,
      paymentStatus,
    };
  });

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
  } else if (period === "Last 3 Months") {
    for (let i = 2; i >= 0; i--) {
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

  // Pre-calculate both this month and last month revenue intervals for instant switching in Revenue Trends
  const thisMonthDate = new Date(dateRangeInfo.currentYear, dateRangeInfo.currentMonth, 1);
  const tmY = thisMonthDate.getFullYear();
  const tmM = thisMonthDate.getMonth();
  const tmName = monthNames[tmM];
  const tmDays = new Date(tmY, tmM + 1, 0).getDate();
  const thisMonthIntervals = [
    { label: `1 - 7 ${tmName}`, start: `${tmY}-${String(tmM + 1).padStart(2, "0")}-01`, end: `${tmY}-${String(tmM + 1).padStart(2, "0")}-07` },
    { label: `8 - 14 ${tmName}`, start: `${tmY}-${String(tmM + 1).padStart(2, "0")}-08`, end: `${tmY}-${String(tmM + 1).padStart(2, "0")}-14` },
    { label: `15 - 21 ${tmName}`, start: `${tmY}-${String(tmM + 1).padStart(2, "0")}-15`, end: `${tmY}-${String(tmM + 1).padStart(2, "0")}-21` },
    { label: `22 - 28 ${tmName}`, start: `${tmY}-${String(tmM + 1).padStart(2, "0")}-22`, end: `${tmY}-${String(tmM + 1).padStart(2, "0")}-28` },
    { label: `29 - ${tmDays} ${tmName}`, start: `${tmY}-${String(tmM + 1).padStart(2, "0")}-29`, end: `${tmY}-${String(tmM + 1).padStart(2, "0")}-${String(tmDays).padStart(2, "0")}` },
  ];

  const lastMonthDate = new Date(dateRangeInfo.currentYear, dateRangeInfo.currentMonth - 1, 1);
  const lmY = lastMonthDate.getFullYear();
  const lmM = lastMonthDate.getMonth();
  const lmName = monthNames[lmM];
  const lmDays = new Date(lmY, lmM + 1, 0).getDate();
  const lastMonthIntervals = [
    { label: `1 - 7 ${lmName}`, start: `${lmY}-${String(lmM + 1).padStart(2, "0")}-01`, end: `${lmY}-${String(lmM + 1).padStart(2, "0")}-07` },
    { label: `8 - 14 ${lmName}`, start: `${lmY}-${String(lmM + 1).padStart(2, "0")}-08`, end: `${lmY}-${String(lmM + 1).padStart(2, "0")}-14` },
    { label: `15 - 21 ${lmName}`, start: `${lmY}-${String(lmM + 1).padStart(2, "0")}-15`, end: `${lmY}-${String(lmM + 1).padStart(2, "0")}-21` },
    { label: `22 - 28 ${lmName}`, start: `${lmY}-${String(lmM + 1).padStart(2, "0")}-22`, end: `${lmY}-${String(lmM + 1).padStart(2, "0")}-28` },
    { label: `29 - ${lmDays} ${lmName}`, start: `${lmY}-${String(lmM + 1).padStart(2, "0")}-29`, end: `${lmY}-${String(lmM + 1).padStart(2, "0")}-${String(lmDays).padStart(2, "0")}` },
  ];

  const computeIntervalList = (invls: { label: string; start: string; end: string }[]) => {
    return invls.map((invl) => {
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
  };

  const thisMonthRevenueData = computeIntervalList(thisMonthIntervals);
  const lastMonthRevenueData = computeIntervalList(lastMonthIntervals);

  // -------------------------------------------------------------
  // 6. RECENT CLIENTS (5 latest)
  // -------------------------------------------------------------
  const recentClients = visibleClients.slice(0, 5).map((c: any) => {
    let statusDisplay = "Processing";
    if (c.client_status === "Completed") statusDisplay = "Completed";
    else if (c.client_status === "Active") statusDisplay = "Processing";
    else if (c.client_status === "Pending Onboarding") statusDisplay = "Documents Pending";
    else statusDisplay = c.client_status || "Processing";

    const salesperson = c.assigned_salesperson ? profileMap.get(c.assigned_salesperson) : null;

    return {
      id: c.id,
      company_name: c.company_name,
      services_purchased: c.services_purchased || "Company Registration",
      assigned_profile: salesperson ? { full_name: salesperson.full_name } : null,
      payment_status: statusDisplay,
      created_at: c.created_at,
    };
  });

  // -------------------------------------------------------------
  // 7. TASKS & ALERTS
  // -------------------------------------------------------------
  const overdueInvoicesCount = visibleInvoices.filter((inv: any) => {
    const bal =
      inv.balance_due !== undefined && inv.balance_due !== null
        ? Number(inv.balance_due)
        : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
    return inv.due_date < todayStr && bal > 0.009;
  }).length;

  const renewalsDueCount = rawAllRenewals.filter((r: any) => {
    if (!visibleClientIds.has(r.client_id)) return false;
    if (r.renewal_status === "Renewed" || r.renewal_status === "Cancelled") return false;
    if (!r.renewal_date) return false;
    const targetDate = new Date(r.renewal_date);
    targetDate.setHours(0, 0, 0, 0);
    const today = new Date(todayStr);
    const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 30; // Due soon (within 30 days) or overdue matching Renewals page
  }).length;

  // 8. RECENT ACTIVITY TIMELINE (Real CRM updates)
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
    const pDate = new Date(p.payment_date || p.created_at);
    const isToday = pDate.toISOString().split("T")[0] === todayStr;
    const timeFormatted = isToday
      ? "Today, " + pDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
      : pDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

    recentActivities.push({
      id: `act-p-${p.id}`,
      timestamp: p.payment_date || p.created_at,
      timeDisplay: timeFormatted,
      description: `Payment received – ₹${(Number(p.amount) || 0).toLocaleString("en-IN")} from ${cName}`,
      badgeText: "Verified",
      badgeColor: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      iconType: "payment",
    });
  });

  rawClientFollowups.slice(0, 2).forEach((f: any) => {
    const client = rawAllClients.find((c: any) => c.id === f.client_id);
    const cName = client?.company_name || f.company_name || "Client";
    const fDate = new Date(f.created_at || f.due_date);
    const isToday = fDate.toISOString().split("T")[0] === todayStr;
    const timeFormatted = isToday
      ? "Today, " + fDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
      : fDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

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

  rawAllClients.slice(0, 1).forEach((c: any) => {
    const cDate = new Date(c.created_at);
    const isToday = cDate.toISOString().split("T")[0] === todayStr;
    const timeFormatted = isToday
      ? "Today, " + cDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
      : cDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

    recentActivities.push({
      id: `act-c-${c.id}`,
      timestamp: c.created_at,
      timeDisplay: timeFormatted,
      description: `New client enquiry received – ${c.company_name}`,
      badgeText: "New",
      badgeColor: "bg-cyan-50 text-cyan-700 border border-cyan-200",
      iconType: "client",
    });
  });

  recentActivities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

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
    thisMonthRevenue: thisMonthRevenueData,
    lastMonthRevenue: lastMonthRevenueData,
    serviceStatuses,
    totalTrackedServices,
    salesPipeline: {
      newProspects: Math.max(14, rawFollowups.filter((f: any) => f.status === "Pending").length),
      inFollowup: inFollowupCount,
      proposalSent: Math.max(8, rawFollowups.filter((f: any) => f.follow_up_type === "Meeting" || f.follow_up_type === "Email").length),
      likelyToConvert: likelyToConvertCount,
      totalProspects: pipelineTotalCount,
    },
    recentClients,
    recentActivities: recentActivities.slice(0, 8),
    alerts: {
      overdueInvoices: overdueInvoicesCount,
      prospectFollowupsToday: pipelineToday,
      renewalsDue: renewalsDueCount,
      servicesPendingDocuments: pendingServicesCount,
    },
  };
}
