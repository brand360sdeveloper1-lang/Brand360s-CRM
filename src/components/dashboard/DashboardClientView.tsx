"use client";

import { useState, useTransition } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardKpiRow } from "@/components/dashboard/DashboardKpiRow";
import { FollowupSummaryRow } from "@/components/dashboard/FollowupSummaryRow";
import { ServiceDeadlinesCard } from "@/components/dashboard/ServiceDeadlinesCard";
import { ClientFinancialSummaryCard } from "@/components/dashboard/ClientFinancialSummaryCard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { ServiceStatusChart } from "@/components/dashboard/ServiceStatusChart";
import { SalesPipelineCard } from "@/components/dashboard/SalesPipelineCard";
import { RecentClientsTable } from "@/components/dashboard/RecentClientsTable";
import { TasksAlerts } from "@/components/dashboard/TasksAlerts";
import { DashboardData, DashboardPeriod, fetchDashboardDataAction } from "@/app/actions/dashboard";

interface DashboardClientViewProps {
  initialData: DashboardData;
  userName: string;
  userRole: string;
}

export function DashboardClientView({
  initialData,
  userName,
  userRole,
}: DashboardClientViewProps) {
  const [data, setData] = useState<DashboardData>(initialData);
  const [selectedPeriod, setSelectedPeriod] = useState<DashboardPeriod>(initialData.period || "This Month");
  const [isPending, startTransition] = useTransition();

  const handlePeriodChange = (newPeriod: DashboardPeriod) => {
    setSelectedPeriod(newPeriod);
    startTransition(async () => {
      try {
        const updated = await fetchDashboardDataAction(newPeriod);
        if (updated) {
          setData(updated);
        }
      } catch (err) {
        console.error("Failed to load dashboard data for period:", newPeriod, err);
      }
    });
  };

  return (
    <div
      className={`space-y-4 sm:space-y-5 transition-opacity duration-200 ${
        isPending ? "opacity-75 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* 1. Header with greeting, role, date filter & Add Client CTA */}
      <DashboardHeader
        userName={userName}
        userRole={userRole}
        selectedPeriod={selectedPeriod}
        onPeriodChange={handlePeriodChange}
        isLoading={isPending}
      />

      {/* 2. Top Primary Financial & Service KPIs (Total Clients, Active Services, Monthly Completed, Total Amount, Payment Received, Payment Due) */}
      <DashboardKpiRow
        totalClients={data.kpis.totalClients}
        totalClientsChange={data.kpis.totalClientsChange}
        activeServices={data.services?.activeCount ?? data.kpis.activeServices}
        activeServicesChange={data.kpis.activeServicesChange}
        monthlyCompleted={data.services?.monthlyCompletedCount ?? 0}
        totalAmount={data.financials?.totalAmount ?? data.kpis.totalAmount ?? ((data.financials?.totalCollected ?? 0) + (data.financials?.paymentDue ?? 0))}
        paymentsReceived={data.financials?.totalCollected ?? data.kpis.paymentsReceived}
        paymentsReceivedChange={data.financials?.totalCollectedChange ?? data.kpis.paymentsReceivedChange}
        paymentDue={data.financials?.paymentDue ?? data.financials?.totalOutstanding ?? 0}
      />

      {/* 3. Follow-up Command Center Row (Total Follow-ups from follow-ups page count, Today, Monthly, Future, Overdue) */}
      <FollowupSummaryRow
        total={data.followupStats?.total ?? 0}
        today={data.followupStats?.today ?? 0}
        thisMonth={data.followupStats?.thisMonth ?? 0}
        future={data.followupStats?.future ?? 0}
        overdue={data.followupStats?.overdue ?? 0}
        userRole={userRole}
      />

      {/* 4. Service Target Dates & Milestone Follow-ups (Target Dates, Due Dates, Delivery Deadlines, Monthly Completed) */}
      <ServiceDeadlinesCard
        deadlines={data.services?.targetDeadlines ?? []}
        activeCount={data.services?.activeCount ?? data.kpis.activeServices}
        monthlyCompletedCount={data.services?.monthlyCompletedCount ?? 0}
        userRole={userRole}
      />

      {/* 5. Client Financial Portfolio: Received & Balance Breakdown */}
      <ClientFinancialSummaryCard
        clients={data.clientFinancials ?? []}
        totalAmount={data.financials?.totalAmount ?? data.kpis.totalAmount ?? ((data.financials?.totalCollected ?? 0) + (data.financials?.paymentDue ?? 0))}
        totalCollected={data.financials?.totalCollected ?? data.kpis.paymentsReceived}
        paymentDue={data.financials?.paymentDue ?? data.financials?.totalOutstanding ?? 0}
        totalOutstanding={data.financials?.totalOutstanding ?? data.kpis.outstanding}
        userRole={userRole}
      />

      {/* 6. Revenue Trend, Service Status & Sales Pipeline Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 flex flex-col">
          <RevenueChart
            data={data.monthlyRevenue}
            periodLabel={selectedPeriod}
            totalInvoiced={data.revenueSummary.totalInvoiced}
            totalReceived={data.revenueSummary.totalReceived}
          />
        </div>
        <div className="lg:col-span-4 flex flex-col">
          <ServiceStatusChart
            data={data.serviceStatuses}
            totalTrackedServices={data.totalTrackedServices}
          />
        </div>
        <div className="lg:col-span-3 flex flex-col">
          <SalesPipelineCard data={data.salesPipeline} />
        </div>
      </div>

      {/* 7. Bottom Row: Recent Clients & Tasks / Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
          <RecentClientsTable clients={data.recentClients} />
        </div>
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
          <TasksAlerts
            overdueCount={data.alerts.overdueInvoices}
            followupsTodayCount={data.followupStats?.today ?? data.alerts.prospectFollowupsToday}
            renewalsDueCount={data.alerts.renewalsDue}
            servicesPendingDocsCount={data.services?.pendingCount ?? data.alerts.servicesPendingDocuments}
          />
        </div>
      </div>
    </div>
  );
}
