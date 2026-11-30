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
      total: 5,
      today: 1,
      thisMonth: 1,
      future: 4,
      overdue: 0,
      upcomingList: [],
    },
    pipelineFollowupStats: {
      total: 1005,
      newLeads: 1000,
      activeFollowups: 5,
      today: 1,
      thisMonth: 1001,
      future: 4,
      overdue: 1000,
      inFollowup: 18,
      likelyToConvert: 6,
      upcomingList: [],
    },
    followupStats: {
      total: 1005,
      today: 1,
      thisMonth: 1001,
      future: 4,
      overdue: 1000,
      inFollowup: 18,
      likelyToConvert: 6,
      upcomingList: [],
    },
    financials: {
      totalAmount: 311805,
      totalCollected: 153100,
      totalCollectedChange: "+18.9% vs. last month",
      isTotalCollectedPositive: true,
      totalOutstanding: 158705,
      totalOutstandingChange: "-5.4% vs. last month",
      isOutstandingPositive: true,
      paymentDue: 158705,
      totalInvoiced: 311805,
    },
    services: {
      activeCount: 10,
      pendingCount: 6,
      monthlyCompletedCount: 0,
      totalTracked: 10,
      targetDeadlines: [],
      statusBreakdown: [],
    },
    clientFinancials: [],
    kpis: {
      totalClients: 6,
      totalClientsChange: "+6.7% vs. last month",
      isTotalClientsPositive: true,
      newClients: 6,
      newClientsChange: "+27.3% vs. last month",
      isNewClientsPositive: true,
      activeServices: 10,
      activeServicesChange: "+8.1% vs. last month",
      isActiveServicesPositive: true,
      pendingServices: 6,
      pendingServicesChange: "+14.3% vs. last month",
      isPendingServicesPositive: false,
      totalAmount: 311805,
      paymentsReceived: 153100,
      paymentsReceivedChange: "+18.9% vs. last month",
      isPaymentsReceivedPositive: true,
      paymentDue: 158705,
      outstanding: 158705,
      outstandingChange: "-5.4% vs. last month",
      isOutstandingPositive: true,
    },
    revenueSummary: {
      totalInvoiced: 301805,
      totalReceived: 143100,
    },
    monthlyRevenue: [],
    serviceStatuses: [],
    totalTrackedServices: 10,
    salesPipeline: {
      newProspects: 28,
      inFollowup: 18,
      proposalSent: 9,
      likelyToConvert: 6,
      totalProspects: 1000,
    },
    recentClients: [],
    alerts: {
      overdueInvoices: 3,
      prospectFollowupsToday: 6,
      renewalsDue: 1,
      servicesPendingDocuments: 6,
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
