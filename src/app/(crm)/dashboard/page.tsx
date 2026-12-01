import { getCurrentUserProfileAction } from "@/app/actions/profile";
import { fetchDashboardDataAction, DashboardData } from "@/app/actions/dashboard";
import { DashboardClientView } from "@/components/dashboard/DashboardClientView";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [profile, initialData] = await Promise.all([
    getCurrentUserProfileAction().catch(() => null),
    fetchDashboardDataAction("This Month").catch((err) => {
      console.error("Error loading dashboard data in DashboardPage:", err);
      return null;
    }),
  ]);

  const userName = profile?.full_name || (profile?.role === "admin" ? "CEO" : profile?.email?.split("@")[0] || "CEO");
  const userRole = profile?.role === "admin" ? "Administrator" : "Employee";

  // Safe fallback matching exact structure if server fetch encountered an error
  const safeData: DashboardData = initialData || {
    period: "This Month" as const,
    dateRange: { start: "", end: "", prevStart: "", prevEnd: "" },
    currentUserRole: profile?.role === "admin" ? "admin" : "employee",
    currentUserId: profile?.id || "",
    currentUserName: userName,
    clientFollowupStats: {
      total: 0,
      today: 0,
      thisMonth: 0,
      future: 0,
      overdue: 0,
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
      totalCollectedChange: null,
      isTotalCollectedPositive: true,
      totalOutstanding: 0,
      totalOutstandingChange: null,
      isOutstandingPositive: true,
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
      totalClientsChange: null,
      isTotalClientsPositive: true,
      newClients: 0,
      newClientsChange: null,
      isNewClientsPositive: true,
      activeServices: 0,
      activeServicesChange: null,
      isActiveServicesPositive: true,
      pendingServices: 0,
      pendingServicesChange: null,
      isPendingServicesPositive: false,
      totalAmount: 0,
      paymentsReceived: 0,
      paymentsReceivedChange: null,
      isPaymentsReceivedPositive: true,
      paymentDue: 0,
      outstanding: 0,
      outstandingChange: null,
      isOutstandingPositive: true,
    },
    revenueSummary: {
      totalInvoiced: 0,
      totalReceived: 0,
    },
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
    alerts: {
      overdueInvoices: 0,
      prospectFollowupsToday: 0,
      renewalsDue: 0,
      servicesPendingDocuments: 0,
    },
  };

  return (
    <DashboardClientView 
      initialData={safeData}
      userName={userName}
      userRole={userRole}
    />
  );
}
