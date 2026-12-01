"use client";

import { useState, useMemo } from "react";
import {
  Users,
  CloudDownload,
  Calendar,
  CreditCard,
  RefreshCw,
  Download,
} from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";
import {
  PdfCol,
  createLandscapePdf,
  drawPdfBanner,
  drawPdfTable,
  finalizePdf,
} from "@/lib/reports/pdf-table";
import {
  ClientReportItem,
  MonthlyRevenueData,
  FollowupReportData,
  PaymentReportItem,
  InvoiceReportItem,
  RenewalReportItem,
  ClientFollowupReportItem,
  LeadFollowupReportItem,
  ServiceRecordItem,
} from "@/app/actions/reports";

interface ReportsBottomSectionsProps {
  clientList?: ClientReportItem[];
  paymentList?: PaymentReportItem[];
  invoiceList?: InvoiceReportItem[];
  renewalList?: RenewalReportItem[];
  serviceList?: ServiceRecordItem[];
  clientFollowupsList?: ClientFollowupReportItem[];
  leadFollowupsList?: LeadFollowupReportItem[];
  monthlyRevenue?: MonthlyRevenueData[];
  followupReport?: FollowupReportData;
}

export function ReportsBottomSections({
  clientList = [],
  paymentList = [],
  invoiceList = [],
  renewalList = [],
  serviceList = [],
  clientFollowupsList = [],
  leadFollowupsList = [],
  monthlyRevenue = [],
  followupReport,
}: ReportsBottomSectionsProps) {
  const { success: toastSuccess } = useToast();

  // Dynamic month options anchored to real CRM dates + All Months
  const monthOptions = useMemo(() => {
    const now = new Date();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const opts: { label: string; ym: string | null }[] = [
      { label: `All Months (${now.getFullYear()})`, ym: null },
    ];
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mName = monthNames[d.getMonth()];
      const y = d.getFullYear();
      const ym = `${y}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const prefix = i === 0 ? "This Month " : i === 1 ? "Last Month " : "";
      opts.push({
        label: prefix ? `${prefix}(${mName} ${y})` : `${mName} ${y}`,
        ym,
      });
    }
    return opts;
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0].label);
  const [downloadingType, setDownloadingType] = useState<string | null>(null);

  const selectedYm = useMemo(() => {
    return monthOptions.find((o) => o.label === selectedMonth)?.ym || null;
  }, [monthOptions, selectedMonth]);

  // Functional PDF Generator using jsPDF with full CRM tables in Landscape A4
  const handleDownloadPdf = (type: "clients" | "followups" | "payments" | "renewals") => {
    setDownloadingType(type);

    try {
      const doc = createLandscapePdf();
      const titleMap = {
        clients: "Monthly Clients Complete Master Report",
        followups: "Monthly Follow-ups & Overall Leads Report",
        payments: "Monthly Payments & Full Billing Credentials Report",
        renewals: "Monthly Services & Renewals Complete Report",
      };

      const reportTitle = titleMap[type];
      const filterByYm = (dateStr?: string) =>
        !selectedYm || Boolean(dateStr && dateStr.startsWith(selectedYm));

      drawPdfBanner(doc, reportTitle, selectedMonth);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);

      let y = 32;

      if (type === "clients") {
        const list = clientList.filter((c) => filterByYm(c.onboardingDate || c.createdAt));
        const totalContract = list.reduce((s, c) => s + (c.contractValue || 0), 0);
        const totalInvoiced = list.reduce((s, c) => s + (c.totalInvoiced || 0), 0);
        const totalCollected = list.reduce((s, c) => s + (c.totalReceived || 0), 0);
        const totalDue = list.reduce((s, c) => s + (c.balanceDue || 0), 0);

        doc.text(
          `Total Client Accounts: ${list.length}   |   Contract: Rs. ${totalContract.toLocaleString("en-IN")}   |   Invoiced: Rs. ${totalInvoiced.toLocaleString("en-IN")}   |   Received: Rs. ${totalCollected.toLocaleString("en-IN")}   |   Due: Rs. ${totalDue.toLocaleString("en-IN")}`,
          10,
          y
        );
        y += 6;

        const clientCols: PdfCol[] = [
          { header: "#", width: 8, align: "center" },
          { header: "Code & Company", width: 42 },
          { header: "Contact Details", width: 50 },
          { header: "Location & Tax IDs", width: 48 },
          { header: "Salesperson & Dates", width: 32 },
          { header: "Services Assigned", width: 42 },
          { header: "Financials (Rs.)", width: 32, align: "right" },
          { header: "Payment Status", width: 23, align: "center" },
        ];

        const clientRows = list.map((c, idx) => {
          const companyCell = [
            c.clientCode || "—",
            c.companyName || "Client",
            c.companyType || "",
          ]
            .filter(Boolean)
            .join("\n");

          const contactCell = [
            c.contactPerson ? `${c.contactPerson}${c.designation ? ` (${c.designation})` : ""}` : "",
            c.phone ? `Ph: ${c.phone}` : "",
            c.alternatePhone ? `Alt: ${c.alternatePhone}` : "",
            c.email ? `Em: ${c.email}` : "",
            c.website ? `Web: ${c.website}` : "",
          ]
            .filter(Boolean)
            .join("\n");

          const cityLine = [c.city, c.state].filter(Boolean).join(", ");
          const cityPin = [cityLine, c.pincode].filter(Boolean).join(" - ");
          const taxLine = [
            c.gstNumber ? `GST: ${c.gstNumber}` : "",
            c.panNumber ? `PAN: ${c.panNumber}` : "",
          ]
            .filter(Boolean)
            .join(" | ");
          const locationCell = [c.address || "", cityPin, taxLine].filter(Boolean).join("\n");

          const repCell = [
            c.assignedRep || "Unassigned",
            `Onb: ${c.onboardingDate || c.createdAt || "—"}`,
            `Acc: ${c.status || "Active"}`,
          ].join("\n");

          const servicesCell =
            c.serviceNames && c.serviceNames.length > 0
              ? `(${c.servicesCount}) ${c.serviceNames.join(", ")}`
              : `${c.servicesCount} services`;

          const finCell = [
            `C: Rs.${(c.contractValue || 0).toLocaleString("en-IN")}`,
            `I: Rs.${(c.totalInvoiced || 0).toLocaleString("en-IN")}`,
            `R: Rs.${(c.totalReceived || 0).toLocaleString("en-IN")}`,
            `D: Rs.${(c.balanceDue || 0).toLocaleString("en-IN")}`,
          ].join("\n");

          const payStatusCell =
            c.paymentStatus ||
            (c.balanceDue <= 0.01
              ? "Paid in full"
              : c.totalReceived > 0
              ? "Partially Paid"
              : "Payment Due");

          return [
            String(idx + 1),
            companyCell,
            contactCell,
            locationCell,
            repCell,
            servicesCell,
            finCell,
            payStatusCell,
          ];
        });

        drawPdfTable(
          doc,
          y,
          `Registered Clients Master Table (${list.length} Accounts)`,
          clientCols,
          clientRows,
          reportTitle,
          selectedMonth,
          "No client accounts recorded for the selected period."
        );
      } else if (type === "followups") {
        const leadsFiltered = leadFollowupsList.filter(
          (f) => filterByYm(f.dueDate) || filterByYm(f.createdAt)
        );
        const cfFiltered = clientFollowupsList.filter(
          (cf) => filterByYm(cf.dueDate) || filterByYm(cf.createdAt)
        );

        doc.text(
          `Overall Leads: ${leadsFiltered.length.toLocaleString("en-IN")}   |   Client Account Follow-ups: ${cfFiltered.length}   |   Active Follow-ups: ${followupReport?.activeFollowups ?? 0}   |   Completed: ${followupReport?.completed ?? 0}`,
          10,
          y
        );
        y += 6;

        // 1. Overall Leads from Follow-ups Page
        const leadCols: PdfCol[] = [
          { header: "#", width: 11, align: "center" },
          { header: "Lead / Company & City", width: 52 },
          { header: "Contact Details", width: 46 },
          { header: "Service & Task", width: 42 },
          { header: "Type / Priority", width: 25 },
          { header: "Due / Last Follow-up", width: 33 },
          { header: "Assigned To", width: 26 },
          { header: "Notes", width: 22 },
          { header: "Status", width: 20, align: "center" },
        ];

        const leadRows = leadsFiltered.map((f, idx) => [
          String(idx + 1),
          [f.companyName, f.cityState].filter(Boolean).join("\n"),
          [f.contactPerson, f.phone, f.email].filter(Boolean).join("\n"),
          [f.serviceInterested, f.title].filter(Boolean).join("\n"),
          `${f.followUpType}\n${f.priority}`,
          `Due: ${f.dueDate || "—"}\nLast: ${f.lastFollowUp}`,
          f.assignedTo || "Unassigned",
          f.notes || "—",
          f.status || "Pending",
        ]);

        y = drawPdfTable(
          doc,
          y,
          `1. Overall Leads Directory (${leadsFiltered.length.toLocaleString("en-IN")} Records)`,
          leadCols,
          leadRows,
          reportTitle,
          selectedMonth,
          "No leads recorded for the selected period."
        );

        // 2. Client Account Follow-ups
        const cfCols: PdfCol[] = [
          { header: "#", width: 10, align: "center" },
          { header: "Client", width: 44 },
          { header: "Contact Person", width: 34 },
          { header: "Task / Purpose", width: 52 },
          { header: "Channel", width: 22 },
          { header: "Assigned To", width: 32 },
          { header: "Due Date", width: 25 },
          { header: "Notes", width: 36 },
          { header: "Status", width: 22, align: "center" },
        ];

        const cfRows = cfFiltered.map((cf, idx) => [
          String(idx + 1),
          cf.companyName || "Client",
          cf.contactPerson || "—",
          cf.title || "Follow-up",
          cf.followUpType || "Call",
          cf.assignedTo || "Team",
          cf.dueDate || "—",
          cf.notes || "—",
          cf.status || "Pending",
        ]);

        y = drawPdfTable(
          doc,
          y,
          `2. Client Account Follow-ups (${cfFiltered.length})`,
          cfCols,
          cfRows,
          reportTitle,
          selectedMonth,
          "No client account follow-ups in this period."
        );

        // 3. Communication Channel Summary
        const chCols: PdfCol[] = [
          { header: "#", width: 15, align: "center" },
          { header: "Communication Channel", width: 132 },
          { header: "Tasks Tracked", width: 65, align: "right" },
          { header: "Pipeline Share (%)", width: 65, align: "right" },
        ];
        const chRows = (followupReport?.byType || []).map((ch, i) => [
          String(i + 1),
          ch.type,
          `${ch.count.toLocaleString("en-IN")} tasks`,
          `${ch.pct}%`,
        ]);

        drawPdfTable(
          doc,
          y,
          "3. Communication Channel Distribution",
          chCols,
          chRows,
          reportTitle,
          selectedMonth,
          "No channel activity data recorded."
        );
      } else if (type === "payments") {
        const list = paymentList.filter((p) => filterByYm(p.paymentDate));
        const invFiltered = invoiceList.filter((inv) => filterByYm(inv.issueDate));
        const totalPaid = list.reduce((s, p) => s + (p.amount || 0), 0);
        const totalInvAmt = invFiltered.reduce((s, inv) => s + (inv.totalAmount || 0), 0);
        const totalInvBal = invFiltered.reduce((s, inv) => s + (inv.balanceDue || 0), 0);

        doc.text(
          `Verified Payment Receipts: ${list.length} (Rs. ${totalPaid.toLocaleString("en-IN")})   |   Invoices: ${invFiltered.length} (Invoiced Rs. ${totalInvAmt.toLocaleString("en-IN")} / Due Rs. ${totalInvBal.toLocaleString("en-IN")})`,
          10,
          y
        );
        y += 6;

        // 1. Payments Full Credentials Table
        const pmtCols: PdfCol[] = [
          { header: "#", width: 9, align: "center" },
          { header: "Client & Code", width: 44 },
          { header: "Payment Date", width: 24 },
          { header: "Amount", width: 26, align: "right" },
          { header: "Payment Method", width: 32 },
          { header: "Transaction Ref", width: 32 },
          { header: "Allocated Invoices", width: 36 },
          { header: "Recorded / Verified By", width: 36 },
          { header: "Notes", width: 20 },
          { header: "Status", width: 18, align: "center" },
        ];

        const pmtRows = list.map((p, i) => [
          String(i + 1),
          `${p.companyName || "Client"}\n${p.clientCode || "—"}`,
          p.paymentDate || "—",
          `Rs. ${(p.amount || 0).toLocaleString("en-IN")}`,
          p.paymentMethod || "Bank Transfer",
          p.transactionRef || "—",
          p.allocatedInvoices || "On Account",
          `Rec: ${p.recordedBy || "—"}\nVer: ${p.verifiedBy || "—"}`,
          p.notes || "—",
          p.status || "Verified",
        ]);

        y = drawPdfTable(
          doc,
          y,
          `1. Payment Receipts & Full Credentials (${list.length} Receipts)`,
          pmtCols,
          pmtRows,
          reportTitle,
          selectedMonth,
          "No verified payment receipts recorded for the selected period."
        );

        // 2. Invoice Ledger Table
        const invCols: PdfCol[] = [
          { header: "#", width: 10, align: "center" },
          { header: "Invoice #", width: 34 },
          { header: "Client & Code", width: 58 },
          { header: "Issue Date", width: 26 },
          { header: "Due Date", width: 26 },
          { header: "Total Amount", width: 32, align: "right" },
          { header: "Amount Paid", width: 32, align: "right" },
          { header: "Balance Due", width: 32, align: "right" },
          { header: "Status", width: 27, align: "center" },
        ];

        const invRows = invFiltered.map((inv, idx) => [
          String(idx + 1),
          inv.invoiceNumber,
          `${inv.companyName} (${inv.clientCode})`,
          inv.issueDate || "—",
          inv.dueDate || "—",
          `Rs. ${inv.totalAmount.toLocaleString("en-IN")}`,
          `Rs. ${inv.amountPaid.toLocaleString("en-IN")}`,
          `Rs. ${inv.balanceDue.toLocaleString("en-IN")}`,
          inv.status,
        ]);

        y = drawPdfTable(
          doc,
          y,
          `2. Invoices & Dues Schedule (${invFiltered.length} Invoices)`,
          invCols,
          invRows,
          reportTitle,
          selectedMonth,
          "No invoices recorded for the selected period."
        );

        // 3. Monthly Billing Summary
        if (monthlyRevenue.length > 0) {
          const mbCols: PdfCol[] = [
            { header: "#", width: 15, align: "center" },
            { header: "Billing Month", width: 67 },
            { header: "Total Invoiced", width: 52, align: "right" },
            { header: "Payment Received", width: 52, align: "right" },
            { header: "Balance Due", width: 52, align: "right" },
            { header: "Collection Rate", width: 39, align: "right" },
          ];
          const mbRows = monthlyRevenue.map((m, idx) => [
            String(idx + 1),
            m.month,
            `Rs. ${m.invoiced.toLocaleString("en-IN")}`,
            `Rs. ${m.received.toLocaleString("en-IN")}`,
            `Rs. ${m.paymentDue.toLocaleString("en-IN")}`,
            `${m.collectionRate}%`,
          ]);
          drawPdfTable(
            doc,
            y,
            "3. Monthly Collection & Billing Summary",
            mbCols,
            mbRows,
            reportTitle,
            selectedMonth,
            "No billing summary data."
          );
        }
      } else {
        // Renewals & Services combined complete report
        const svcsFiltered = serviceList.filter(
          (s) => filterByYm(s.startDate) || filterByYm(s.dueDate)
        );
        const rensFiltered = renewalList.filter((r) =>
          filterByYm(r.renewalDate || r.createdAt)
        );
        const totalSvcVal = svcsFiltered.reduce((s, item) => s + (item.totalAmount || 0), 0);
        const totalRenVal = rensFiltered.reduce((s, r) => s + (r.renewalAmount || 0), 0);

        doc.text(
          `Services: ${svcsFiltered.length} (Total Value: Rs. ${totalSvcVal.toLocaleString("en-IN")})   |   Renewals: ${rensFiltered.length} (Total Value: Rs. ${totalRenVal.toLocaleString("en-IN")})`,
          10,
          y
        );
        y += 6;

        // Table 1: Services Fulfillment & Billing Details
        const svcCols: PdfCol[] = [
          { header: "#", width: 10, align: "center" },
          { header: "Client / Company", width: 52 },
          { header: "Service Name", width: 54 },
          { header: "Category", width: 40 },
          { header: "Assigned Rep", width: 34 },
          { header: "Start Date", width: 24 },
          { header: "Due Date", width: 24 },
          { header: "Amount", width: 21, align: "right" },
          { header: "Status", width: 18, align: "center" },
        ];

        const svcRows = svcsFiltered.map((s, idx) => [
          String(idx + 1),
          s.companyName || "Client",
          s.serviceName || "Service",
          s.category || "General",
          s.assignedRep || "Unassigned",
          s.startDate || "—",
          s.dueDate || "—",
          `Rs. ${(s.totalAmount || 0).toLocaleString("en-IN")}`,
          s.status,
        ]);

        y = drawPdfTable(
          doc,
          y,
          `1. Client Services Fulfillment & Delivery (${svcsFiltered.length} Services)`,
          svcCols,
          svcRows,
          reportTitle,
          selectedMonth,
          "No services scheduled in this period."
        );

        // Table 2: Service Renewals Schedule
        const renCols: PdfCol[] = [
          { header: "#", width: 10, align: "center" },
          { header: "Client & Code", width: 44 },
          { header: "Service Package", width: 48 },
          { header: "Category", width: 32 },
          { header: "Salesperson", width: 30 },
          { header: "Renewal Date", width: 24 },
          { header: "Amount", width: 25, align: "right" },
          { header: "Cycle Status", width: 22, align: "center" },
          { header: "Renewal Status", width: 22, align: "center" },
          { header: "Payment Status", width: 20, align: "center" },
        ];

        const renRows = rensFiltered.map((r, i) => [
          String(i + 1),
          `${r.companyName || "Client"}\n${r.clientCode || "—"}`,
          r.serviceName || "Service",
          r.serviceCategory || "General",
          r.salesperson || "Unassigned",
          r.renewalDate || "—",
          `Rs. ${(r.renewalAmount || 0).toLocaleString("en-IN")}`,
          r.status || "Pending",
          r.renewalStatus || "Pending",
          r.paymentStatus || "Unpaid",
        ]);

        drawPdfTable(
          doc,
          y,
          `2. Service Renewals Schedule (${rensFiltered.length} Renewals)`,
          renCols,
          renRows,
          reportTitle,
          selectedMonth,
          "No renewal records scheduled for the selected period."
        );
      }

      finalizePdf(
        doc,
        `brand360s_${type}_report_${selectedMonth.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.pdf`
      );
      toastSuccess("Report PDF Downloaded", `${reportTitle} successfully exported.`);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setDownloadingType(null);
    }
  };

  return (
    <div className="space-y-3 pt-2">
      {/* Header matching Records Download section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-[#1B3260] tracking-tight">
            Records
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Access and manage your CRM records with ease.
          </p>
        </div>

        {/* Month selector dropdown */}
        <div className="relative inline-flex items-center self-start sm:self-auto">
          <div className="absolute left-3 text-slate-500 pointer-events-none">
            <Calendar size={14} />
          </div>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="pl-8 pr-7 py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#0481A2] appearance-none"
          >
            {monthOptions.map((opt) => (
              <option key={opt.label} value={opt.label}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute right-2.5 text-slate-400 pointer-events-none text-[10px]">
            ▼
          </div>
        </div>
      </div>

      {/* Banner with Promo Callout and 4 Download Cards (Unchanged Layout) */}
      <div className="bg-gradient-to-r from-sky-50/90 via-sky-50/50 to-indigo-50/40 border border-sky-100 rounded-2xl p-4 sm:p-5 shadow-2xs">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 items-stretch">
          {/* Promo / Callout Card on the left */}
          <div className="flex flex-col justify-between p-3.5 bg-white/70 rounded-xl border border-sky-100/90">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-lg bg-[#0481A2] text-white flex items-center justify-center shrink-0">
                  <CloudDownload size={15} />
                </div>
                <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm tracking-tight leading-snug">
                  Download Monthly Reports
                </h4>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Get detailed monthly records for better insights and planning.
              </p>
            </div>

            <div className="mt-3 flex items-center justify-center py-1">
              <div className="w-16 h-12 bg-sky-100/70 rounded-lg border border-sky-200 flex items-center justify-center relative">
                <div className="flex items-end gap-1 h-6">
                  <span className="w-1.5 h-3 bg-[#0481A2] rounded-t-xs" />
                  <span className="w-1.5 h-5 bg-[#0481A2] rounded-t-xs" />
                  <span className="w-1.5 h-4 bg-[#0481A2] rounded-t-xs" />
                </div>
                <div className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#0481A2] text-white flex items-center justify-center shadow-xs">
                  <Download size={10} />
                </div>
              </div>
            </div>
          </div>

          {/* Card 1: Monthly Clients */}
          <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs flex flex-col justify-between text-center group hover:shadow-xs transition-all">
            <div className="flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <Users size={16} />
              </div>
              <h4 className="font-bold text-slate-900 text-xs">Monthly Clients</h4>
              <p className="text-[10.5px] text-slate-400 mt-0.5">Client details for the month</p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadPdf("clients")}
              disabled={downloadingType === "clients"}
              className="mt-3 w-full py-1.5 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Download size={12} />
              <span>Download PDF</span>
              <span className="text-[10px]">▼</span>
            </button>
          </div>

          {/* Card 2: Monthly Follow-ups */}
          <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs flex flex-col justify-between text-center group hover:shadow-xs transition-all">
            <div className="flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <Calendar size={16} />
              </div>
              <h4 className="font-bold text-slate-900 text-xs">Monthly Follow-ups</h4>
              <p className="text-[10.5px] text-slate-400 mt-0.5">Follow-up activities</p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadPdf("followups")}
              disabled={downloadingType === "followups"}
              className="mt-3 w-full py-1.5 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Download size={12} />
              <span>Download PDF</span>
              <span className="text-[10px]">▼</span>
            </button>
          </div>

          {/* Card 3: Monthly Payments */}
          <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs flex flex-col justify-between text-center group hover:shadow-xs transition-all">
            <div className="flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <CreditCard size={16} />
              </div>
              <h4 className="font-bold text-slate-900 text-xs">Monthly Payments</h4>
              <p className="text-[10.5px] text-slate-400 mt-0.5">Payment records</p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadPdf("payments")}
              disabled={downloadingType === "payments"}
              className="mt-3 w-full py-1.5 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Download size={12} />
              <span>Download PDF</span>
              <span className="text-[10px]">▼</span>
            </button>
          </div>

          {/* Card 4: Monthly Renewals */}
          <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs flex flex-col justify-between text-center group hover:shadow-xs transition-all">
            <div className="flex flex-col items-center">
              <div className="w-9 h-9 rounded-full bg-sky-50 text-[#0481A2] border border-sky-100 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <RefreshCw size={16} />
              </div>
              <h4 className="font-bold text-slate-900 text-xs">Monthly Renewals</h4>
              <p className="text-[10.5px] text-slate-400 mt-0.5">Renewals completed</p>
            </div>
            <button
              type="button"
              onClick={() => handleDownloadPdf("renewals")}
              disabled={downloadingType === "renewals"}
              className="mt-3 w-full py-1.5 px-3 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Download size={12} />
              <span>Download PDF</span>
              <span className="text-[10px]">▼</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
