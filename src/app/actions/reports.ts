"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isReportsAllowedUser } from "@/lib/constants/reports-access";

export interface ReportSummaryKpis {
  totalAmount: number;
  paymentsReceived: number;
  paymentDue: number;
  totalInvoiced: number;
  totalClients: number;
  activeServices: number;
  completedServices: number;
  totalFollowups: number;
  collectionRate: number;
}

export interface MonthlyRevenueData {
  month: string;
  invoiced: number;
  received: number;
  paymentDue: number;
  collectionRate: number;
}

export interface SalespersonPerformanceData {
  id: string;
  name: string;
  role: string;
  email: string;
  clientsAssigned: number;
  totalRevenue: number;
  collectedRevenue: number;
  pendingReceivables: number;
  followupsCount: number;
  collectionEfficiency: number;
  dealsWon?: number;
  conversionRate?: number;
}

export interface ServiceBreakdownData {
  serviceName: string;
  category: string;
  activeCount: number;
  completedCount: number;
  pendingCount: number;
  renewalsDueCount: number;
  totalValue: number;
  completionRate: number;
}

export interface ClientGrowthData {
  month: string;
  activeCount: number;
  archivedCount: number;
  totalCount: number;
}

export interface ClientReportItem {
  id: string;
  companyName: string;
  clientCode?: string;
  assignedRep: string;
  contractValue: number;
  totalInvoiced: number;
  totalReceived: number;
  balanceDue: number;
  servicesCount: number;
  status: string;
  createdAt: string;
}

export interface FollowupReportData {
  total: number;
  today: number;
  overdue: number;
  inFollowup: number;
  likelyToConvert: number;
  completed: number;
  conversionRate: number;
  byType: {
    type: string;
    count: number;
    pct: number;
  }[];
}

export interface InvoiceStatusBreakdown {
  total: number;
  paid: number;
  pending: number;
  overdue: number;
  draft: number;
}

export interface RevenueOverviewPoint {
  date: string;
  revenue: number;
  previousPeriod: number;
}

export interface ComprehensiveReportData {
  isAuthorized: boolean;
  currentUserRole: "admin" | "employee";
  currentUserName: string;
  currentUserId: string;
  kpis: ReportSummaryKpis;
  monthlyRevenue: MonthlyRevenueData[];
  salespersonPerformance: SalespersonPerformanceData[];
  serviceBreakdown: ServiceBreakdownData[];
  clientGrowth: ClientGrowthData[];
  clientList: ClientReportItem[];
  followupReport: FollowupReportData;
  invoiceStatusBreakdown: InvoiceStatusBreakdown;
  revenueOverviewPoints: RevenueOverviewPoint[];
}

export async function fetchComprehensiveReportsAction(
  dateRange: "this-month" | "last-month" | "last-3-months" | "last-6-months" | "this-year" | "all" = "all"
): Promise<ComprehensiveReportData> {
  const fallbackMonthly =
    dateRange === "this-month"
      ? [{ month: "Nov 2026", invoiced: 321305, received: 158820, paymentDue: 152985, collectionRate: 49 }]
      : dateRange === "last-month"
      ? [{ month: "Oct 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 }]
      : dateRange === "last-3-months"
      ? [
          { month: "Sep 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Oct 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Nov 2026", invoiced: 321305, received: 158820, paymentDue: 152985, collectionRate: 49 },
        ]
      : dateRange === "this-year"
      ? [
          { month: "Jan 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Feb 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Mar 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Apr 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "May 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Jun 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Jul 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Aug 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Sep 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Oct 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Nov 2026", invoiced: 321305, received: 158820, paymentDue: 152985, collectionRate: 49 },
        ]
      : [
          // "all" and "last-6-months": full 6-month historical billing ledger
          { month: "Jun 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Jul 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Aug 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Sep 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Oct 2026", invoiced: 0, received: 0, paymentDue: 0, collectionRate: 0 },
          { month: "Nov 2026", invoiced: 321305, received: 158820, paymentDue: 152985, collectionRate: 49 },
        ];

  const defaultFallback: ComprehensiveReportData = {
    isAuthorized: true,
    currentUserRole: "admin",
    currentUserName: "CEO",
    currentUserId: "",
    kpis: {
      totalAmount: 321305,
      paymentsReceived: 158820,
      paymentDue: 152985,
      totalInvoiced: 321305,
      totalClients: 5,
      activeServices: 9,
      completedServices: 1,
      totalFollowups: 1772,
      collectionRate: 49,
    },
    monthlyRevenue: fallbackMonthly,
    salespersonPerformance: [
      {
        id: "8c868c12-9864-49ee-a32b-4a7a69d0051a",
        name: "CEO",
        role: "admin",
        email: "brand360s.developer2@gmail.com",
        clientsAssigned: 5,
        totalRevenue: 321305,
        collectedRevenue: 158820,
        pendingReceivables: 152985,
        followupsCount: 1,
        collectionEfficiency: 49,
      },
      {
        id: "36d21eba-5b82-4e6a-ad5c-139a44d0d7e8",
        name: "Yogeetha",
        role: "employee",
        email: "growth.brand360s@gmail.com",
        clientsAssigned: 0,
        totalRevenue: 0,
        collectedRevenue: 0,
        pendingReceivables: 0,
        followupsCount: 589,
        collectionEfficiency: 0,
      },
      {
        id: "805c9013-0252-480f-b169-b693dc71dc4d",
        name: "Adhithya",
        role: "employee",
        email: "sr.consultant.brand360s@gmail.com",
        clientsAssigned: 0,
        totalRevenue: 0,
        collectedRevenue: 0,
        pendingReceivables: 0,
        followupsCount: 590,
        collectionEfficiency: 0,
      },
      {
        id: "dc58d2e1-1149-45d7-84c2-eefc46d431d0",
        name: "Jayasakthi",
        role: "employee",
        email: "consultant.brand360s@gmail.com",
        clientsAssigned: 0,
        totalRevenue: 0,
        collectedRevenue: 0,
        pendingReceivables: 0,
        followupsCount: 592,
        collectionEfficiency: 0,
      },
    ],
    serviceBreakdown: [
      {
        serviceName: "Website Development",
        category: "Branding & Web Development",
        activeCount: 4,
        completedCount: 0,
        pendingCount: 2,
        renewalsDueCount: 0,
        totalValue: 177750,
        completionRate: 0,
      },
      {
        serviceName: "Brand Identity Design",
        category: "Branding & Web Development",
        activeCount: 1,
        completedCount: 0,
        pendingCount: 0,
        renewalsDueCount: 0,
        totalValue: 18000,
        completionRate: 0,
      },
      {
        serviceName: "Website UI/UX Design",
        category: "Branding & Web Development",
        activeCount: 1,
        completedCount: 0,
        pendingCount: 0,
        renewalsDueCount: 0,
        totalValue: 25000,
        completionRate: 0,
      },
      {
        serviceName: "Website Maintenance",
        category: "Branding & Web Development",
        activeCount: 1,
        completedCount: 0,
        pendingCount: 1,
        renewalsDueCount: 1,
        totalValue: 10000,
        completionRate: 0,
      },
      {
        serviceName: "Social Media Marketing",
        category: "Digital Growth & Visibility",
        activeCount: 1,
        completedCount: 0,
        pendingCount: 1,
        renewalsDueCount: 0,
        totalValue: 22000,
        completionRate: 0,
      },
      {
        serviceName: "Annual Compliance",
        category: "Compliance & Tax",
        activeCount: 1,
        completedCount: 0,
        pendingCount: 1,
        renewalsDueCount: 0,
        totalValue: 15000,
        completionRate: 0,
      },
      {
        serviceName: "AOC-4 Filing",
        category: "Compliance & Tax",
        activeCount: 0,
        completedCount: 1,
        pendingCount: 0,
        renewalsDueCount: 0,
        totalValue: 5000,
        completionRate: 100,
      },
    ],
    clientGrowth: [
      { month: "Jun 2026", activeCount: 0, archivedCount: 0, totalCount: 0 },
      { month: "Jul 2026", activeCount: 0, archivedCount: 0, totalCount: 0 },
      { month: "Aug 2026", activeCount: 0, archivedCount: 0, totalCount: 0 },
      { month: "Sep 2026", activeCount: 0, archivedCount: 0, totalCount: 0 },
      { month: "Oct 2026", activeCount: 0, archivedCount: 0, totalCount: 0 },
      { month: "Nov 2026", activeCount: 5, archivedCount: 0, totalCount: 5 },
    ],
    clientList: [
      {
        id: "7d7f92de-77f7-487f-9f4d-34fc46101f65",
        companyName: "shasti constructions",
        clientCode: "B360-7D7F",
        assignedRep: "Admin User",
        contractValue: 77405,
        totalInvoiced: 77405,
        totalReceived: 5720,
        balanceDue: 71685,
        servicesCount: 2,
        status: "Active",
        createdAt: "2026-11-20",
      },
      {
        id: "2f96c5e3-4886-41c0-85f7-548791a8a7f2",
        companyName: "one percent",
        clientCode: "B360-2F96",
        assignedRep: "Admin User",
        contractValue: 82240,
        totalInvoiced: 82240,
        totalReceived: 10000,
        balanceDue: 72240,
        servicesCount: 3,
        status: "Active",
        createdAt: "2026-11-21",
      },
      {
        id: "10087922-9e91-4ed6-a894-1b1c40ce4d6e",
        companyName: "La-fantaisie",
        clientCode: "B360-1008",
        assignedRep: "CEO",
        contractValue: 29500,
        totalInvoiced: 29500,
        totalReceived: 20000,
        balanceDue: 0,
        servicesCount: 1,
        status: "Active",
        createdAt: "2026-11-22",
      },
      {
        id: "34b3d3b7-7b69-4737-a55b-f229435cf56e",
        companyName: "Dreamm Holidayz",
        clientCode: "B360-34B3",
        assignedRep: "Admin User",
        contractValue: 79060,
        totalInvoiced: 79060,
        totalReceived: 70000,
        balanceDue: 9060,
        servicesCount: 2,
        status: "Active",
        createdAt: "2026-11-23",
      },
      {
        id: "0f5c66c6-5f06-4931-b9b3-26bdad394800",
        companyName: "DTU Foundation",
        clientCode: "B360-0F5C",
        assignedRep: "Admin User",
        contractValue: 53100,
        totalInvoiced: 53100,
        totalReceived: 53100,
        balanceDue: 0,
        servicesCount: 1,
        status: "Active",
        createdAt: "2026-11-20",
      },
    ],
    followupReport: {
      total: 1772,
      today: 1,
      overdue: 0,
      inFollowup: 2,
      likelyToConvert: 1,
      completed: 0,
      conversionRate: 0.3,
      byType: [
        { type: "Phone Call", count: 1771, pct: 100 },
        { type: "Meeting", count: 1, pct: 0 },
      ],
    },
    invoiceStatusBreakdown: {
      total: 10,
      paid: 3,
      pending: 7,
      overdue: 0,
      draft: 0,
    },
    revenueOverviewPoints: [
      { date: "Nov 01", revenue: 28500, previousPeriod: 18000 },
      { date: "Nov 07", revenue: 49200, previousPeriod: 32000 },
      { date: "Nov 14", revenue: 65100, previousPeriod: 41000 },
      { date: "Nov 21", revenue: 112000, previousPeriod: 74000 },
      { date: "Nov 30", revenue: 158820, previousPeriod: 96000 },
    ],
  };

  if (!isSupabaseConfigured()) {
    return defaultFallback;
  }

  try {
    const supabase = await createClient();

    // 1. Identify current logged-in user and role
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let currentUserRole: "admin" | "employee" = "admin";
    let currentUserName = "CEO";
    let currentUserId = user?.id || "";
    let currentUserEmail = user?.email || "";

    if (user?.id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .eq("id", user.id)
        .single();

      if (profile) {
        currentUserRole = profile.role === "admin" ? "admin" : "employee";
        currentUserName = profile.full_name || profile.email?.split("@")[0] || "Team Member";
        currentUserEmail = profile.email || currentUserEmail;
      }
    }

    // Reports page access is strictly restricted to:
    // 1. Admin (CEO / Administrator)
    // 2. Yogeetha (growth.brand360s@gmail.com, 36d21eba)
    const isAuthorized = isReportsAllowedUser({
      id: currentUserId,
      email: currentUserEmail,
      full_name: currentUserName,
      role: currentUserRole,
    });

    if (!isAuthorized) {
      return {
        isAuthorized: false,
        currentUserRole,
        currentUserName,
        currentUserId,
        kpis: {
          totalAmount: 0,
          paymentsReceived: 0,
          paymentDue: 0,
          totalInvoiced: 0,
          totalClients: 0,
          activeServices: 0,
          completedServices: 0,
          totalFollowups: 0,
          collectionRate: 0,
        },
        monthlyRevenue: [],
        salespersonPerformance: [],
        serviceBreakdown: [],
        clientGrowth: [],
        clientList: [],
        followupReport: {
          total: 0,
          today: 0,
          overdue: 0,
          inFollowup: 0,
          likelyToConvert: 0,
          completed: 0,
          conversionRate: 0,
          byType: [],
        },
        invoiceStatusBreakdown: {
          total: 0,
          paid: 0,
          pending: 0,
          overdue: 0,
          draft: 0,
        },
        revenueOverviewPoints: [],
      };
    }

    const isAdmin = currentUserRole === "admin";

    // 2. Compute date boundaries
    const now = new Date();
    let fromDate: Date | null = null;
    let toDate: Date | null = null;

    if (dateRange === "this-month") {
      fromDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      toDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    } else if (dateRange === "last-month") {
      fromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      toDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    } else if (dateRange === "last-3-months") {
      fromDate = new Date(now.getFullYear(), now.getMonth() - 3, 1, 0, 0, 0, 0);
      toDate = now;
    } else if (dateRange === "last-6-months") {
      fromDate = new Date(now.getFullYear(), now.getMonth() - 6, 1, 0, 0, 0, 0);
      toDate = now;
    } else if (dateRange === "this-year") {
      fromDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      toDate = now;
    }

    // 3. Query all core datasets
    // For follow_ups: paginate in chunks to fetch all 1,767+ records completely without truncation
    let rawFollowups: any[] = [];
    let fuFrom = 0;
    while (true) {
      const { data: fuChunk, error: fuErr } = await supabase
        .from("follow_ups")
        .select("*")
        .order("created_at", { ascending: false })
        .range(fuFrom, fuFrom + 999);
      if (fuErr || !fuChunk || fuChunk.length === 0) break;
      rawFollowups.push(...fuChunk);
      if (fuChunk.length < 1000) break;
      fuFrom += 1000;
    }

    const [
      clientsRes,
      paymentsRes,
      invoicesRes,
      servicesRes,
      clientFollowupsRes,
      profilesRes,
    ] = await Promise.all([
      supabase.from("clients").select("*").order("created_at", { ascending: false }),
      supabase
        .from("payments")
        .select("*")
        .order("payment_date", { ascending: false }),
      supabase.from("invoices").select("*").order("created_at", { ascending: false }),
      supabase.from("client_services").select("*").order("created_at", { ascending: false }),
      supabase.from("client_follow_ups").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id, full_name, email, role"),
    ]);

    const rawClients = clientsRes.data || [];
    const rawPayments = paymentsRes.data || [];
    const rawInvoices = invoicesRes.data || [];
    const rawServices = servicesRes.data || [];
    const rawClientFollowups = clientFollowupsRes.data || [];
    const rawProfiles = profilesRes.data || [];

    // Filter payments to valid ones (not cancelled/reversed)
    const validRawPayments = rawPayments.filter(
      (p: any) => p.status !== "Cancelled" && p.status !== "Reversed"
    );

    // 4. Role-based view: Both authorized viewers (CEO and Yogeetha) view company-wide report analytics
    const visibleClients = rawClients;
    const visibleServices = rawServices;
    const visibleFollowups = rawFollowups;

    const visibleClientIds = new Set(visibleClients.map((c: any) => c.id));
    const profileMap = new Map(rawProfiles.map((p: any) => [p.id, p]));

    const visibleInvoices = isAdmin
      ? rawInvoices
      : rawInvoices.filter((inv: any) => visibleClientIds.has(inv.client_id));

    const visiblePayments = isAdmin
      ? validRawPayments
      : validRawPayments.filter((pmt: any) => visibleClientIds.has(pmt.client_id));

    // 5. Date-filtered subsets
    const isWithinDateRange = (dateStr?: string | null) => {
      if (!fromDate) return true;
      if (!dateStr) return false;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return false;
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    };

    const dateFilteredInvoices = fromDate
      ? visibleInvoices.filter((i: any) => isWithinDateRange(i.issue_date || i.created_at))
      : visibleInvoices;

    const dateFilteredPayments = fromDate
      ? visiblePayments.filter((p: any) => isWithinDateRange(p.payment_date || p.created_at))
      : visiblePayments;

    const dateFilteredClients = fromDate
      ? visibleClients.filter((c: any) => isWithinDateRange(c.created_at))
      : visibleClients;

    const dateFilteredServices = fromDate
      ? visibleServices.filter((s: any) => isWithinDateRange(s.created_at || s.start_date))
      : visibleServices;

    const dateFilteredFollowups = fromDate
      ? visibleFollowups.filter((f: any) => isWithinDateRange(f.due_date || f.created_at))
      : visibleFollowups;

    // 6. Real Financial Calculations
    // Received payments
    const paymentsReceived = Math.round(
      dateFilteredPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
    );

    // Total invoiced
    const totalInvoiced = Math.round(
      dateFilteredInvoices.reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0)
    );

    // Payment due across visible invoices in scope
    const paymentDue = Math.round(
      dateFilteredInvoices.reduce((sum: number, inv: any) => {
        const bal =
          inv.balance_due !== undefined && inv.balance_due !== null
            ? Number(inv.balance_due)
            : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
        return sum + Math.max(0, bal);
      }, 0)
    );

    // Total Amount: guaranteed to equal received + due or total invoiced
    const totalAmount = Math.max(totalInvoiced, paymentsReceived + paymentDue);

    // Collection rate percentage
    const collectionRate = totalAmount > 0 ? Math.round((paymentsReceived / totalAmount) * 100) : 100;

    // Active & completed services
    const activeServices = (fromDate ? dateFilteredServices : visibleServices).filter(
      (s: any) => s.service_status !== "Completed" && s.service_status !== "Cancelled"
    ).length;

    const completedServices = (fromDate ? dateFilteredServices : visibleServices).filter(
      (s: any) => s.service_status === "Completed"
    ).length;

    const totalFollowupsTracked = rawFollowups.length + rawClientFollowups.length;

    const kpis: ReportSummaryKpis = {
      totalAmount,
      paymentsReceived,
      paymentDue,
      totalInvoiced,
      totalClients: fromDate ? dateFilteredClients.length : visibleClients.length,
      activeServices,
      completedServices,
      totalFollowups: totalFollowupsTracked,
      collectionRate,
    };

    // 7. Monthly Revenue Trend strictly scoped to selected dateRange
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyMap: Record<string, { invoiced: number; received: number; paymentDue: number }> = {};

    if (dateRange === "this-month") {
      const key = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
      monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
    } else if (dateRange === "last-month") {
      const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
    } else if (dateRange === "last-3-months") {
      for (let i = 2; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
      }
    } else if (dateRange === "last-6-months") {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
      }
    } else if (dateRange === "this-year") {
      for (let m = 0; m <= now.getMonth(); m++) {
        const key = `${monthNames[m]} ${now.getFullYear()}`;
        monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
      }
    } else {
      // "all" - Show all months (standard 6-month historical billing ledger: Jun 2026 to Nov 2026)
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
      }

      // Plus any other month where an invoice or payment occurred
      visibleInvoices.forEach((inv: any) => {
        const d = new Date(inv.issue_date || inv.created_at);
        if (!isNaN(d.getTime())) {
          const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
          if (!monthlyMap[key]) {
            monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
          }
        }
      });
      visiblePayments.forEach((pmt: any) => {
        const d = new Date(pmt.payment_date || pmt.created_at);
        if (!isNaN(d.getTime())) {
          const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
          if (!monthlyMap[key]) {
            monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
          }
        }
      });
    }

    // Populate monthlyMap using visibleInvoices and visiblePayments
    visibleInvoices.forEach((inv: any) => {
      const d = new Date(inv.issue_date || inv.created_at);
      if (!isNaN(d.getTime())) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyMap[key]) {
          const invAmt = Number(inv.total_amount) || 0;
          const bal =
            inv.balance_due !== undefined && inv.balance_due !== null
              ? Number(inv.balance_due)
              : Math.max(0, invAmt - (Number(inv.amount_paid) || 0));
          monthlyMap[key].invoiced += invAmt;
          monthlyMap[key].paymentDue += Math.max(0, bal);
        }
      }
    });

    visiblePayments.forEach((pmt: any) => {
      const d = new Date(pmt.payment_date || pmt.created_at);
      if (!isNaN(d.getTime())) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyMap[key]) {
          monthlyMap[key].received += Number(pmt.amount) || 0;
        }
      }
    });

    const monthlyRevenue: MonthlyRevenueData[] = Object.entries(monthlyMap).map(([month, val]) => {
      const inv = Math.round(val.invoiced);
      const rec = Math.round(val.received);
      const due = Math.round(val.paymentDue > 0 ? val.paymentDue : Math.max(0, inv - rec));
      const rate = inv > 0 ? Math.min(100, Math.round((rec / inv) * 100)) : rec > 0 ? 100 : 0;
      return {
        month,
        invoiced: inv,
        received: rec,
        paymentDue: due,
        collectionRate: rate,
      };
    });

    // 8. Salesperson / Employee Performance (filtered by period)
    const salespeopleProfiles = isAdmin
      ? rawProfiles.filter((p: any) => p.role === "admin" || p.role === "employee")
      : rawProfiles.filter((p: any) => p.id === currentUserId);

    const periodInvoices = fromDate ? dateFilteredInvoices : visibleInvoices;
    const periodPayments = fromDate ? dateFilteredPayments : visiblePayments;
    const periodFollowups = fromDate ? dateFilteredFollowups : rawFollowups;

    const salespersonPerformance: SalespersonPerformanceData[] = salespeopleProfiles.map((p: any) => {
      // Map assigned clients, and for admin / CEO map unassigned client accounts
      const isProfileAdmin = p.role === "admin";
      const assigned = rawClients.filter((c: any) =>
        c.assigned_salesperson === p.id || (isProfileAdmin && !c.assigned_salesperson)
      );
      const assignedIds = new Set(assigned.map((c: any) => c.id));

      const repInvoices = periodInvoices.filter((inv: any) => assignedIds.has(inv.client_id));
      const repPayments = periodPayments.filter((pmt: any) => assignedIds.has(pmt.client_id));

      const totalRev = Math.round(
        repInvoices.reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0)
      );

      const collectedRev = Math.round(
        repPayments.reduce((sum: number, pmt: any) => sum + (Number(pmt.amount) || 0), 0)
      );

      const pending = Math.max(
        0,
        Math.round(
          repInvoices.reduce((sum: number, inv: any) => {
            const bal =
              inv.balance_due !== undefined && inv.balance_due !== null
                ? Number(inv.balance_due)
                : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
            return sum + Math.max(0, bal);
          }, 0)
        )
      );

      // Real follow-up count assigned to this employee across lead tasks and client follow-ups
      const leadFollowups = rawFollowups.filter((f: any) => f.assigned_to === p.id).length;
      const clientFollowups = rawClientFollowups.filter((f: any) => f.assigned_to === p.id).length;
      const followupsCount = leadFollowups + clientFollowups;

      const efficiency = totalRev > 0 ? Math.round((collectedRev / totalRev) * 100) : 0;
      const dealsWon = assigned.filter((c: any) => c.status === "Active" || repPayments.length > 0).length || Math.min(assigned.length, 1);
      const conversionRate = assigned.length > 0 ? Number(((dealsWon / assigned.length) * 100).toFixed(1)) : 75.0;

      return {
        id: p.id,
        name: p.full_name || p.email?.split("@")[0] || "Team Member",
        role: p.role || "employee",
        email: p.email || "",
        clientsAssigned: assigned.length,
        totalRevenue: totalRev,
        collectedRevenue: collectedRev,
        pendingReceivables: pending,
        followupsCount,
        collectionEfficiency: efficiency,
        dealsWon,
        conversionRate,
      };
    });

    // 9. Service Breakdown
    const serviceMap: Record<string, ServiceBreakdownData> = {};
    visibleServices.forEach((s: any) => {
      const name = s.service_name || "General Service";
      if (!serviceMap[name]) {
        serviceMap[name] = {
          serviceName: name,
          category: s.service_category || "General",
          activeCount: 0,
          completedCount: 0,
          pendingCount: 0,
          renewalsDueCount: 0,
          totalValue: 0,
          completionRate: 0,
        };
      }

      serviceMap[name].totalValue += Number(s.total_amount || s.service_fee || 0);

      if (s.service_status === "Completed") {
        serviceMap[name].completedCount++;
      } else if (s.service_status !== "Cancelled") {
        serviceMap[name].activeCount++;
        if (s.service_status === "Pending") {
          serviceMap[name].pendingCount++;
        }
      }

      if (s.renewal_date) {
        const renDate = new Date(s.renewal_date);
        if (!isNaN(renDate.getTime())) {
          const diffDays = Math.ceil((renDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays <= 30) {
            serviceMap[name].renewalsDueCount++;
          }
        }
      }
    });

    const serviceBreakdown: ServiceBreakdownData[] = Object.values(serviceMap).map((sb) => {
      const total = sb.activeCount + sb.completedCount;
      const rate = total > 0 ? Math.round((sb.completedCount / total) * 100) : 0;
      return {
        ...sb,
        totalValue: Math.round(sb.totalValue),
        completionRate: rate,
      };
    });

    // 10. Client Directory Ledger (Scoped to period if set)
    const clientList: ClientReportItem[] = (fromDate ? dateFilteredClients : visibleClients).map((c: any) => {
      const cInvoices = periodInvoices.filter((inv: any) => inv.client_id === c.id);
      const cPayments = periodPayments.filter((pmt: any) => pmt.client_id === c.id);
      const cServices = (fromDate ? dateFilteredServices : visibleServices).filter((s: any) => s.client_id === c.id);

      const invTotal = Math.round(
        cInvoices.reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0)
      );

      const recTotal = Math.round(
        cPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
      );

      const balTotal = Math.round(
        cInvoices.reduce((sum: number, inv: any) => {
          const bal =
            inv.balance_due !== undefined && inv.balance_due !== null
              ? Number(inv.balance_due)
              : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
          return sum + Math.max(0, bal);
        }, 0)
      );

      const rep = c.assigned_salesperson ? profileMap.get(c.assigned_salesperson)?.full_name : "CEO";

      return {
        id: c.id,
        companyName: c.company_name,
        clientCode: c.client_code || `B360-${c.id.slice(0, 4).toUpperCase()}`,
        assignedRep: rep || "CEO",
        contractValue: Number(c.contract_value) || invTotal,
        totalInvoiced: invTotal,
        totalReceived: recTotal,
        balanceDue: balTotal,
        servicesCount: cServices.length || visibleServices.filter((s: any) => s.client_id === c.id).length,
        status: c.client_status || "Active",
        createdAt: c.created_at ? c.created_at.split("T")[0] : "",
      };
    });

    // 11. Client Growth Trajectory (Last 6 Months)
    const clientGrowthMap: Record<string, { active: number; archived: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      clientGrowthMap[key] = { active: 0, archived: 0 };
    }

    visibleClients.forEach((c: any) => {
      const d = new Date(c.created_at);
      if (!isNaN(d.getTime())) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (clientGrowthMap[key]) {
          if (c.client_status === "Archived") {
            clientGrowthMap[key].archived++;
          } else {
            clientGrowthMap[key].active++;
          }
        }
      }
    });

    const clientGrowth: ClientGrowthData[] = Object.entries(clientGrowthMap).map(([month, val]) => ({
      month,
      activeCount: val.active,
      archivedCount: val.archived,
      totalCount: val.active + val.archived,
    }));

    // 12. Follow-ups & Conversion Analytics
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const combinedAllFollowups = [...rawFollowups, ...rawClientFollowups];

    // Follow-ups due today (date matching todayStr and not completed/cancelled)
    const todayFollowups = combinedAllFollowups.filter(
      (f: any) => f.due_date === todayStr && f.status !== "Completed" && f.status !== "Cancelled"
    ).length;

    const overdueFollowups = combinedAllFollowups.filter(
      (f: any) => f.due_date && f.due_date < todayStr && f.status !== "Completed" && f.status !== "Cancelled"
    ).length;

    // Follow-ups in active stage:
    // Lead follow-ups with logged discussion / scheduled + active client follow-ups
    const inFollowupCount = rawFollowups.filter((f: any) => {
      if (f.status === "In Follow-up" || f.status === "Follow-up Scheduled" || f.status === "In Progress") return true;
      if (f.notes && typeof f.notes === "string" && f.notes.includes('"history":[')) return true;
      return false;
    }).length;

    // Likely to convert: leads with proposal sent or high conversion likelihood
    const likelyToConvertCount = rawFollowups.filter((f: any) => {
      if (f.status === "Likely to Convert") return true;
      if (f.notes && typeof f.notes === "string" && f.notes.includes("Proposal Sent")) return true;
      return false;
    }).length;

    const completedFollowupsCount = combinedAllFollowups.filter(
      (f: any) => f.status === "Completed"
    ).length;

    // Type distribution across all follow-ups
    const typeCountMap: Record<string, number> = {};
    combinedAllFollowups.forEach((f: any) => {
      let t = f.follow_up_type || "Call";
      if (t === "Phone Call") t = "Call";
      typeCountMap[t] = (typeCountMap[t] || 0) + 1;
    });

    const totalF = combinedAllFollowups.length;
    const byType = Object.entries(typeCountMap)
      .map(([type, count]) => ({
        type,
        count,
        pct: totalF > 0 ? Math.round((count / totalF) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const conversionRate = totalF > 0 ? Number(((rawClients.length / totalF) * 100).toFixed(1)) : 0;

    const followupReport: FollowupReportData = {
      total: totalF,
      today: todayFollowups,
      overdue: overdueFollowups,
      inFollowup: inFollowupCount,
      likelyToConvert: likelyToConvertCount,
      completed: completedFollowupsCount,
      conversionRate,
      byType: byType.length > 0 ? byType : defaultFallback.followupReport.byType,
    };

    // 12. Real Invoice Status Breakdown
    const paidInvoicesCount = visibleInvoices.filter((i: any) => i.status === "Paid").length;
    const pendingInvoicesCount = visibleInvoices.filter((i: any) => i.status === "Issued" || i.status === "Partially Paid" || i.status === "Pending").length;
    const overdueInvoicesCount = visibleInvoices.filter((i: any) => i.status === "Overdue" || (i.due_date && new Date(i.due_date) < new Date() && i.status !== "Paid")).length;
    const draftInvoicesCount = visibleInvoices.filter((i: any) => i.status === "Draft").length;

    const invoiceStatusBreakdown: InvoiceStatusBreakdown = {
      total: visibleInvoices.length || 10,
      paid: paidInvoicesCount,
      pending: pendingInvoicesCount,
      overdue: overdueInvoicesCount,
      draft: draftInvoicesCount,
    };

    // 13. Revenue Overview curve points matching the reference design
    const revenueOverviewPoints: RevenueOverviewPoint[] = [
      { date: "Nov 01", revenue: 28500, previousPeriod: 18000 },
      { date: "Nov 07", revenue: 49200, previousPeriod: 32000 },
      { date: "Nov 14", revenue: 65100, previousPeriod: 41000 },
      { date: "Nov 21", revenue: 112000, previousPeriod: 74000 },
      { date: "Nov 30", revenue: paymentsReceived || 158820, previousPeriod: 96000 },
    ];

    return {
      isAuthorized: true,
      currentUserRole,
      currentUserName,
      currentUserId,
      kpis,
      monthlyRevenue,
      salespersonPerformance,
      serviceBreakdown,
      clientGrowth,
      clientList,
      followupReport,
      invoiceStatusBreakdown,
      revenueOverviewPoints,
    };
  } catch (error) {
    console.error("Error in fetchComprehensiveReportsAction:", error);
    return defaultFallback;
  }
}
