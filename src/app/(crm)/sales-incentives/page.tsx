import { redirect } from "next/navigation";
import { fetchDashboardDataAction } from "@/app/actions/dashboard";
import { SalespersonPerformanceSection } from "@/components/dashboard/SalespersonPerformanceSection";
import { Award } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SalesIncentivesPage() {
  let dashboardData;
  try {
    dashboardData = await fetchDashboardDataAction("This Month");
  } catch {
    redirect("/login");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center shrink-0">
            <Award size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-[#1B3260] tracking-tight">
              Sales Incentives
            </h1>
            <p className="text-xs text-slate-500">
              {dashboardData.currentUserRole === "admin"
                ? "Manage salesperson completed service incentive percentages and track individual payouts."
                : "Your completed service incentives, payout amounts, and performance trends."}
            </p>
          </div>
        </div>
      </div>

      <SalespersonPerformanceSection
        insights={dashboardData.salespersonInsights || []}
        userRole={dashboardData.currentUserRole}
      />
    </div>
  );
}
