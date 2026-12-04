"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isReportsAllowedUser } from "@/lib/constants/reports-access";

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

export interface OverviewKpis {
  totalInvoiced: number;
  totalInvoicedChange: string;
  totalInvoicedIsPositive: boolean | null;
  revenueCollected: number;
  revenueCollectedChange: string;
  revenueCollectedIsPositive: boolean | null;
  outstandingDues: number;
  outstandingDuesChange: string;
  outstandingDuesIsPositive: boolean | null;
  overdueAmount: number;
  overdueAmountChange: string;
  overdueAmountIsPositive: boolean | null;
  collectionRate: number;
  collectionRateChange: string;
  collectionRateIsPositive: boolean | null;
  newClients: number;
  newClientsChange: string;
  newClientsIsPositive: boolean | null;
  activeServices: number;
  activeServicesChange: string;
  activeServicesIsPositive: boolean | null;
  renewalsDue: number;
  renewalsDueChange: string;
  renewalsDueIsPositive: boolean | null;
  pendingRenewalsCount: number;
  partiallyPaidReceived: number;
  invoicesPaid: number;
  followupsCompleted: number;
}

export interface RevenueOverviewPoint {
  label: string;
  revenue: number;
  prevRevenue: number;
}

export interface InvoiceStatusBreakdown {
  total: number;
  paid: number;
  partiallyPaid: number;
  pending: number;
  overdue: number;
  draft: number;
  collectionRate: number;
}

export interface ConversionFunnelData {
  newProspects: number;
  contacted: number;
  interested: number;
  converted: number;
  contactedOfProspectsPct: number;
  interestedOfContactedPct: number;
  convertedOfInterestedPct: number;
  interestedOfProspectsPct: number;
  convertedOfContactedPct: number;
  overallConversionPct: number;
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
  prospectsHandled: number;
  followupsCount: number;
  convertedClients: number;
  clientsAssigned: number;
  totalRevenue: number;
  collectedRevenue: number;
  pendingReceivables: number;
  conversionRate: number;
  collectionEfficiency: number;
  invoicesCount: number;
  paidInvoicesCount: number;
  overdueInvoicesCount: number;
  servicesAssigned: number;
  activeServicesCount: number;
  completedServicesCount: number;
  delayedServicesCount: number;
  servicesAmount: number;
  redFlagsCount: number;
  redFlagText: string;
  pendingFollowupsCount: number;
  clientFollowupsTotal: number;
  clientFollowupsCompleted: number;
  leadFollowupsTotal: number;
  leadFollowupsCompleted: number;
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
  cumulativeCount?: number;
}

export interface ClientReportItem {
  id: string;
  companyName: string;
  clientCode?: string;
  companyType?: string;
  assignedRep: string;
  contactPerson?: string;
  designation?: string;
  email?: string;
  phone?: string;
  alternatePhone?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  panNumber?: string;
  onboardingDate?: string;
  serviceNames?: string[];
  contractValue: number;
  totalInvoiced: number;
  totalReceived: number;
  balanceDue: number;
  servicesCount: number;
  status: string;
  paymentStatus?: string;
  createdAt: string;
}

export interface PaymentReportItem {
  id: string;
  clientId: string;
  companyName: string;
  clientCode: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionRef: string;
  allocatedInvoices?: string;
  recordedBy?: string;
  verifiedBy?: string;
  notes?: string;
  status: string;
}

export interface LeadFollowupReportItem {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  cityState: string;
  serviceInterested: string;
  title: string;
  followUpType: string;
  priority: string;
  dueDate: string;
  lastFollowUp: string;
  assignedTo: string;
  status: string;
  notes: string;
  createdAt: string;
}

export interface RenewalReportItem {
  id: string;
  clientId: string;
  companyName: string;
  clientCode: string;
  serviceName: string;
  serviceCategory: string;
  renewalDate: string;
  renewalAmount: number;
  status: string;
  renewalStatus: string;
  paymentStatus: string;
  salesperson: string;
  createdAt: string;
}

export interface ClientFollowupReportItem {
  id: string;
  companyName: string;
  contactPerson: string;
  assignedTo: string;
  title: string;
  followUpType: string;
  dueDate: string;
  status: string;
  notes?: string;
  createdAt: string;
}

export interface FollowupActivityItem {
  id: string;
  source: "Client" | "Lead";
  companyName: string;
  contactPerson: string;
  assignedTo: string;
  purpose: string;
  notes: string;
  nextAction: string;
  followUpType: string;
  dueDate: string;
  status: "Completed" | "Upcoming" | "Due Today" | "Overdue";
  createdAt: string;
}

export interface FollowupTrendPoint {
  month: string;
  completed: number;
  planned: number;
  total: number;
}

export interface FollowupStatusSummary {
  total: number;
  completed: number;
  upcoming: number;
  dueToday: number;
  overdue: number;
}

export interface FollowupConversionSummary {
  totalFollowups: number;
  qualifiedLeads: number;
  convertedClients: number;
  qualifiedOfTotalPct: number;
  convertedOfQualifiedPct: number;
}

export interface FollowupReportData {
  total: number;
  newLeads: number;
  activeFollowups: number;
  clientFollowupsTotal: number;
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
  activityTrend?: FollowupTrendPoint[];
  statusSummary?: FollowupStatusSummary;
  conversionSummary?: FollowupConversionSummary;
  activeActivities?: FollowupActivityItem[];
}

export interface InvoiceReportItem {
  id: string;
  invoiceNumber: string;
  companyName: string;
  clientCode: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  status: string;
  isOverdue: boolean;
}

export interface SalespersonOption {
  id: string;
  name: string;
}

export interface ServiceProfitabilityItem {
  id: string;
  clientId: string;
  clientName: string;
  serviceName: string;
  invoicedAmount: number;
  gstAmount: number;
  taxAmount: number;
  vendorPayment: number;
  companyProfit: number;
  paidTillNow: number;
  profitMargin: number;
}

export interface MonthlyBenefitPoint {
  month: string;
  sales: number;
  benefit: number;
}

export interface TopServiceDemandItem {
  serviceName: string;
  clientsCount: number;
  revenue: number;
  profit: number;
  pctOfSales: number;
  pctOfProfit: number;
}

export interface ReportInsightsSummary {
  problemAreas: {
    overdueInvoicesCount: number;
    overdueInvoicesAmount: number;
    overdueRenewalsCount: number;
    delayedServicesCount: number;
    unresolvedFollowupsCount: number;
  };
  monthlyBenefitTrend: MonthlyBenefitPoint[];
  topServicesByDemand: TopServiceDemandItem[];
  topServicesByProfit: TopServiceDemandItem[];
}

export interface ProspectStatusBreakdown {
  total: number;
  converted: number;
  interested: number;
  contacted: number;
  notResponded: number;
  lost: number;
}

export interface ServiceRecordItem {
  id: string;
  clientId: string;
  companyName: string;
  serviceName: string;
  category: string;
  assignedRep?: string;
  startDate: string;
  dueDate: string;
  status: "Active" | "Completed" | "Delayed";
  totalAmount: number;
}

export interface ServiceStatusTrendPoint {
  month: string;
  active: number;
  completed: number;
  delayed: number;
  total: number;
}

export interface ServiceStatusSummary {
  total: number;
  active: number;
  completed: number;
  delayed: number;
  renewalsDue30Days: number;
  renewalsCompleted: number;
  overdueRenewals: number;
  renewalCompletionRate: number;
}

export interface ComprehensiveReportData {
  isAuthorized: boolean;
  currentUserRole: "admin" | "employee";
  currentUserName: string;
  currentUserId: string;
  kpis: ReportSummaryKpis;
  overviewKpis: OverviewKpis;
  revenueOverviewPoints: RevenueOverviewPoint[];
  sixMonthTrend: MonthlyRevenueData[];
  invoiceStatus: InvoiceStatusBreakdown;
  conversionFunnel: ConversionFunnelData;
  prospectStatusBreakdown: ProspectStatusBreakdown;
  serviceList: ServiceRecordItem[];
  serviceStatusTrend: ServiceStatusTrendPoint[];
  serviceStatusSummary: ServiceStatusSummary;
  salespeopleList: SalespersonOption[];
  monthlyRevenue: MonthlyRevenueData[];
  salespersonPerformance: SalespersonPerformanceData[];
  serviceBreakdown: ServiceBreakdownData[];
  clientGrowth: ClientGrowthData[];
  clientList: ClientReportItem[];
  paymentList: PaymentReportItem[];
  invoiceList: InvoiceReportItem[];
  renewalList: RenewalReportItem[];
  clientFollowupsList: ClientFollowupReportItem[];
  leadFollowupsList: LeadFollowupReportItem[];
  serviceProfitability: ServiceProfitabilityItem[];
  insightsSummary: ReportInsightsSummary;
  followupReport: FollowupReportData;
}

function formatPeriodChange(current: number, previous: number, invertPositive = false): {
  label: string;
  isPositive: boolean | null;
} {
  if (current === previous) {
    return { label: "No change vs previous period", isPositive: null };
  }
  if (previous === 0) {
    const pos = invertPositive ? false : true;
    return { label: "+100% vs previous period", isPositive: pos };
  }
  const pct = Math.round(((current - previous) / previous) * 1000) / 10;
  const sign = pct > 0 ? "+" : "-";
  const absPct = Math.abs(pct).toFixed(1).replace(/\.0$/, "");
  const isUp = pct > 0;
  const isPositive = invertPositive ? !isUp : isUp;
  return {
    label: `${sign}${absPct}% vs previous period`,
    isPositive,
  };
}

function getEmptyReportData(
  isAuthorized: boolean,
  currentUserRole: "admin" | "employee",
  currentUserName: string,
  currentUserId: string
): ComprehensiveReportData {
  return {
    isAuthorized,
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
    overviewKpis: {
      totalInvoiced: 0,
      totalInvoicedChange: "No change vs previous period",
      totalInvoicedIsPositive: null,
      revenueCollected: 0,
      revenueCollectedChange: "No change vs previous period",
      revenueCollectedIsPositive: null,
      outstandingDues: 0,
      outstandingDuesChange: "No change vs previous period",
      outstandingDuesIsPositive: null,
      overdueAmount: 0,
      overdueAmountChange: "No change vs previous period",
      overdueAmountIsPositive: null,
      collectionRate: 0,
      collectionRateChange: "No change vs previous period",
      collectionRateIsPositive: null,
      newClients: 0,
      newClientsChange: "No change vs previous period",
      newClientsIsPositive: null,
      activeServices: 0,
      activeServicesChange: "No change vs previous period",
      activeServicesIsPositive: null,
      renewalsDue: 0,
      renewalsDueChange: "No change vs previous period",
      renewalsDueIsPositive: null,
      pendingRenewalsCount: 0,
      partiallyPaidReceived: 0,
      invoicesPaid: 0,
      followupsCompleted: 0,
    },
    revenueOverviewPoints: [],
    sixMonthTrend: [],
    invoiceStatus: {
      total: 0,
      paid: 0,
      partiallyPaid: 0,
      pending: 0,
      overdue: 0,
      draft: 0,
      collectionRate: 0,
    },
    conversionFunnel: {
      newProspects: 0,
      contacted: 0,
      interested: 0,
      converted: 0,
      contactedOfProspectsPct: 0,
      interestedOfContactedPct: 0,
      convertedOfInterestedPct: 0,
      interestedOfProspectsPct: 0,
      convertedOfContactedPct: 0,
      overallConversionPct: 0,
    },
    prospectStatusBreakdown: {
      total: 0,
      converted: 0,
      interested: 0,
      contacted: 0,
      notResponded: 0,
      lost: 0,
    },
    serviceList: [],
    serviceStatusTrend: [],
    serviceStatusSummary: {
      total: 0,
      active: 0,
      completed: 0,
      delayed: 0,
      renewalsDue30Days: 0,
      renewalsCompleted: 0,
      overdueRenewals: 0,
      renewalCompletionRate: 0,
    },
    salespeopleList: [{ id: "all", name: "All salespeople" }],
    monthlyRevenue: [],
    salespersonPerformance: [],
    serviceBreakdown: [],
    clientGrowth: [],
    clientList: [],
    paymentList: [],
    invoiceList: [],
    renewalList: [],
    clientFollowupsList: [],
    leadFollowupsList: [],
    serviceProfitability: [],
    insightsSummary: {
      problemAreas: {
        overdueInvoicesCount: 0,
        overdueInvoicesAmount: 0,
        overdueRenewalsCount: 0,
        delayedServicesCount: 0,
        unresolvedFollowupsCount: 0,
      },
      monthlyBenefitTrend: [],
      topServicesByDemand: [],
      topServicesByProfit: [],
    },
    followupReport: {
      total: 0,
      newLeads: 0,
      activeFollowups: 0,
      clientFollowupsTotal: 0,
      today: 0,
      overdue: 0,
      inFollowup: 0,
      likelyToConvert: 0,
      completed: 0,
      conversionRate: 0,
      byType: [],
      activityTrend: [],
      statusSummary: { total: 0, completed: 0, upcoming: 0, dueToday: 0, overdue: 0 },
      conversionSummary: {
        totalFollowups: 0,
        qualifiedLeads: 0,
        convertedClients: 0,
        qualifiedOfTotalPct: 0,
        convertedOfQualifiedPct: 0,
      },
      activeActivities: [],
    },
  };
}

export async function fetchComprehensiveReportsAction(
  dateRange:
    | "last-30-days"
    | "this-month"
    | "last-month"
    | "last-3-months"
    | "last-6-months"
    | "this-year"
    | "all" = "last-30-days",
  salespersonId: string = "all"
): Promise<ComprehensiveReportData> {
  if (!isSupabaseConfigured()) {
    return getEmptyReportData(true, "admin", "CEO", "");
  }

  try {
    const supabase = await createClient();

    // 1. Identify current logged-in user and role
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let currentUserRole: "admin" | "employee" = "employee";
    let currentUserName = "";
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

    // Reports page access is strictly restricted to CEO only
    const isAuthorized =
      Boolean(user?.id) &&
      isReportsAllowedUser({
        id: currentUserId,
        email: currentUserEmail,
        full_name: currentUserName,
        role: currentUserRole,
      });

    if (!isAuthorized) {
      return getEmptyReportData(false, currentUserRole, currentUserName, currentUserId);
    }

    // CEO sees the complete website report across all records
    const dataClient = getServiceRoleClient() || supabase;

    // 2. Compute current and previous period date boundaries (IST / local)
    const now = new Date();
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    let fromDate: Date | null = null;
    let toDate: Date | null = null;
    let prevFromDate: Date | null = null;
    let prevToDate: Date | null = null;

    if (dateRange === "last-30-days") {
      fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
      toDate = todayEnd;
      prevFromDate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() - 30, 0, 0, 0, 0);
      prevToDate = new Date(fromDate.getTime() - 1);
    } else if (dateRange === "this-month") {
      fromDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      toDate = todayEnd;
      prevFromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      prevToDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    } else if (dateRange === "last-month") {
      fromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      toDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      prevFromDate = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
      prevToDate = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999);
    } else if (dateRange === "last-3-months") {
      fromDate = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
      toDate = todayEnd;
      prevFromDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
      prevToDate = new Date(now.getFullYear(), now.getMonth() - 2, 0, 23, 59, 59, 999);
    } else if (dateRange === "last-6-months") {
      fromDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
      toDate = todayEnd;
      prevFromDate = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0, 0);
      prevToDate = new Date(now.getFullYear(), now.getMonth() - 5, 0, 23, 59, 59, 999);
    } else if (dateRange === "this-year") {
      fromDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      toDate = todayEnd;
      prevFromDate = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
      prevToDate = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
    }

    // 3. Query all core datasets across the entire website (with paginated follow_ups so >1000 rows are included)
    const fetchAllFollowups = async () => {
      const rows: any[] = [];
      let from = 0;
      const chunkSize = 1000;
      while (true) {
        const { data, error } = await dataClient
          .from("follow_ups")
          .select("*")
          .order("created_at", { ascending: false })
          .range(from, from + chunkSize - 1);
        if (error) {
          console.error("Error fetching follow_ups chunk in reports:", error);
          break;
        }
        if (!data || data.length === 0) break;
        rows.push(...data);
        if (data.length < chunkSize) break;
        from += chunkSize;
      }
      return rows;
    };

    const [
      clientsRes,
      paymentsRes,
      invoicesRes,
      allocationsRes,
      servicesRes,
      renewalsRes,
      clientFollowupsRes,
      profilesRes,
      invoiceItemsRes,
      serviceVendorsRes,
      vendorPaymentsRes,
      rawFollowups,
    ] = await Promise.all([
      dataClient.from("clients").select("*").order("created_at", { ascending: false }),
      dataClient.from("payments").select("*").order("payment_date", { ascending: false }),
      dataClient.from("invoices").select("*").order("created_at", { ascending: false }),
      dataClient.from("invoice_payment_allocations").select("*"),
      dataClient.from("client_services").select("*").order("created_at", { ascending: false }),
      dataClient.from("renewals").select("*").order("renewal_date", { ascending: true }),
      dataClient.from("client_follow_ups").select("*").order("created_at", { ascending: false }),
      dataClient.from("profiles").select("id, full_name, email, role, is_active"),
      dataClient.from("invoice_items").select("id, invoice_id, client_service_id, total"),
      dataClient.from("service_vendors").select("id, client_service_id, agreed_cost, payment_status"),
      dataClient.from("vendor_payments").select("service_vendor_id, amount"),
      fetchAllFollowups(),
    ]);

    const rawAllClients = clientsRes.data || [];
    const rawClients = rawAllClients.filter(
      (c: any) =>
        c.client_status !== "Archived" &&
        !c.is_lead &&
        c.client_status !== "Lead" &&
        !(c.notes && typeof c.notes === "string" && c.notes.startsWith("[LEAD:"))
    );
    const archivedClients = rawAllClients.filter((c: any) => c.client_status === "Archived");
    const rawPayments = paymentsRes.data || [];
    const rawInvoicesAll = invoicesRes.data || [];
    const rawAllocations = allocationsRes.data || [];
    const rawServices = servicesRes.data || [];
    const rawRenewals = renewalsRes.data || [];
    const rawClientFollowups = clientFollowupsRes.data || [];
    const rawProfiles = profilesRes.data || [];
    const rawInvoiceItems = invoiceItemsRes.data || [];
    const rawServiceVendors = serviceVendorsRes.data || [];
    const rawVendorPayments = vendorPaymentsRes.data || [];

    // Helper to identify CEO (CEO does not handle clients)
    const isCeo = (p: any) => {
      const email = (p.email || "").toLowerCase();
      const name = (p.full_name || "").toLowerCase();
      const role = (p.role || "").toLowerCase();
      return (
        name === "ceo" ||
        name.includes("ceo") ||
        email === "brand360s.developer2@gmail.com" ||
        email.includes("developer2") ||
        role === "admin" ||
        role === "administrator"
      );
    };

    const profileMap = new Map(rawProfiles.map((p: any) => [p.id, p]));
    const ceoIds = new Set(rawProfiles.filter(isCeo).map((p: any) => p.id));

    // Verified payments matching Payments & Clients pages
    const validRawPayments = rawPayments.filter((p: any) =>
      ["Verified", "Completed", "Received", "Approved"].includes(p.status)
    );
    const validPaymentIds = new Set(validRawPayments.map((p: any) => p.id));

    // Allocation totals per invoice (single source of truth matching overall-financials & clients)
    const allocationsByInvoice: Record<string, number> = {};
    rawAllocations.forEach((a: any) => {
      if (a.invoice_id && (!a.payment_id || validPaymentIds.has(a.payment_id))) {
        const amt = Number(a.allocated_amount ?? a.amount) || 0;
        allocationsByInvoice[a.invoice_id] = (allocationsByInvoice[a.invoice_id] || 0) + amt;
      }
    });

    // Map each client cleanly to a single primary salesperson (excluding CEO)
    const convertedByClientId = new Map<string, string>();
    rawFollowups.forEach((f: any) => {
      if (f.converted_client_id && f.assigned_to && !ceoIds.has(f.assigned_to)) {
        convertedByClientId.set(f.converted_client_id, f.assigned_to);
      }
    });

    const servicePrimaryRepByClient = new Map<string, string>();
    rawServices.forEach((s: any) => {
      if (s.client_id && s.assigned_employee_id && !ceoIds.has(s.assigned_employee_id)) {
        if (!servicePrimaryRepByClient.has(s.client_id)) {
          servicePrimaryRepByClient.set(s.client_id, s.assigned_employee_id);
        }
      }
    });

    const getClientPrimaryRepId = (c: any): string | null => {
      if (c.assigned_salesperson && !ceoIds.has(c.assigned_salesperson)) {
        return c.assigned_salesperson;
      }
      if (convertedByClientId.has(c.id)) {
        return convertedByClientId.get(c.id) || null;
      }
      if (servicePrimaryRepByClient.has(c.id)) {
        return servicePrimaryRepByClient.get(c.id) || null;
      }
      return null;
    };

    const clientPrimaryRepMap = new Map<string, string | null>();
    rawClients.forEach((c: any) => {
      clientPrimaryRepMap.set(c.id, getClientPrimaryRepId(c));
    });

    // Resolve client follow-up owner: prefer non-CEO assigned_to, else fall back to client's primary salesperson
    const getClientFollowupRepId = (cf: any): string | null => {
      if (cf.assigned_to && !ceoIds.has(cf.assigned_to)) {
        return cf.assigned_to;
      }
      if (cf.client_id && clientPrimaryRepMap.has(cf.client_id)) {
        return clientPrimaryRepMap.get(cf.client_id) || null;
      }
      return null;
    };

    // Helper: check if client belongs to salespersonId (strict 1-to-1 primary owner so All === sum of reps)
    const clientMatchesSalesperson = (c: any, repId: string) => {
      const primaryRep = clientPrimaryRepMap.get(c.id);
      if (primaryRep) return primaryRep === repId;
      return c.assigned_salesperson === repId;
    };

    // Salespeople list for dropdown (strictly exclude CEO)
    const salespeopleProfiles = rawProfiles.filter(
      (p: any) => !isCeo(p) && (p.role === "employee" || p.full_name)
    );
    const salespeopleList: SalespersonOption[] = [
      { id: "all", name: "All salespeople" },
      ...salespeopleProfiles.map((p: any) => ({
        id: p.id,
        name: p.full_name || p.email?.split("@")[0] || "Team Member",
      })),
    ];

    // 4. Filter datasets by selected salesperson
    let visibleClients = rawClients;
    let visibleArchivedClients = archivedClients;
    let visibleServices = rawServices;
    let visibleFollowups = rawFollowups;
    let visibleClientFollowups = rawClientFollowups;
    let visibleRenewals = rawRenewals;

    if (salespersonId && salespersonId !== "all") {
      visibleClients = rawClients.filter((c: any) => clientMatchesSalesperson(c, salespersonId));
      visibleArchivedClients = archivedClients.filter((c: any) =>
        clientMatchesSalesperson(c, salespersonId)
      );
      const filteredClientIds = new Set(visibleClients.map((c: any) => c.id));
      visibleServices = rawServices.filter((s: any) => filteredClientIds.has(s.client_id));
      visibleFollowups = rawFollowups.filter((f: any) => f.assigned_to === salespersonId);
      visibleClientFollowups = rawClientFollowups.filter(
        (cf: any) => getClientFollowupRepId(cf) === salespersonId
      );
      visibleRenewals = rawRenewals.filter(
        (r: any) => r.salesperson_id === salespersonId || filteredClientIds.has(r.client_id)
      );
    }

    const visibleClientIds = new Set(visibleClients.map((c: any) => c.id));
    const clientMap = new Map(rawAllClients.map((c: any) => [c.id, c]));
    const serviceMapById = new Map(rawServices.map((s: any) => [s.id, s]));

    // Exclude archived clients from renewals
    visibleRenewals = visibleRenewals.filter((r: any) => {
      const cl = clientMap.get(r.client_id);
      return !cl || cl.client_status !== "Archived";
    });

    const visibleInvoicesAll =
      salespersonId === "all"
        ? rawInvoicesAll
        : rawInvoicesAll.filter((inv: any) => visibleClientIds.has(inv.client_id));

    const visibleIssuedInvoices = visibleInvoicesAll.filter(
      (i: any) => !["Draft", "Void", "Cancelled"].includes(i.status)
    );

    const visiblePayments =
      salespersonId === "all"
        ? validRawPayments
        : validRawPayments.filter((pmt: any) => visibleClientIds.has(pmt.client_id));

    // 5. Date-range helpers
    const parseDateSafe = (dateStr?: string | null): Date | null => {
      if (!dateStr) return null;
      // Treat YYYY-MM-DD as local midnight to avoid UTC off-by-one shifts
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [y, m, d] = dateStr.split("-").map(Number);
        return new Date(y, m - 1, d, 12, 0, 0, 0);
      }
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? null : d;
    };

    const isInRange = (dateStr: string | null | undefined, start: Date | null, end: Date | null) => {
      if (!start) return true;
      const d = parseDateSafe(dateStr);
      if (!d) return false;
      if (d < start) return false;
      if (end && d > end) return false;
      return true;
    };

    const dateFilteredPayments = fromDate
      ? visiblePayments.filter((p: any) => isInRange(p.payment_date || p.created_at, fromDate, toDate))
      : visiblePayments;

    const prevPeriodPayments = prevFromDate
      ? visiblePayments.filter((p: any) => isInRange(p.payment_date || p.created_at, prevFromDate, prevToDate))
      : [];

    const dateFilteredInvoices = fromDate
      ? visibleIssuedInvoices.filter((i: any) => isInRange(i.issue_date || i.created_at, fromDate, toDate))
      : visibleIssuedInvoices;

    const prevPeriodInvoices = prevFromDate
      ? visibleIssuedInvoices.filter((i: any) => isInRange(i.issue_date || i.created_at, prevFromDate, prevToDate))
      : [];

    const dateFilteredInvoicesAll = fromDate
      ? visibleInvoicesAll.filter((i: any) => isInRange(i.issue_date || i.created_at, fromDate, toDate))
      : visibleInvoicesAll;

    const dateFilteredClients = fromDate
      ? visibleClients.filter((c: any) => isInRange(c.created_at, fromDate, toDate))
      : visibleClients;

    const prevPeriodClients = prevFromDate
      ? visibleClients.filter((c: any) => isInRange(c.created_at, prevFromDate, prevToDate))
      : [];

    const dateFilteredServices = fromDate
      ? visibleServices.filter((s: any) => isInRange(s.created_at || s.start_date, fromDate, toDate))
      : visibleServices;

    const prevPeriodServices = prevFromDate
      ? visibleServices.filter((s: any) => isInRange(s.created_at || s.start_date, prevFromDate, prevToDate))
      : [];

    const dateFilteredFollowups = fromDate
      ? visibleFollowups.filter((f: any) => isInRange(f.created_at || f.due_date, fromDate, toDate))
      : visibleFollowups;

    const dateFilteredClientFollowups = fromDate
      ? visibleClientFollowups.filter((cf: any) => isInRange(cf.created_at || cf.due_date, fromDate, toDate))
      : visibleClientFollowups;

    // 6. Real Financial & Operational KPIs (Aligned with Clients, Payments & Renewals pages)
    const revenueCollected = Math.round(
      dateFilteredPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
    );
    const prevRevenueCollected = Math.round(
      prevPeriodPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
    );

    const totalInvoiced = Math.round(
      dateFilteredInvoices.reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0)
    );
    const prevTotalInvoiced = Math.round(
      prevPeriodInvoices.reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0)
    );

    // Outstanding Dues across active invoices (using allocations single-source-of-truth matching overall-financials & clients)
    const computeInvoiceBalance = (inv: any) => {
      const invTotal = Number(inv.total_amount) || 0;
      const alloc = allocationsByInvoice[inv.id];
      if (typeof alloc === "number") {
        return Math.max(0, invTotal - Math.min(invTotal, alloc));
      }
      if (inv.balance_due !== undefined && inv.balance_due !== null) {
        return Math.max(0, Number(inv.balance_due));
      }
      return Math.max(0, invTotal - (Number(inv.amount_paid) || 0));
    };

    const computeOverdueBalance = (inv: any) => {
      const statusLower = (inv.status || "").toLowerCase();
      if (statusLower === "paid" || statusLower === "draft" || statusLower === "void" || statusLower === "cancelled") {
        return 0;
      }
      const bal = computeInvoiceBalance(inv);
      const isPastDue = Boolean(inv.due_date && inv.due_date < todayStr);
      if ((statusLower === "overdue" || isPastDue) && bal > 0.01) {
        return bal;
      }
      return 0;
    };

    const outstandingDues = Math.round(
      dateFilteredInvoices.reduce((sum: number, inv: any) => sum + computeInvoiceBalance(inv), 0)
    );
    const prevOutstandingDues = Math.round(
      prevPeriodInvoices.reduce((sum: number, inv: any) => sum + computeInvoiceBalance(inv), 0)
    );

    const overdueAmount = Math.round(
      dateFilteredInvoices.reduce((sum: number, inv: any) => sum + computeOverdueBalance(inv), 0)
    );
    const prevOverdueAmount = Math.round(
      prevPeriodInvoices.reduce((sum: number, inv: any) => sum + computeOverdueBalance(inv), 0)
    );

    const totalAmount = Math.max(totalInvoiced, revenueCollected + outstandingDues);
    const collectionRate = totalInvoiced > 0 ? Math.min(100, Math.round((revenueCollected / totalInvoiced) * 100)) : 0;
    const prevCollectionRate = prevTotalInvoiced > 0 ? Math.min(100, Math.round((prevRevenueCollected / prevTotalInvoiced) * 100)) : 0;

    // Active Services matching fetchActiveServicesCountAction on Clients page
    const activeServicesList = visibleServices.filter(
      (s: any) => s.service_status !== "Completed" && s.service_status !== "Cancelled"
    );
    const activeServicesCount = activeServicesList.length;
    const prevActiveServicesCount = prevPeriodServices.filter(
      (s: any) => s.service_status !== "Completed" && s.service_status !== "Cancelled"
    ).length;
    const completedServicesCount = visibleServices.filter((s: any) => s.service_status === "Completed").length;

    // Renewals matching Renewals page
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const computedRenewals: RenewalReportItem[] = visibleRenewals.map((r: any) => {
      const cl = clientMap.get(r.client_id);
      const svc = serviceMapById.get(r.client_service_id);
      const sp = r.salesperson_id ? profileMap.get(r.salesperson_id) : null;
      const renewalDateStr = r.renewal_date || r.renewal_end_date || "";

      let computedStatus: string = r.renewal_status || "Pending";
      if (computedStatus === "Pending" && renewalDateStr) {
        const target = parseDateSafe(renewalDateStr);
        if (target) {
          target.setHours(0, 0, 0, 0);
          const diffDays = Math.ceil((target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays < 0) computedStatus = "Overdue";
          else if (diffDays <= 30) computedStatus = "Due Soon";
          else computedStatus = "Upcoming";
        }
      }

      return {
        id: r.id,
        clientId: r.client_id,
        companyName: cl?.company_name || "Client",
        clientCode: cl?.client_code || "B360",
        serviceName: r.service_name_snapshot || svc?.service_name || "Renewal Service",
        serviceCategory: svc?.service_category || "General",
        renewalDate: renewalDateStr,
        renewalAmount: Number(r.renewal_amount) || 0,
        status: computedStatus,
        renewalStatus: r.renewal_status || "Pending",
        paymentStatus: r.payment_status || "Unpaid",
        salesperson: sp?.full_name || "Unassigned",
        createdAt: r.created_at ? r.created_at.split("T")[0] : "",
      };
    });

    const pendingRenewalsCount = computedRenewals.filter((r) => r.renewalStatus === "Pending").length;
    const dueSoonOrOverdueRenewalsCount = computedRenewals.filter(
      (r) => r.status === "Due Soon" || r.status === "Overdue"
    ).length;

    // Invoice & Payment Status breakdown (Donut chart)
    let paidInvoicesCount = 0;
    let partiallyPaidInvoicesCount = 0;
    let pendingInvoicesCount = 0;
    let overdueInvoicesCount = 0;
    let draftInvoicesCount = 0;

    dateFilteredInvoicesAll.forEach((inv: any) => {
      const status = (inv.status || "").toLowerCase();
      if (status === "void" || status === "cancelled") return;
      if (status === "draft") {
        draftInvoicesCount++;
        return;
      }

      const dbBal =
        inv.balance_due !== undefined && inv.balance_due !== null
          ? Number(inv.balance_due)
          : Math.max(0, (Number(inv.total_amount) || 0) - (Number(inv.amount_paid) || 0));
      const paidAmt = Number(inv.amount_paid) || allocationsByInvoice[inv.id] || 0;
      const isPastDue = Boolean(inv.due_date && inv.due_date < todayStr && dbBal > 0.01);

      if (status === "paid" || dbBal <= 0.01) {
        paidInvoicesCount++;
      } else if (isPastDue || status === "overdue") {
        overdueInvoicesCount++;
      } else if (status === "partially paid" || paidAmt > 0.01) {
        partiallyPaidInvoicesCount++;
      } else {
        pendingInvoicesCount++;
      }
    });

    const totalInvoicesDonut =
      paidInvoicesCount +
      partiallyPaidInvoicesCount +
      pendingInvoicesCount +
      overdueInvoicesCount +
      draftInvoicesCount;

    const invoiceStatus: InvoiceStatusBreakdown = {
      total: totalInvoicesDonut,
      paid: paidInvoicesCount,
      partiallyPaid: partiallyPaidInvoicesCount,
      pending: pendingInvoicesCount,
      overdue: overdueInvoicesCount,
      draft: draftInvoicesCount,
      collectionRate,
    };

    // 7. Revenue & Collections Trend Points (Real cumulative/bucketed collections from payments)
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const sumPaymentsInWindow = (pmts: any[], start: Date, end: Date) =>
      Math.round(
        pmts.reduce((sum: number, p: any) => {
          const d = parseDateSafe(p.payment_date || p.created_at);
          if (d && d >= start && d <= end) {
            return sum + (Number(p.amount) || 0);
          }
          return sum;
        }, 0)
      );

    const revenueOverviewPoints: RevenueOverviewPoint[] = [];

    if (dateRange === "last-30-days" && fromDate && prevFromDate) {
      // 5 cumulative checkpoints across the 30-day period
      const offsets = [0, 6, 13, 20, 29];
      offsets.forEach((dayOffset) => {
        const curEnd = new Date(fromDate!.getFullYear(), fromDate!.getMonth(), fromDate!.getDate() + dayOffset, 23, 59, 59, 999);
        const prevEnd = new Date(prevFromDate!.getFullYear(), prevFromDate!.getMonth(), prevFromDate!.getDate() + dayOffset, 23, 59, 59, 999);
        const label = `${monthNames[curEnd.getMonth()]} ${String(curEnd.getDate()).padStart(2, "0")}`;
        revenueOverviewPoints.push({
          label,
          revenue: sumPaymentsInWindow(visiblePayments, fromDate!, curEnd),
          prevRevenue: sumPaymentsInWindow(visiblePayments, prevFromDate!, prevEnd),
        });
      });
    } else if (dateRange === "this-month" || dateRange === "last-month") {
      const targetBase =
        dateRange === "this-month"
          ? new Date(now.getFullYear(), now.getMonth(), 1)
          : new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevBase = new Date(targetBase.getFullYear(), targetBase.getMonth() - 1, 1);
      const daysInTarget = new Date(targetBase.getFullYear(), targetBase.getMonth() + 1, 0).getDate();
      const daysInPrev = new Date(prevBase.getFullYear(), prevBase.getMonth() + 1, 0).getDate();
      const monthStart = new Date(targetBase.getFullYear(), targetBase.getMonth(), 1, 0, 0, 0, 0);
      const prevMonthStart = new Date(prevBase.getFullYear(), prevBase.getMonth(), 1, 0, 0, 0, 0);
      const dayMarks = [1, 7, 14, 21, daysInTarget];

      dayMarks.forEach((day) => {
        const curEnd = new Date(targetBase.getFullYear(), targetBase.getMonth(), day, 23, 59, 59, 999);
        const prevDay = Math.min(day, daysInPrev);
        const prevEnd = new Date(prevBase.getFullYear(), prevBase.getMonth(), prevDay, 23, 59, 59, 999);
        revenueOverviewPoints.push({
          label: `${monthNames[targetBase.getMonth()]} ${String(day).padStart(2, "0")}`,
          revenue: sumPaymentsInWindow(visiblePayments, monthStart, curEnd),
          prevRevenue: sumPaymentsInWindow(visiblePayments, prevMonthStart, prevEnd),
        });
      });
    } else {
      // Monthly points for Last 3 Months / Last 6 Months / This Year / All Time
      const monthCount = dateRange === "last-3-months" ? 3 : dateRange === "last-6-months" ? 6 : Math.max(3, now.getMonth() + 1);
      for (let i = monthCount - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mStart = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
        const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
        const pStart = new Date(d.getFullYear(), d.getMonth() - monthCount, 1, 0, 0, 0, 0);
        const pEnd = new Date(d.getFullYear(), d.getMonth() - monthCount + 1, 0, 23, 59, 59, 999);
        revenueOverviewPoints.push({
          label: `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`,
          revenue: sumPaymentsInWindow(visiblePayments, mStart, mEnd),
          prevRevenue: sumPaymentsInWindow(visiblePayments, pStart, pEnd),
        });
      }
    }

    // 8. Monthly Collection & Billing Summary (for Financial tab & Monthly Payments PDF)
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
      // "all" or "last-30-days": include all active billing months from visible invoices/payments + current month
      const activeMonths: { key: string; sortVal: number }[] = [];
      const seen = new Set<string>();
      const addMonth = (d: Date | null) => {
        if (!d) return;
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (!seen.has(key)) {
          seen.add(key);
          activeMonths.push({ key, sortVal: d.getFullYear() * 100 + d.getMonth() });
        }
      };

      visibleIssuedInvoices.forEach((inv: any) => addMonth(parseDateSafe(inv.issue_date || inv.created_at)));
      visiblePayments.forEach((pmt: any) => addMonth(parseDateSafe(pmt.payment_date || pmt.created_at)));
      addMonth(now);

      activeMonths
        .sort((a, b) => a.sortVal - b.sortVal)
        .forEach(({ key }) => {
          monthlyMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
        });
    }

    visibleIssuedInvoices.forEach((inv: any) => {
      const d = parseDateSafe(inv.issue_date || inv.created_at);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyMap[key]) {
          monthlyMap[key].invoiced += Number(inv.total_amount) || 0;
          monthlyMap[key].paymentDue += computeInvoiceBalance(inv);
        }
      }
    });

    visiblePayments.forEach((pmt: any) => {
      const d = parseDateSafe(pmt.payment_date || pmt.created_at);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyMap[key]) {
          monthlyMap[key].received += Number(pmt.amount) || 0;
        }
      }
    });

    const monthlyRevenue: MonthlyRevenueData[] = Object.entries(monthlyMap).map(([month, val]) => {
      const inv = Math.round(val.invoiced);
      const rec = Math.round(val.received);
      const due = Math.round(val.paymentDue);
      const rate = inv > 0 ? Math.min(100, Math.round((rec / inv) * 100)) : rec > 0 ? 100 : 0;
      return {
        month,
        invoiced: inv,
        received: rec,
        paymentDue: due,
        collectionRate: rate,
      };
    });

    // Dedicated 6-month Invoiced vs Collected trend for Financial tab chart
    const sixMonthMap: Record<string, { invoiced: number; received: number; paymentDue: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      sixMonthMap[key] = { invoiced: 0, received: 0, paymentDue: 0 };
    }
    visibleIssuedInvoices.forEach((inv: any) => {
      const d = parseDateSafe(inv.issue_date || inv.created_at);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (sixMonthMap[key]) {
          sixMonthMap[key].invoiced += Number(inv.total_amount) || 0;
          sixMonthMap[key].paymentDue += computeInvoiceBalance(inv);
        }
      }
    });
    visiblePayments.forEach((pmt: any) => {
      const d = parseDateSafe(pmt.payment_date || pmt.created_at);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (sixMonthMap[key]) {
          sixMonthMap[key].received += Number(pmt.amount) || 0;
        }
      }
    });
    const sixMonthTrend: MonthlyRevenueData[] = Object.entries(sixMonthMap).map(([month, val]) => {
      const inv = Math.round(val.invoiced);
      const rec = Math.round(val.received);
      const due = Math.round(val.paymentDue);
      const rate = inv > 0 ? Math.min(100, Math.round((rec / inv) * 100)) : rec > 0 ? 100 : 0;
      return { month, invoiced: inv, received: rec, paymentDue: due, collectionRate: rate };
    });

    // 9. Follow-ups parsing helper matching Follow-ups page (src/app/actions/leads.js)
    const parseLeadFollowup = (item: any) => {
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
      return { ...item, hasActivityLogged };
    };

    const parsedPeriodFollowups = dateFilteredFollowups.map(parseLeadFollowup);
    const parsedAllVisibleFollowups = visibleFollowups.map(parseLeadFollowup);

    // 10. Salesperson Performance (CEO strictly excluded; filtered to selected salesperson when chosen)
    const periodInvoices = fromDate ? dateFilteredInvoices : visibleIssuedInvoices;
    const periodPayments = fromDate ? dateFilteredPayments : visiblePayments;

    const targetSalespeopleProfiles =
      salespersonId && salespersonId !== "all"
        ? salespeopleProfiles.filter((p: any) => p.id === salespersonId)
        : salespeopleProfiles;

    const salespersonPerformance: SalespersonPerformanceData[] = targetSalespeopleProfiles.map((p: any) => {
      const repClients = (fromDate ? dateFilteredClients : visibleClients).filter(
        (c: any) => clientPrimaryRepMap.get(c.id) === p.id
      );
      const repAllClients = visibleClients.filter((c: any) => clientPrimaryRepMap.get(c.id) === p.id);
      const repClientIds = new Set(repAllClients.map((c: any) => c.id));

      const repInvoices = periodInvoices.filter((inv: any) => repClientIds.has(inv.client_id));
      const repPayments = periodPayments.filter((pmt: any) => repClientIds.has(pmt.client_id));

      const totalRev = Math.round(
        repInvoices.reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0)
      );
      const collectedRev = Math.round(
        repPayments.reduce((sum: number, pmt: any) => sum + (Number(pmt.amount) || 0), 0)
      );
      const pending = Math.round(
        repInvoices.reduce((sum: number, inv: any) => sum + computeInvoiceBalance(inv), 0)
      );

      const repProspects = parsedPeriodFollowups.filter((f: any) => f.assigned_to === p.id);
      const repActiveLeadFollowups = repProspects.filter(
        (f: any) => f.hasActivityLogged || f.status !== "Pending" || Boolean(f.converted_client_id)
      ).length;
      const repClientFollowups = dateFilteredClientFollowups.filter(
        (cf: any) => getClientFollowupRepId(cf) === p.id
      ).length;

      const prospectsHandled = repProspects.length;
      const followupsLogged = repActiveLeadFollowups + repClientFollowups;
      const convertedClients = repClients.length;
      const conversionRate =
        prospectsHandled > 0 ? Math.round((convertedClients / prospectsHandled) * 1000) / 10 : 0;
      const efficiency = totalRev > 0 ? Math.min(100, Math.round((collectedRev / totalRev) * 100)) : 0;

      const invoicesCount = repInvoices.length;
      const paidInvoicesCount = repInvoices.filter((inv: any) => computeInvoiceBalance(inv) <= 0.01).length;
      const overdueInvoicesCount = repInvoices.filter(
        (inv: any) =>
          computeInvoiceBalance(inv) > 0.01 &&
          inv.due_date &&
          String(inv.due_date).split("T")[0] < todayStr
      ).length;

      const repServices = visibleServices.filter(
        (s: any) => s.service_status !== "Cancelled" && repClientIds.has(s.client_id)
      );
      const completedServicesCount = repServices.filter(
        (s: any) => (s.service_status || "").toLowerCase() === "completed"
      ).length;
      const delayedServicesCount = repServices.filter((s: any) => {
        if ((s.service_status || "").toLowerCase() === "completed") return false;
        const exp = s.expected_completion_date ? String(s.expected_completion_date).split("T")[0] : "";
        return Boolean(exp && exp < todayStr);
      }).length;
      const activeServicesCount = Math.max(
        0,
        repServices.length - completedServicesCount - delayedServicesCount
      );
      const servicesAmount = Math.round(
        repServices.reduce((sum: number, s: any) => sum + (Number(s.total_amount) || 0), 0)
      );

      const redFlagsCount = overdueInvoicesCount + delayedServicesCount;
      const redFlagParts: string[] = [];
      if (overdueInvoicesCount > 0) {
        redFlagParts.push(
          `${overdueInvoicesCount} overdue ${overdueInvoicesCount === 1 ? "invoice" : "invoices"}`
        );
      }
      if (delayedServicesCount > 0) {
        redFlagParts.push(
          `${delayedServicesCount} delayed ${delayedServicesCount === 1 ? "service" : "services"}`
        );
      }
      const redFlagText = redFlagParts.join(", ") || "—";

      const repClientFollowupsList = dateFilteredClientFollowups.filter(
        (cf: any) => getClientFollowupRepId(cf) === p.id
      );
      const clientFollowupsTotal = repClientFollowupsList.length;
      const clientFollowupsCompleted = repClientFollowupsList.filter(
        (cf: any) => (cf.status || "").toLowerCase() === "completed"
      ).length;
      const pendingFollowupsCount = repClientFollowupsList.filter(
        (cf: any) => !["completed", "cancelled"].includes((cf.status || "").toLowerCase())
      ).length;

      const leadFollowupsTotal = repProspects.length;
      const leadFollowupsCompleted = repActiveLeadFollowups;

      return {
        id: p.id,
        name: p.full_name || p.email?.split("@")[0] || "Team Member",
        role: p.role || "employee",
        email: p.email || "",
        prospectsHandled,
        followupsCount: followupsLogged,
        convertedClients,
        clientsAssigned: repAllClients.length,
        totalRevenue: totalRev,
        collectedRevenue: collectedRev,
        pendingReceivables: pending,
        conversionRate,
        collectionEfficiency: efficiency,
        invoicesCount,
        paidInvoicesCount,
        overdueInvoicesCount,
        servicesAssigned: repServices.length,
        activeServicesCount,
        completedServicesCount,
        delayedServicesCount,
        servicesAmount,
        redFlagsCount,
        redFlagText,
        pendingFollowupsCount,
        clientFollowupsTotal,
        clientFollowupsCompleted,
        leadFollowupsTotal,
        leadFollowupsCompleted,
      };
    });

    // 11. Client Growth & Conversion Funnel (100% Real CRM Funnel)
    const periodClientsCount = (fromDate ? dateFilteredClients : visibleClients).length;
    const rawInterestedCount = parsedPeriodFollowups.filter(
      (f: any) =>
        ["In Follow-up", "Follow-up Scheduled", "In Progress", "Likely to Convert", "Interested"].includes(
          f.status
        ) || Boolean(f.converted_client_id)
    ).length;
    const rawContactedCount = parsedPeriodFollowups.filter(
      (f: any) => f.hasActivityLogged || f.status !== "Pending" || Boolean(f.converted_client_id)
    ).length;

    const convertedCount = periodClientsCount;
    const interestedCount = Math.max(convertedCount, rawInterestedCount);
    const contactedCount = Math.max(interestedCount, rawContactedCount);
    const newProspectsCount = Math.max(contactedCount, parsedPeriodFollowups.length);

    const safePct = (num: number, den: number) =>
      den > 0 ? Math.round((num / den) * 1000) / 10 : 0;

    const conversionFunnel: ConversionFunnelData = {
      newProspects: newProspectsCount,
      contacted: contactedCount,
      interested: interestedCount,
      converted: convertedCount,
      contactedOfProspectsPct: safePct(contactedCount, newProspectsCount),
      interestedOfContactedPct: safePct(interestedCount, contactedCount),
      convertedOfInterestedPct: safePct(convertedCount, interestedCount),
      interestedOfProspectsPct: safePct(interestedCount, newProspectsCount),
      convertedOfContactedPct: safePct(convertedCount, contactedCount),
      overallConversionPct: safePct(convertedCount, newProspectsCount),
    };

    // Mutually exclusive Prospect Status Breakdown for Sales Team donut chart
    let psConverted = 0;
    let psInterested = 0;
    let psContacted = 0;
    let psNotResponded = 0;
    let psLost = 0;

    parsedPeriodFollowups.forEach((f: any) => {
      const st = (f.status || "").trim();
      if (f.converted_client_id || ["Converted", "Converted to Client", "Completed", "Won"].includes(st)) {
        psConverted++;
      } else if (["Lost", "Cancelled", "Not Interested", "Rejected", "Closed Lost"].includes(st)) {
        psLost++;
      } else if (["Likely to Convert", "Interested", "Proposal Sent", "Negotiation", "Hot"].includes(st)) {
        psInterested++;
      } else if (
        f.hasActivityLogged ||
        ["In Follow-up", "Follow-up Scheduled", "In Progress", "Contacted"].includes(st)
      ) {
        psContacted++;
      } else {
        psNotResponded++;
      }
    });

    const prospectStatusBreakdown: ProspectStatusBreakdown = {
      total: parsedPeriodFollowups.length,
      converted: psConverted,
      interested: psInterested,
      contacted: psContacted,
      notResponded: psNotResponded,
      lost: psLost,
    };

    // 12. Service Breakdown (matching Services & Renewals)
    const serviceMap: Record<string, ServiceBreakdownData> = {};
    visibleServices.forEach((s: any) => {
      if (s.service_status === "Cancelled") return;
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
      } else if (s.service_status === "Processing" || s.service_status === "In Progress") {
        serviceMap[name].activeCount++;
      } else {
        serviceMap[name].pendingCount++;
      }
    });

    computedRenewals.forEach((r) => {
      if ((r.status === "Due Soon" || r.status === "Overdue" || r.renewalStatus === "Pending") && serviceMap[r.serviceName]) {
        serviceMap[r.serviceName].renewalsDueCount++;
      }
    });

    const serviceBreakdown: ServiceBreakdownData[] = Object.values(serviceMap).map((sb) => {
      const total = sb.activeCount + sb.completedCount + sb.pendingCount;
      const rate = total > 0 ? Math.round((sb.completedCount / total) * 100) : 0;
      return {
        ...sb,
        totalValue: Math.round(sb.totalValue),
        completionRate: rate,
      };
    });

    // 12B. Individual Client Service Records, 6-Month Status Trend & Summary
    const serviceList: ServiceRecordItem[] = visibleServices
      .filter((s: any) => s.service_status !== "Cancelled")
      .map((s: any) => {
        const cl = clientMap.get(s.client_id);
        const rep = s.assigned_employee_id ? profileMap.get(s.assigned_employee_id) : null;
        const startDate = s.start_date || (s.created_at ? s.created_at.split("T")[0] : "");
        const dueDate = s.expected_completion_date || s.renewal_date || "";
        let status: "Active" | "Completed" | "Delayed" = "Active";
        if (s.service_status === "Completed") {
          status = "Completed";
        } else if ((dueDate && dueDate < todayStr) || s.service_status === "Delayed") {
          status = "Delayed";
        }
        return {
          id: s.id,
          clientId: s.client_id,
          companyName: cl?.company_name || "Client",
          serviceName: s.service_name || "Service",
          category: s.service_category || "General",
          assignedRep: rep?.full_name || "Unassigned",
          startDate,
          dueDate,
          status,
          totalAmount: Math.round(Number(s.total_amount || s.service_fee || 0)),
        };
      });

    const serviceTrendMap: Record<string, { active: number; completed: number; delayed: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      serviceTrendMap[key] = { active: 0, completed: 0, delayed: 0 };
    }
    serviceList.forEach((svc) => {
      const d = parseDateSafe(svc.startDate);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (serviceTrendMap[key]) {
          if (svc.status === "Completed") serviceTrendMap[key].completed++;
          else if (svc.status === "Delayed") serviceTrendMap[key].delayed++;
          else serviceTrendMap[key].active++;
        }
      }
    });
    const serviceStatusTrend: ServiceStatusTrendPoint[] = Object.entries(serviceTrendMap).map(
      ([month, val]) => ({
        month,
        active: val.active,
        completed: val.completed,
        delayed: val.delayed,
        total: val.active + val.completed + val.delayed,
      })
    );

    const svcActiveCount = serviceList.filter((s) => s.status === "Active").length;
    const svcCompletedCount = serviceList.filter((s) => s.status === "Completed").length;
    const svcDelayedCount = serviceList.filter((s) => s.status === "Delayed").length;
    const renewalsDue30Days = computedRenewals.filter(
      (r) => r.renewalStatus !== "Renewed" && r.renewalStatus !== "Cancelled" && r.status === "Due Soon"
    ).length;
    const renewalsCompleted = computedRenewals.filter((r) => r.renewalStatus === "Renewed").length;
    const overdueRenewals = computedRenewals.filter(
      (r) => r.renewalStatus !== "Renewed" && r.renewalStatus !== "Cancelled" && r.status === "Overdue"
    ).length;
    const renewalCompletionRate =
      computedRenewals.length > 0
        ? Math.round((renewalsCompleted / computedRenewals.length) * 100)
        : 0;

    const serviceStatusSummary: ServiceStatusSummary = {
      total: serviceList.length,
      active: svcActiveCount,
      completed: svcCompletedCount,
      delayed: svcDelayedCount,
      renewalsDue30Days,
      renewalsCompleted,
      overdueRenewals,
      renewalCompletionRate,
    };

    // 13. Client Directory Ledger (real financials per client)
    const clientList: ClientReportItem[] = visibleClients.map((c: any) => {
      const cInvoices = visibleIssuedInvoices.filter((inv: any) => inv.client_id === c.id);
      const cPayments = visiblePayments.filter((pmt: any) => pmt.client_id === c.id);
      const cServices = visibleServices.filter((s: any) => s.client_id === c.id && s.service_status !== "Cancelled");

      const contractVal =
        cServices.length > 0
          ? Math.round(cServices.reduce((sum: number, s: any) => sum + (Number(s.total_amount) || 0), 0))
          : Math.round(Number(c.contract_value) || 0);

      const invTotal = Math.round(
        cInvoices.reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0)
      );
      const recTotal = Math.round(
        cPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0)
      );
      const balTotal = Math.round(
        cInvoices.reduce((sum: number, inv: any) => sum + computeInvoiceBalance(inv), 0)
      );

      const primaryRepId = clientPrimaryRepMap.get(c.id);
      const assignedRep = primaryRepId ? profileMap.get(primaryRepId)?.full_name || "Unassigned" : "Unassigned";
      const onboardingDate =
        c.client_since || (c.created_at ? c.created_at.split("T")[0] : "");
      const serviceNames = cServices
        .map((s: any) => s.service_name)
        .filter((name: any): name is string => Boolean(name));

      const computedPaymentStatus =
        invTotal > 0 && balTotal <= 0.01
          ? "Paid in full"
          : invTotal === 0 && contractVal > 0
          ? "Not Invoiced"
          : balTotal <= 0.01
          ? "Settled"
          : recTotal > 0
          ? "Partially Paid"
          : "Payment Due";

      return {
        id: c.id,
        companyName: c.company_name,
        clientCode: c.client_code || `B360-${c.id.slice(0, 4).toUpperCase()}`,
        companyType: c.company_type || "",
        assignedRep,
        contactPerson: c.contact_person || "",
        designation: c.designation || "",
        email: c.email || "",
        phone: c.phone || "",
        alternatePhone: c.alternate_phone || "",
        website: c.website || "",
        address: c.address || "",
        city: c.city || "",
        state: c.state || "",
        pincode: c.pincode || "",
        gstNumber: c.gst_number || "",
        panNumber: c.pan_number || "",
        onboardingDate,
        serviceNames,
        contractValue: contractVal,
        totalInvoiced: invTotal,
        totalReceived: recTotal,
        balanceDue: balTotal,
        servicesCount: cServices.length,
        status: c.client_status || "Active",
        paymentStatus: computedPaymentStatus,
        createdAt: c.created_at ? c.created_at.split("T")[0] : "",
      };
    });

    // 14. Payments List (for Financial tab & Monthly Payments PDF)
    const invoiceNumMap = new Map(rawInvoicesAll.map((inv: any) => [inv.id, inv.invoice_number || "INV"]));
    const allocInvoicesByPayment = new Map<string, string[]>();
    rawAllocations.forEach((a: any) => {
      if (a.payment_id && a.invoice_id) {
        const invNum = invoiceNumMap.get(a.invoice_id);
        if (invNum) {
          if (!allocInvoicesByPayment.has(a.payment_id)) allocInvoicesByPayment.set(a.payment_id, []);
          allocInvoicesByPayment.get(a.payment_id)!.push(invNum);
        }
      }
    });

    const paymentList: PaymentReportItem[] = visiblePayments.map((p: any) => {
      const cl = clientMap.get(p.client_id);
      const recProf = p.recorded_by ? profileMap.get(p.recorded_by) : null;
      const verProf = p.verified_by ? profileMap.get(p.verified_by) : null;
      const allocInvs = allocInvoicesByPayment.get(p.id) || [];
      return {
        id: p.id,
        clientId: p.client_id,
        companyName: cl?.company_name || "Client",
        clientCode: cl?.client_code || "—",
        amount: Math.round(Number(p.amount) || 0),
        paymentDate: p.payment_date || (p.created_at ? p.created_at.split("T")[0] : ""),
        paymentMethod: p.payment_method || "Bank Transfer",
        transactionRef: p.transaction_ref || "—",
        allocatedInvoices: allocInvs.length > 0 ? allocInvs.join(", ") : "On Account",
        recordedBy: recProf?.full_name || "—",
        verifiedBy: verProf?.full_name || "—",
        notes: p.notes || "",
        status: p.status || "Verified",
      };
    });

    // 14B. Invoice List & Partially Paid (Received) total
    let partiallyPaidReceived = 0;
    const invoiceList: InvoiceReportItem[] = visibleInvoicesAll
      .filter((inv: any) => !["Void", "Cancelled"].includes(inv.status))
      .map((inv: any) => {
        const cl = clientMap.get(inv.client_id);
        const tot = Math.round(Number(inv.total_amount) || 0);
        const bal = Math.round(computeInvoiceBalance(inv));
        const allocAmt = allocationsByInvoice[inv.id];
        const paid = Math.round(
          typeof allocAmt === "number" ? Math.min(tot, allocAmt) : Number(inv.amount_paid) || 0
        );
        const statusLower = (inv.status || "").toLowerCase();
        const isPastDue = Boolean(
          inv.due_date &&
            inv.due_date < todayStr &&
            bal > 0.01 &&
            statusLower !== "paid" &&
            statusLower !== "draft"
        );
        let effectiveStatus = inv.status || "Issued";
        if (statusLower === "draft") effectiveStatus = "Draft";
        else if (statusLower === "paid" || bal <= 0.01) effectiveStatus = "Paid";
        else if (isPastDue || statusLower === "overdue") effectiveStatus = "Overdue";
        else if (statusLower === "partially paid" || paid > 0.01) effectiveStatus = "Partially Paid";
        else effectiveStatus = "Pending";

        return {
          id: inv.id,
          invoiceNumber: inv.invoice_number || "INV",
          companyName: cl?.company_name || "Client",
          clientCode: cl?.client_code || "—",
          issueDate: inv.issue_date || (inv.created_at ? inv.created_at.split("T")[0] : ""),
          dueDate: inv.due_date || "",
          totalAmount: tot,
          amountPaid: paid,
          balanceDue: bal,
          status: effectiveStatus,
          isOverdue: isPastDue,
        };
      });

    dateFilteredInvoices.forEach((inv: any) => {
      const statusLower = (inv.status || "").toLowerCase();
      if (statusLower === "draft" || statusLower === "void" || statusLower === "cancelled" || statusLower === "paid") {
        return;
      }
      const bal = computeInvoiceBalance(inv);
      const tot = Number(inv.total_amount) || 0;
      const allocAmt = allocationsByInvoice[inv.id];
      const paid = typeof allocAmt === "number" ? Math.min(tot, allocAmt) : Number(inv.amount_paid) || 0;
      if ((statusLower === "partially paid" || paid > 0.01) && bal > 0.01) {
        partiallyPaidReceived += paid;
      }
    });
    partiallyPaidReceived = Math.round(partiallyPaidReceived);
    const clientFollowupsList: ClientFollowupReportItem[] = visibleClientFollowups.map((cf: any) => {
      const cl = clientMap.get(cf.client_id);
      const resolvedRepId = getClientFollowupRepId(cf);
      const rep = resolvedRepId ? profileMap.get(resolvedRepId) : null;
      return {
        id: cf.id,
        companyName: cl?.company_name || "Client",
        contactPerson: cf.contact_person || cl?.contact_person || "—",
        assignedTo: rep?.full_name || "Unassigned",
        title: cf.title || "Client Follow-up",
        followUpType: cf.follow_up_type || "Call",
        dueDate: cf.due_date || "",
        status: cf.status || "Pending",
        notes: cf.notes || cf.title || "",
        createdAt: cf.created_at ? cf.created_at.split("T")[0] : "",
      };
    });

    // 16. Client Growth Trajectory (Last 6 Months)
    const clientGrowthMap: Record<string, { active: number; archived: number; monthEnd: Date }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      clientGrowthMap[key] = { active: 0, archived: 0, monthEnd };
    }

    visibleClients.forEach((c: any) => {
      const d = parseDateSafe(c.client_since || c.created_at);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (clientGrowthMap[key]) clientGrowthMap[key].active++;
      }
    });
    visibleArchivedClients.forEach((c: any) => {
      const d = parseDateSafe(c.client_since || c.created_at);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (clientGrowthMap[key]) clientGrowthMap[key].archived++;
      }
    });

    const clientGrowth: ClientGrowthData[] = Object.entries(clientGrowthMap).map(([month, val]) => {
      const cumulativeCount = visibleClients.filter((c: any) => {
        const d = parseDateSafe(c.client_since || c.created_at);
        return d ? d <= val.monthEnd : false;
      }).length;
      return {
        month,
        activeCount: val.active,
        archivedCount: val.archived,
        totalCount: val.active + val.archived,
        cumulativeCount,
      };
    });

    // 17. Follow-ups & Pipeline Summary (matching Follow-ups page + Client Follow-ups)
    const activeLeadFollowupsList = parsedAllVisibleFollowups.filter((l: any) => l.hasActivityLogged);
    const newLeadsCount = parsedAllVisibleFollowups.filter((l: any) => !l.hasActivityLogged).length;
    const allTrackedFollowups = [...parsedAllVisibleFollowups, ...visibleClientFollowups];

    const todayFollowups =
      activeLeadFollowupsList.filter((f: any) => f.due_date === todayStr && f.status !== "Completed" && f.status !== "Cancelled").length +
      visibleClientFollowups.filter((cf: any) => cf.due_date === todayStr && cf.status !== "Completed" && cf.status !== "Cancelled").length;

    const overdueFollowups =
      activeLeadFollowupsList.filter((f: any) => f.due_date && f.due_date < todayStr && f.status !== "Completed" && f.status !== "Cancelled").length +
      visibleClientFollowups.filter((cf: any) => cf.due_date && cf.due_date < todayStr && cf.status !== "Completed" && cf.status !== "Cancelled").length;

    const inFollowupCount = parsedAllVisibleFollowups.filter(
      (f: any) => f.status === "In Follow-up" || f.status === "Follow-up Scheduled" || f.status === "In Progress"
    ).length;
    const likelyToConvertCount = parsedAllVisibleFollowups.filter(
      (f: any) => f.status === "Likely to Convert" || f.status === "Interested"
    ).length;
    const completedFollowupsCount =
      parsedAllVisibleFollowups.filter((f: any) => f.status === "Completed" || f.status === "Converted to Client").length +
      visibleClientFollowups.filter((cf: any) => cf.status === "Completed").length;

    const typeCountMap: Record<string, number> = {};
    allTrackedFollowups.forEach((f: any) => {
      const rawType = f.follow_up_type || "Call";
      const label = rawType === "Call" ? "Phone Call" : rawType;
      typeCountMap[label] = (typeCountMap[label] || 0) + 1;
    });

    const totalTrackedTasks = allTrackedFollowups.length;
    const byType = Object.entries(typeCountMap)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({
        type,
        count,
        pct: totalTrackedTasks > 0 ? Math.round((count / totalTrackedTasks) * 100) : 0,
      }));

    // 17B. Active Follow-up Activities, 6-Month Activity Trend & Conversion Summary
    const extractLeadNoteInfo = (f: any) => {
      let purpose = f.last_follow_up || f.status || "Lead Follow-up";
      let notesText = "";
      if (f.notes && typeof f.notes === "string") {
        if (f.notes.startsWith("{")) {
          try {
            const p = JSON.parse(f.notes);
            notesText = p.userNotes || p.completionNotes || p.notes || "";
            if (!notesText && Array.isArray(p.history) && p.history.length > 0) {
              const latest = p.history[p.history.length - 1];
              purpose = latest.outcome || purpose;
              notesText = latest.notes || "";
            }
          } catch {
            notesText = "";
          }
        } else {
          notesText = f.notes;
        }
      }
      return { purpose, notesText };
    };

    const resolveActivityStatus = (
      rawStatus: string,
      dueDate: string,
      isConverted = false
    ): "Completed" | "Upcoming" | "Due Today" | "Overdue" => {
      if (isConverted || ["Completed", "Converted to Client", "Converted"].includes(rawStatus)) {
        return "Completed";
      }
      if (dueDate === todayStr) return "Due Today";
      if (dueDate && dueDate < todayStr) return "Overdue";
      return "Upcoming";
    };

    const activeActivities: FollowupActivityItem[] = [
      ...activeLeadFollowupsList.map((f: any) => {
        const rep = f.assigned_to ? profileMap.get(f.assigned_to) : null;
        const dueDate = f.due_date || "";
        const { purpose, notesText } = extractLeadNoteInfo(f);
        const st = resolveActivityStatus(f.status || "Pending", dueDate, Boolean(f.converted_client_id));
        return {
          id: f.id,
          source: "Lead" as const,
          companyName: f.company_name || "Prospect",
          contactPerson: f.contact_person || "—",
          assignedTo: rep?.full_name || "Team Member",
          purpose,
          notes: notesText || purpose,
          nextAction: st === "Completed" ? "Converted" : dueDate ? `Follow up on ${dueDate}` : "Schedule call",
          followUpType: f.follow_up_type || "Call",
          dueDate,
          status: st,
          createdAt: f.created_at ? f.created_at.split("T")[0] : "",
        };
      }),
      ...visibleClientFollowups.map((cf: any) => {
        const cl = clientMap.get(cf.client_id);
        const resolvedRepId = getClientFollowupRepId(cf);
        const rep = resolvedRepId ? profileMap.get(resolvedRepId) : null;
        const dueDate = cf.due_date || "";
        const st = resolveActivityStatus(cf.status || "Pending", dueDate, false);
        return {
          id: cf.id,
          source: "Client" as const,
          companyName: cl?.company_name || "Client",
          contactPerson: cf.contact_person || cl?.contact_person || "—",
          assignedTo: rep?.full_name || "Unassigned",
          purpose: cf.title || "Client Follow-up",
          notes: cf.notes || cf.title || "—",
          nextAction: st === "Completed" ? "Closed" : dueDate ? `Follow up on ${dueDate}` : "Follow up",
          followUpType: cf.follow_up_type || "Call",
          dueDate,
          status: st,
          createdAt: cf.created_at ? cf.created_at.split("T")[0] : "",
        };
      }),
    ];

    const fuTrendMap: Record<string, { completed: number; planned: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      fuTrendMap[key] = { completed: 0, planned: 0 };
    }
    activeActivities.forEach((act) => {
      const d = parseDateSafe(act.createdAt || act.dueDate);
      if (d) {
        const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
        if (fuTrendMap[key]) {
          if (act.status === "Completed") fuTrendMap[key].completed++;
          else fuTrendMap[key].planned++;
        }
      }
    });
    const activityTrend: FollowupTrendPoint[] = Object.entries(fuTrendMap).map(([month, val]) => ({
      month,
      completed: val.completed,
      planned: val.planned,
      total: val.completed + val.planned,
    }));

    const statusSummary: FollowupStatusSummary = {
      total: activeActivities.length,
      completed: activeActivities.filter((a) => a.status === "Completed").length,
      upcoming: activeActivities.filter((a) => a.status === "Upcoming").length,
      dueToday: activeActivities.filter((a) => a.status === "Due Today").length,
      overdue: activeActivities.filter((a) => a.status === "Overdue").length,
    };

    const qualifiedLeadsCount = Math.max(activeActivities.length, visibleClients.length);
    const convertedClientsCount = visibleClients.length;
    const totalFuFunnel = Math.max(qualifiedLeadsCount, totalTrackedTasks);
    const conversionSummary: FollowupConversionSummary = {
      totalFollowups: totalFuFunnel,
      qualifiedLeads: qualifiedLeadsCount,
      convertedClients: convertedClientsCount,
      qualifiedOfTotalPct: totalFuFunnel > 0 ? Math.round((qualifiedLeadsCount / totalFuFunnel) * 1000) / 10 : 0,
      convertedOfQualifiedPct:
        qualifiedLeadsCount > 0 ? Math.round((convertedClientsCount / qualifiedLeadsCount) * 1000) / 10 : 0,
    };

    const leadFollowupsList: LeadFollowupReportItem[] = parsedAllVisibleFollowups.map((f: any) => {
      const rep = f.assigned_to ? profileMap.get(f.assigned_to) : null;
      let email = "";
      let cityState = "";
      let notesSummary = "";
      if (f.notes && typeof f.notes === "string") {
        if (f.notes.startsWith("{")) {
          try {
            const p = JSON.parse(f.notes);
            email = p.email || "";
            cityState = [p.city, p.state].filter(Boolean).join(", ");
            notesSummary = p.userNotes || p.completionNotes || p.notes || "";
          } catch {
            notesSummary = "";
          }
        } else {
          notesSummary = f.notes;
        }
      }
      return {
        id: f.id,
        companyName: f.company_name || "Prospect",
        contactPerson: f.contact_person || "—",
        phone: f.phone || "—",
        email,
        cityState,
        serviceInterested: f.service_interested || "General",
        title: f.title || "Follow-up",
        followUpType: f.follow_up_type || "Call",
        priority: f.priority || "Medium",
        dueDate: f.due_date || "",
        lastFollowUp: f.last_follow_up || "Imported",
        assignedTo: rep?.full_name || f.assigned_name || "Unassigned",
        status: f.converted_client_id ? "Converted" : f.status || "Pending",
        notes: notesSummary,
        createdAt: f.created_at ? f.created_at.split("T")[0] : "",
      };
    });

    const followupReport: FollowupReportData = {
      total: totalTrackedTasks,
      newLeads: newLeadsCount,
      activeFollowups: activeLeadFollowupsList.length,
      clientFollowupsTotal: visibleClientFollowups.length,
      today: todayFollowups,
      overdue: overdueFollowups,
      inFollowup: inFollowupCount,
      likelyToConvert: likelyToConvertCount,
      completed: completedFollowupsCount,
      conversionRate: conversionFunnel.overallConversionPct,
      byType,
      activityTrend,
      statusSummary,
      conversionSummary,
      activeActivities,
    };

    // 18. Period deltas for top 5 Overview KPI cards
    const invDelta = formatPeriodChange(totalInvoiced, prevTotalInvoiced);
    const revDelta = formatPeriodChange(revenueCollected, prevRevenueCollected);
    const duesDelta = formatPeriodChange(outstandingDues, prevOutstandingDues, true);
    const overdueDelta = formatPeriodChange(overdueAmount, prevOverdueAmount, true);
    const ppDiff = collectionRate - prevCollectionRate;
    const rateChangeLabel =
      ppDiff === 0
        ? "No change vs previous period"
        : `${ppDiff > 0 ? "+" : "-"}${Math.abs(ppDiff)} pp vs previous period`;
    const rateChangeIsPositive = ppDiff === 0 ? null : ppDiff > 0;

    const clientsDelta = formatPeriodChange(
      (fromDate ? dateFilteredClients : visibleClients).length,
      prevPeriodClients.length
    );
    const servicesDelta = formatPeriodChange(
      fromDate ? dateFilteredServices.filter((s: any) => s.service_status !== "Completed" && s.service_status !== "Cancelled").length : activeServicesCount,
      prevActiveServicesCount
    );
    const renewalsDelta = formatPeriodChange(dueSoonOrOverdueRenewalsCount, 0, true);

    const overviewKpis: OverviewKpis = {
      totalInvoiced,
      totalInvoicedChange: invDelta.label,
      totalInvoicedIsPositive: invDelta.isPositive,
      revenueCollected,
      revenueCollectedChange: revDelta.label,
      revenueCollectedIsPositive: revDelta.isPositive,
      outstandingDues,
      outstandingDuesChange: duesDelta.label,
      outstandingDuesIsPositive: duesDelta.isPositive,
      overdueAmount,
      overdueAmountChange: overdueDelta.label,
      overdueAmountIsPositive: overdueDelta.isPositive,
      collectionRate,
      collectionRateChange: rateChangeLabel,
      collectionRateIsPositive: rateChangeIsPositive,
      newClients: (fromDate ? dateFilteredClients : visibleClients).length,
      newClientsChange: clientsDelta.label,
      newClientsIsPositive: clientsDelta.isPositive,
      activeServices: activeServicesCount,
      activeServicesChange: servicesDelta.label,
      activeServicesIsPositive: servicesDelta.isPositive,
      renewalsDue: dueSoonOrOverdueRenewalsCount,
      renewalsDueChange:
        dueSoonOrOverdueRenewalsCount === 0 && pendingRenewalsCount > 0
          ? `${pendingRenewalsCount} upcoming scheduled`
          : renewalsDelta.label,
      renewalsDueIsPositive: dueSoonOrOverdueRenewalsCount === 0 ? null : renewalsDelta.isPositive,
      pendingRenewalsCount,
      partiallyPaidReceived,
      invoicesPaid: paidInvoicesCount,
      followupsCompleted: completedFollowupsCount,
    };

    const kpis: ReportSummaryKpis = {
      totalAmount,
      paymentsReceived: revenueCollected,
      paymentDue: outstandingDues,
      totalInvoiced,
      totalClients: visibleClients.length,
      activeServices: activeServicesCount,
      completedServices: completedServicesCount,
      totalFollowups: totalTrackedTasks,
      collectionRate,
    };

    // Compute real Client & Service Profitability:
    // Based on Total Invoiced of each service minus 18% GST, 24% Tax, and Vendor Payment,
    // alongside Paid Till Now from real allocated payments.
    const periodInvoiceIds = new Set(periodInvoices.map((inv: any) => inv.id));
    const periodPaymentIds = new Set(periodPayments.map((p: any) => p.id));

    const invoiceItemsByInvoice = new Map<string, any[]>();
    const invoicedByServiceId: Record<string, number> = {};
    rawInvoiceItems.forEach((item: any) => {
      if (!item.invoice_id) return;
      const list = invoiceItemsByInvoice.get(item.invoice_id) || [];
      list.push(item);
      invoiceItemsByInvoice.set(item.invoice_id, list);

      if (periodInvoiceIds.has(item.invoice_id) && item.client_service_id) {
        invoicedByServiceId[item.client_service_id] =
          (invoicedByServiceId[item.client_service_id] || 0) + (Number(item.total) || 0);
      }
    });

    const paidByServiceId: Record<string, number> = {};
    rawAllocations.forEach((a: any) => {
      if (!a.invoice_id || !periodInvoiceIds.has(a.invoice_id)) return;
      if (a.payment_id && !periodPaymentIds.has(a.payment_id)) return;
      const amt = Number(a.allocated_amount ?? a.amount) || 0;
      if (amt <= 0) return;

      if (a.client_service_id) {
        paidByServiceId[a.client_service_id] = (paidByServiceId[a.client_service_id] || 0) + amt;
        return;
      }

      const items = (invoiceItemsByInvoice.get(a.invoice_id) || []).filter(
        (it: any) => it.client_service_id
      );
      if (items.length === 0) return;

      const uniqueServiceIds = Array.from(new Set(items.map((it: any) => it.client_service_id)));
      if (uniqueServiceIds.length === 1) {
        const sid = uniqueServiceIds[0] as string;
        paidByServiceId[sid] = (paidByServiceId[sid] || 0) + amt;
      } else {
        const totalItemsVal = items.reduce((sum: number, it: any) => sum + (Number(it.total) || 0), 0);
        items.forEach((it: any) => {
          const share = totalItemsVal > 0 ? (Number(it.total) || 0) / totalItemsVal : 1 / items.length;
          paidByServiceId[it.client_service_id] =
            (paidByServiceId[it.client_service_id] || 0) + amt * share;
        });
      }
    });

    const vendorPaidByAssignment = new Map<string, number>();
    rawVendorPayments.forEach((vp: any) => {
      if (!vp.service_vendor_id) return;
      vendorPaidByAssignment.set(
        vp.service_vendor_id,
        (vendorPaidByAssignment.get(vp.service_vendor_id) || 0) + (Number(vp.amount) || 0)
      );
    });

    const vendorCostByServiceId: Record<string, number> = {};
    rawServiceVendors.forEach((sv: any) => {
      if (!sv.client_service_id) return;
      const cost = Math.max(Number(sv.agreed_cost) || 0, vendorPaidByAssignment.get(sv.id) || 0);
      vendorCostByServiceId[sv.client_service_id] =
        (vendorCostByServiceId[sv.client_service_id] || 0) + cost;
    });

    const serviceProfitability: ServiceProfitabilityItem[] = visibleServices
      .filter((s: any) => s.service_status !== "Cancelled")
      .map((s: any) => {
        const cl = clientMap.get(s.client_id);
        const invoicedAmount = Math.round(invoicedByServiceId[s.id] || 0);
        const paidTillNow = Math.round(paidByServiceId[s.id] || 0);
        const vendorPayment = Math.round(vendorCostByServiceId[s.id] || 0);
        // Common 18% GST extracted from GST-inclusive invoiced total
        const gstAmount = invoicedAmount > 0 ? Math.round((invoicedAmount * 18) / 118) : 0;
        // Common 24% Tax on net pre-tax earnings after GST & Vendor Payment
        const netBeforeTax = Math.max(0, invoicedAmount - gstAmount - vendorPayment);
        const taxAmount = Math.round(netBeforeTax * 0.24);
        const companyProfit = Math.round(invoicedAmount - gstAmount - taxAmount - vendorPayment);
        const profitMargin =
          invoicedAmount > 0 ? Math.round((companyProfit / invoicedAmount) * 1000) / 10 : 0;

        return {
          id: s.id,
          clientId: s.client_id,
          clientName: cl?.company_name || "Client",
          serviceName: s.service_name || "Service",
          invoicedAmount,
          gstAmount,
          taxAmount,
          vendorPayment,
          companyProfit,
          paidTillNow,
          profitMargin,
        };
      })
      .sort((a: ServiceProfitabilityItem, b: ServiceProfitabilityItem) => {
        if (b.invoicedAmount !== a.invoicedAmount) return b.invoicedAmount - a.invoicedAmount;
        if (b.paidTillNow !== a.paidTillNow) return b.paidTillNow - a.paidTillNow;
        return a.clientName.localeCompare(b.clientName);
      });

    // Insights Summary (Key Problem Areas, Monthly Company Benefit Trend, Top 10 Services by Client Demand)
    const problemOverdueInvoicesCount = dateFilteredInvoices.filter(
      (inv: any) => computeOverdueBalance(inv) > 0.01
    ).length;
    const overdueRenewalsCount = computedRenewals.filter(
      (r: any) => r.status === "Overdue"
    ).length;
    const delayedServicesCount = serviceStatusSummary.delayed;
    const unresolvedClientFuCount = dateFilteredClientFollowups.filter((cf: any) => {
      const st = (cf.status || "").toLowerCase();
      if (st === "completed" || st === "cancelled") return false;
      const d = cf.due_date ? String(cf.due_date).split("T")[0] : "";
      return Boolean(d && d <= todayStr);
    }).length;
    const unresolvedLeadFuCount = parsedAllVisibleFollowups.filter((f: any) => {
      if (f.converted_client_id) return false;
      const st = (f.status || "").toLowerCase();
      if (st === "completed" || st === "cancelled" || st === "converted to client" || st === "lost") {
        return false;
      }
      if (!f.hasActivityLogged && st === "pending") return false;
      const d = f.due_date ? String(f.due_date).split("T")[0] : "";
      return Boolean(d && d <= todayStr);
    }).length;

    const benefitBuckets: Record<
      string,
      { sales: number; vendorCost: number; serviceIdsSeen: Set<string> }
    > = {};
    for (let i = 4; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      benefitBuckets[key] = { sales: 0, vendorCost: 0, serviceIdsSeen: new Set() };
    }

    visibleIssuedInvoices.forEach((inv: any) => {
      const d = parseDateSafe(inv.issue_date || inv.created_at);
      if (!d) return;
      const key = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
      if (!benefitBuckets[key]) return;
      benefitBuckets[key].sales += Number(inv.total_amount) || 0;
      const items = invoiceItemsByInvoice.get(inv.id) || [];
      items.forEach((it: any) => {
        if (it.client_service_id && !benefitBuckets[key].serviceIdsSeen.has(it.client_service_id)) {
          benefitBuckets[key].serviceIdsSeen.add(it.client_service_id);
          benefitBuckets[key].vendorCost += vendorCostByServiceId[it.client_service_id] || 0;
        }
      });
    });

    const monthlyBenefitTrend: MonthlyBenefitPoint[] = Object.entries(benefitBuckets).map(
      ([month, val]) => {
        const sales = Math.round(val.sales);
        const gst = sales > 0 ? Math.round((sales * 18) / 118) : 0;
        const net = Math.max(0, sales - gst - Math.round(val.vendorCost));
        const tax = Math.round(net * 0.24);
        const benefit = Math.max(0, Math.round(sales - gst - tax - val.vendorCost));
        return { month, sales, benefit };
      }
    );

    const demandByServiceMap = new Map<
      string,
      { clients: Set<string>; revenue: number; profit: number }
    >();
    serviceProfitability.forEach((sp) => {
      const entry = demandByServiceMap.get(sp.serviceName) || {
        clients: new Set<string>(),
        revenue: 0,
        profit: 0,
      };
      entry.clients.add(sp.clientId);
      entry.revenue += sp.invoicedAmount;
      entry.profit += sp.companyProfit;
      demandByServiceMap.set(sp.serviceName, entry);
    });
    const totalDemandSales = Array.from(demandByServiceMap.values()).reduce(
      (sum, v) => sum + v.revenue,
      0
    );
    const totalDemandProfit = Array.from(demandByServiceMap.values()).reduce(
      (sum, v) => sum + Math.max(0, v.profit),
      0
    );
    const allDemandItems: TopServiceDemandItem[] = Array.from(demandByServiceMap.entries()).map(
      ([serviceName, val]) => ({
        serviceName,
        clientsCount: val.clients.size,
        revenue: Math.round(val.revenue),
        profit: Math.round(val.profit),
        pctOfSales:
          totalDemandSales > 0 ? Math.round((val.revenue / totalDemandSales) * 1000) / 10 : 0,
        pctOfProfit:
          totalDemandProfit > 0
            ? Math.round((Math.max(0, val.profit) / totalDemandProfit) * 1000) / 10
            : 0,
      })
    );
    const topServicesByDemand = [...allDemandItems]
      .sort((a, b) => b.revenue - a.revenue || b.clientsCount - a.clientsCount)
      .slice(0, 10);
    const topServicesByProfit = [...allDemandItems]
      .sort((a, b) => b.profit - a.profit || b.clientsCount - a.clientsCount)
      .slice(0, 10);

    const insightsSummary: ReportInsightsSummary = {
      problemAreas: {
        overdueInvoicesCount: problemOverdueInvoicesCount,
        overdueInvoicesAmount: overviewKpis.overdueAmount,
        overdueRenewalsCount,
        delayedServicesCount,
        unresolvedFollowupsCount: unresolvedClientFuCount + unresolvedLeadFuCount,
      },
      monthlyBenefitTrend,
      topServicesByDemand,
      topServicesByProfit,
    };

    return {
      isAuthorized: true,
      currentUserRole,
      currentUserName,
      currentUserId,
      kpis,
      overviewKpis,
      revenueOverviewPoints,
      sixMonthTrend,
      invoiceStatus,
      conversionFunnel,
      prospectStatusBreakdown,
      serviceList,
      serviceStatusTrend,
      serviceStatusSummary,
      salespeopleList,
      monthlyRevenue,
      salespersonPerformance,
      serviceBreakdown,
      clientGrowth,
      clientList,
      paymentList,
      invoiceList,
      renewalList: computedRenewals,
      clientFollowupsList,
      leadFollowupsList,
      serviceProfitability,
      insightsSummary,
      followupReport,
    };
  } catch (error) {
    console.error("Error in fetchComprehensiveReportsAction:", error);
    return getEmptyReportData(true, "admin", "CEO", "");
  }
}
