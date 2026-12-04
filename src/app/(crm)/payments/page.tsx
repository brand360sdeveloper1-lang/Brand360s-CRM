"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { CreditCard, Calendar, Layers } from "lucide-react";
import {
  fetchPaymentsAction,
  fetchPaymentsBundleAction,
  fetchAllInstallmentsAction,
  deleteInstallmentAction,
} from "@/app/actions/payments";
import { useUserProfile } from "@/components/layout/UserProfileContext";
import { fetchOverallFinancialSummaryAction, OverallFinancialSummary } from "@/app/actions/overall-financials";
import { fetchClientsAction } from "@/app/actions/clients";
import { PaymentsHeader } from "@/components/payments/PaymentsHeader";
import { PaymentStatsCards } from "@/components/payments/PaymentStatsCards";
import { PaymentFilters } from "@/components/payments/PaymentFilters";
import Link from "next/link";
import { ArrowUpRight, FileText, ShieldCheck, X } from "lucide-react";
import { verifyPaymentAction } from "@/app/actions/payments";
import { PaymentTransactionsTable } from "@/components/payments/PaymentTransactionsTable";
import { InstallmentSchedulesTable } from "@/components/payments/InstallmentSchedulesTable";
import { InvoiceAllocationsTable } from "@/components/payments/InvoiceAllocationsTable";
import { ClientPagination } from "@/components/clients/ClientPagination";
import { RecordPaymentModal } from "@/components/payments/RecordPaymentModal";
import { CreateInstallmentModal } from "@/components/payments/CreateInstallmentModal";
import { EditInstallmentModal } from "@/components/payments/EditInstallmentModal";
import { AllocatePaymentModal } from "@/components/payments/AllocatePaymentModal";
import { EditPaymentModal } from "@/components/payments/EditPaymentModal";
import { ReversePaymentModal } from "@/components/payments/ReversePaymentModal";
import { PaymentReceiptModal } from "@/components/payments/PaymentReceiptModal";
import { GenerateInstallmentInvoiceModal } from "@/components/payments/GenerateInstallmentInvoiceModal";
import { InstallmentDetailsModal } from "@/components/payments/InstallmentDetailsModal";
import { CancelInstallmentModal } from "@/components/payments/CancelInstallmentModal";
import { InvoicePreviewModal } from "@/components/invoices/InvoicePreviewModal";
import { useToast } from "@/components/common/ToastProvider";
import { ErrorRetryState } from "@/components/common/ErrorRetryState";

export default function PaymentsPage() {
  const [activeTab, setActiveTab] = useState<"transactions" | "installments" | "allocations">("transactions");
  const [payments, setPayments] = useState<any[]>([]);
  const [installments, setInstallments] = useState<any[]>([]);
  const [isPaymentsLoading, setIsPaymentsLoading] = useState(true);
  const [isInstallmentsLoading, setIsInstallmentsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState<any | null>(null);
  const [verifyMode, setVerifyMode] = useState<"verify" | "reject">("verify");
  const [rejectionReason, setRejectionReason] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [methodFilter, setMethodFilter] = useState("All");
  const [verificationFilter, setVerificationFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name_asc" | "name_desc" | "amount_desc" | "amount_asc">("newest");

  // Modals
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState(false);
  const [isCreateInstallmentModalOpen, setIsCreateInstallmentModalOpen] = useState(false);
  const [editingInstallment, setEditingInstallment] = useState<any | null>(null);
  const [viewingInstallment, setViewingInstallment] = useState<any | null>(null);
  const [cancellingInstallment, setCancellingInstallment] = useState<any | null>(null);
  const [generatingInvoiceInstallment, setGeneratingInvoiceInstallment] = useState<any | null>(null);
  const [allocatingPayment, setAllocatingPayment] = useState<any | null>(null);
  const [editingPayment, setEditingPayment] = useState<any | null>(null);
  const [reversingPayment, setReversingPayment] = useState<any | null>(null);
  const [viewingReceiptPayment, setViewingReceiptPayment] = useState<any | null>(null);
  const [previewInvoiceId, setPreviewInvoiceId] = useState<string | null>(null);
  const [installmentDefaultClientId, setInstallmentDefaultClientId] = useState<string>("");
  const [installmentDefaultServiceId, setInstallmentDefaultServiceId] = useState<string | null>(null);
  const [overallSummary, setOverallSummary] = useState<OverallFinancialSummary | null>(null);
  const [clientTotals, setClientTotals] = useState<{
    contractValue: number;
    collected: number;
    outstanding: number;
  } | null>(null);

  // Installment Table Filters
  const [installmentClientFilter, setInstallmentClientFilter] = useState("All");
  const [installmentDueDateFilter, setInstallmentDueDateFilter] = useState("All");

  // Pagination for Transactions, Installments, & Allocations
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionPageSize, setTransactionPageSize] = useState(10);
  const [installmentPage, setInstallmentPage] = useState(1);
  const [installmentPageSize, setInstallmentPageSize] = useState(10);
  const [allocationPage, setAllocationPage] = useState(1);
  const [allocationPageSize, setAllocationPageSize] = useState(10);

  // Quick pay from installment
  const [payForInstallment, setPayForInstallment] = useState<{
    clientId: string;
    clientName: string;
    installmentId: string;
    remaining: number;
    invoiceId?: string | null;
    serviceName?: string | null;
    title?: string;
    installmentNumber?: number;
    amount?: number;
    amountPaid?: number;
  } | null>(null);

  const { success, error: toastError } = useToast();
  const requestIdRef = useRef(0);

  const loadData = useCallback(async () => {
    const currentReqId = ++requestIdRef.current;
    setIsPaymentsLoading(true);
    setIsInstallmentsLoading(true);
    setErrorMessage(null);

    try {
      const bundle = await fetchPaymentsBundleAction();
      if (currentReqId !== requestIdRef.current) return;

      if (bundle.overallSummary) setOverallSummary(bundle.overallSummary);
      const active = (bundle.clientsList || []).filter((c: any) => c.clientStatus !== "Archived");
      setClientTotals({
        contractValue: active.reduce((acc: number, c: any) => acc + (c.contractValue || 0), 0),
        collected: active.reduce((acc: number, c: any) => acc + (c.paymentsReceived || 0), 0),
        outstanding: active.reduce((acc: number, c: any) => acc + (c.balanceReceivable || 0), 0),
      });
      setPayments(bundle.payments || []);
      setInstallments(bundle.installments || []);
    } catch (err: any) {
      if (currentReqId === requestIdRef.current) {
        console.error("Error loading payments bundle:", err);
        setErrorMessage(err?.message || "Failed to load payment transactions.");
      }
    } finally {
      if (currentReqId === requestIdRef.current) {
        setIsPaymentsLoading(false);
        setIsInstallmentsLoading(false);
      }
    }
  }, []);

  const layoutProfile = useUserProfile();
  useEffect(() => {
    loadData();
  }, [loadData]);
  useEffect(() => {
    if (layoutProfile?.role === "admin") {
      setIsAdmin(true);
    }
  }, [layoutProfile]);

  // Financial Metrics
  const verifiedPayments = payments.filter((p) => p.status === "Verified");
  const totalVerifiedPayments = verifiedPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
  const totalAllocated = verifiedPayments.reduce((acc, p) => acc + (p.totalAllocated || 0), 0);
  const totalUnallocated = Math.max(0, totalVerifiedPayments - totalAllocated);

  const activeInstallments = installments.filter((i) => i.status !== "Cancelled");
  const totalScheduled = activeInstallments.reduce((acc, i) => acc + (i.amount || 0), 0);
  const totalInstallmentPaid = activeInstallments.reduce((acc, i) => acc + (i.amountPaid || 0), 0);
  const totalInstallmentRemaining = Math.max(0, totalScheduled - totalInstallmentPaid);
  const overdueCount = activeInstallments.filter((i) => i.status === "Overdue").length;
  const upcomingCount = activeInstallments.filter((i) => i.status === "Upcoming" || i.status === "Due").length;

  // Flatten all invoice allocations across payments
  const allInvoiceAllocations = useMemo(() => {
    const list: any[] = [];
    payments.forEach((p) => {
      (p.allocations || []).forEach((alloc: any) => {
        list.push({
          id: alloc.id,
          clientId: p.clientId,
          companyName: p.companyName,
          clientCode: p.clientCode,
          paymentId: p.id,
          paymentAmount: p.amount,
          paymentMethod: p.paymentMethod,
          transactionRef: p.transactionRef,
          paymentDate: p.paymentDate,
          invoiceId: alloc.invoice?.id || alloc.invoice_id,
          invoiceNumber: alloc.invoice?.invoice_number || alloc.invoice_number || "Invoice",
          invoiceTotal: alloc.invoice?.total_amount || 0,
          allocatedAmount: Number(alloc.allocated_amount) || 0,
          allocatedDate: alloc.created_at ? alloc.created_at.split("T")[0] : p.paymentDate,
          allocatedBy: p.recordedBy || "Staff",
        });
      });
    });
    return list;
  }, [payments]);

  // Unique clients for filtering
  const uniqueClients = useMemo(() => {
    const map = new Map<string, string>();
    payments.forEach((p) => {
      if (p.clientId && p.companyName) map.set(p.clientId, p.companyName);
    });
    installments.forEach((inst) => {
      if (inst.clientId && inst.companyName) map.set(inst.clientId, inst.companyName);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [payments, installments]);

  // Filtered & Sorted Payments
  const filteredPayments = useMemo(() => {
    const list = payments.filter((p) => {
      if (statusFilter !== "All" && p.allocationStatus !== statusFilter) return false;
      if (verificationFilter !== "All" && p.status !== verificationFilter) return false;
      if (methodFilter !== "All" && p.paymentMethod !== methodFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (p.companyName && p.companyName.toLowerCase().includes(q)) ||
        (p.clientCode && p.clientCode.toLowerCase().includes(q)) ||
        (p.paymentMethod && p.paymentMethod.toLowerCase().includes(q)) ||
        (p.transactionRef && p.transactionRef.toLowerCase().includes(q))
      );
    });

    // Apply sorting to the filtered dataset
    return list.sort((a, b) => {
      if (sortBy === "oldest") {
        const timeA = a.paymentDate ? new Date(a.paymentDate).getTime() : 0;
        const timeB = b.paymentDate ? new Date(b.paymentDate).getTime() : 0;
        return timeA - timeB;
      }
      if (sortBy === "name_asc") {
        const nameA = (a.companyName || "").toLowerCase();
        const nameB = (b.companyName || "").toLowerCase();
        return nameA.localeCompare(nameB);
      }
      if (sortBy === "name_desc") {
        const nameA = (a.companyName || "").toLowerCase();
        const nameB = (b.companyName || "").toLowerCase();
        return nameB.localeCompare(nameA);
      }
      if (sortBy === "amount_desc") {
        const amountA = Number(a.amount) || 0;
        const amountB = Number(b.amount) || 0;
        return amountB - amountA;
      }
      if (sortBy === "amount_asc") {
        const amountA = Number(a.amount) || 0;
        const amountB = Number(b.amount) || 0;
        return amountA - amountB;
      }
      // Default: "newest" (payment date descending)
      const timeA = a.paymentDate ? new Date(a.paymentDate).getTime() : 0;
      const timeB = b.paymentDate ? new Date(b.paymentDate).getTime() : 0;
      return timeB - timeA;
    });
  }, [payments, statusFilter, verificationFilter, methodFilter, searchQuery, sortBy]);

  const totalTransactionPages = Math.ceil(filteredPayments.length / transactionPageSize) || 1;
  const paginatedPayments = useMemo(() => {
    const start = (transactionPage - 1) * transactionPageSize;
    return filteredPayments.slice(start, start + transactionPageSize);
  }, [filteredPayments, transactionPage, transactionPageSize]);

  // Filtered Installments
  const todayStr = new Date().toISOString().split("T")[0];
  const filteredInstallments = useMemo(() => {
    return installments.filter((inst) => {
      if (statusFilter !== "All" && inst.status !== statusFilter) return false;
      if (installmentClientFilter !== "All" && inst.clientId !== installmentClientFilter) return false;

      if (installmentDueDateFilter === "Overdue" && inst.status !== "Overdue") return false;
      if (installmentDueDateFilter === "Due Today" && inst.dueDate !== todayStr) return false;
      if (installmentDueDateFilter === "This Month") {
        const currentMonth = todayStr.slice(0, 7);
        if (!inst.dueDate?.startsWith(currentMonth)) return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (inst.companyName && inst.companyName.toLowerCase().includes(q)) ||
        (inst.clientCode && inst.clientCode.toLowerCase().includes(q)) ||
        (inst.title && inst.title.toLowerCase().includes(q)) ||
        (inst.invoiceNumber && inst.invoiceNumber.toLowerCase().includes(q))
      );
    });
  }, [installments, statusFilter, installmentClientFilter, installmentDueDateFilter, searchQuery, todayStr]);

  const totalInstallmentPages = Math.ceil(filteredInstallments.length / installmentPageSize) || 1;
  const paginatedInstallments = useMemo(() => {
    const start = (installmentPage - 1) * installmentPageSize;
    return filteredInstallments.slice(start, start + installmentPageSize);
  }, [filteredInstallments, installmentPage, installmentPageSize]);

  // Filtered Allocations
  const filteredAllocations = useMemo(() => {
    return allInvoiceAllocations.filter((alloc) => {
      if (installmentClientFilter !== "All" && alloc.clientId !== installmentClientFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (alloc.companyName && alloc.companyName.toLowerCase().includes(q)) ||
        (alloc.clientCode && alloc.clientCode.toLowerCase().includes(q)) ||
        (alloc.invoiceNumber && alloc.invoiceNumber.toLowerCase().includes(q)) ||
        (alloc.transactionRef && alloc.transactionRef.toLowerCase().includes(q)) ||
        (alloc.allocatedBy && alloc.allocatedBy.toLowerCase().includes(q))
      );
    });
  }, [allInvoiceAllocations, installmentClientFilter, searchQuery]);

  const totalAllocationPages = Math.ceil(filteredAllocations.length / allocationPageSize) || 1;
  const paginatedAllocations = useMemo(() => {
    const start = (allocationPage - 1) * allocationPageSize;
    return filteredAllocations.slice(start, start + allocationPageSize);
  }, [filteredAllocations, allocationPage, allocationPageSize]);

  const handleDeleteInstallment = async (inst: any) => {
    if (!confirm(`Delete installment "${inst.title}" for ${inst.companyName}?`)) return;

    setInstallments((prev) => prev.filter((i) => i.id !== inst.id));

    try {
      await deleteInstallmentAction(inst.id, inst.clientId);
      success("Installment deleted", "Schedule milestone removed.");
      loadData();
    } catch {
      toastError("Failed to delete installment", "Server connection error.");
      loadData();
    }
  };

  const handleReset = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setMethodFilter("All");
    setVerificationFilter("All");
    setSortBy("newest");
    setInstallmentClientFilter("All");
    setInstallmentDueDateFilter("All");
    setTransactionPage(1);
    setInstallmentPage(1);
    setAllocationPage(1);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header matching reference Payments & Installments */}
      <PaymentsHeader
        onRefresh={loadData}
        isLoading={isPaymentsLoading || isInstallmentsLoading}
        onCreateInstallment={() => setIsCreateInstallmentModalOpen(true)}
        onRecordPayment={() => {
          setPayForInstallment(null);
          setIsRecordPaymentModalOpen(true);
        }}
      />

      {/* 2. 8 Summary KPI Cards in 2 rows of 4 cards on desktop */}
      <PaymentStatsCards
        totalInvoiced={overallSummary?.totalInvoiced ?? 0}
        totalVerifiedPayments={overallSummary?.totalVerifiedPayments ?? totalVerifiedPayments}
        paymentsCount={payments.length}
        totalAllocated={overallSummary?.totalReceived ?? totalAllocated}
        totalUnallocated={overallSummary?.unallocatedPayments ?? totalUnallocated}
        totalScheduled={totalScheduled}
        activeMilestonesCount={activeInstallments.length}
        upcomingCount={upcomingCount}
        overdueCount={overdueCount}
        totalInstallmentRemaining={overallSummary?.outstandingReceivable ?? 0}
      />

      {/* 3. Navigation Tabs matching reference UI (Teal active indicator & underline) */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0]">
        <div className="flex items-center gap-6">
          <button
            onClick={() => {
              setActiveTab("transactions");
              setStatusFilter("All");
              setTransactionPage(1);
            }}
            className={`inline-flex items-center gap-2 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "transactions"
                ? "border-[#077EA1] text-[#077EA1]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <CreditCard size={16} />
            <span>Transactions ({payments.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("installments");
              setStatusFilter("All");
              setInstallmentPage(1);
            }}
            className={`inline-flex items-center gap-2 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "installments"
                ? "border-[#077EA1] text-[#077EA1]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Calendar size={16} />
            <span>Installment Schedules ({installments.length})</span>
            {overdueCount > 0 && (
              <span className="px-1.5 py-0.2 bg-rose-500 text-white text-[10px] font-bold rounded-full">
                {overdueCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab("allocations");
              setStatusFilter("All");
              setAllocationPage(1);
            }}
            className={`inline-flex items-center gap-2 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "allocations"
                ? "border-[#077EA1] text-[#077EA1]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Layers size={16} />
            <span>Invoice Allocations ({allInvoiceAllocations.length})</span>
          </button>
        </div>

        <Link
          href="/invoices"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0481A2] hover:bg-[#036c88] text-white text-sm font-semibold transition-colors shadow-2xs shrink-0"
        >
          <FileText size={15} />
          <span>Manage All Invoices</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>

      {/* 4. Filter Toolbar matching reference design */}
      <PaymentFilters
        activeTab={activeTab}
        searchQuery={searchQuery}
        setSearchQuery={(val) => {
          setSearchQuery(val);
          setTransactionPage(1);
          setInstallmentPage(1);
          setAllocationPage(1);
        }}
        statusFilter={statusFilter}
        setStatusFilter={(val) => {
          setStatusFilter(val);
          setTransactionPage(1);
          setInstallmentPage(1);
          setAllocationPage(1);
        }}
        methodFilter={methodFilter}
        setMethodFilter={(val) => {
          setMethodFilter(val);
          setTransactionPage(1);
        }}
        verificationFilter={verificationFilter}
        setVerificationFilter={(val) => {
          setVerificationFilter(val);
          setTransactionPage(1);
        }}
        sortBy={sortBy}
        setSortBy={(val: any) => {
          setSortBy(val);
          setTransactionPage(1);
        }}
        installmentClientFilter={installmentClientFilter}
        setInstallmentClientFilter={(val) => {
          setInstallmentClientFilter(val);
          setInstallmentPage(1);
          setAllocationPage(1);
        }}
        installmentDueDateFilter={installmentDueDateFilter}
        setInstallmentDueDateFilter={(val) => {
          setInstallmentDueDateFilter(val);
          setInstallmentPage(1);
        }}
        uniqueClients={uniqueClients}
        onReset={handleReset}
      />

      {/* Error state */}
      {errorMessage && (
        <ErrorRetryState message={errorMessage} onRetry={loadData} />
      )}

      {/* 5. Transactions Table */}
      {!errorMessage && activeTab === "transactions" && (
        <>
          <PaymentTransactionsTable
            payments={paginatedPayments}
            onAllocatePayment={(p) => setAllocatingPayment(p)}
            onPreviewInvoice={(invId) => setPreviewInvoiceId(invId)}
            onEditPayment={(p) => setEditingPayment(p)}
            onReversePayment={(p) => setReversingPayment(p)}
            onViewReceipt={(p) => setViewingReceiptPayment(p)}
            onVerifyPayment={(p) => {
              setVerifyingPayment(p);
              setVerifyMode("verify");
              setRejectionReason("");
            }}
            isAdmin={isAdmin}
          />

          {!isPaymentsLoading && filteredPayments.length > 0 && (
            <ClientPagination
              currentPage={transactionPage}
              totalPages={totalTransactionPages}
              pageSize={transactionPageSize}
              onPageChange={setTransactionPage}
              onPageSizeChange={(size) => {
                setTransactionPageSize(size);
                setTransactionPage(1);
              }}
            />
          )}
        </>
      )}

      {/* 6. Installments Table */}
      {!errorMessage && activeTab === "installments" && (
        <>
          <InstallmentSchedulesTable
            installments={paginatedInstallments}
            onViewInstallment={(inst) => setViewingInstallment(inst)}
            onPayInstallment={(inst) => {
              setPayForInstallment({
                clientId: inst.clientId,
                clientName: inst.clientName || inst.companyName,
                installmentId: inst.id,
                remaining: inst.remaining,
                invoiceId: inst.invoiceId || null,
                serviceName: inst.serviceName || null,
                title: inst.title,
                installmentNumber: inst.installmentNumber,
                amount: inst.amount,
                amountPaid: inst.amountPaid,
              });
              setIsRecordPaymentModalOpen(true);
            }}
            onEditInstallment={(inst) => setEditingInstallment(inst)}
            onCancelInstallment={(inst) => setCancellingInstallment(inst)}
            onDeleteInstallment={handleDeleteInstallment}
            onPreviewInvoice={(invId) => setPreviewInvoiceId(invId)}
            onGenerateInvoice={(inst) => setGeneratingInvoiceInstallment(inst)}
            onAddNextInstallment={(cId, sId) => {
              setInstallmentDefaultClientId(cId);
              setInstallmentDefaultServiceId(sId || null);
              setIsCreateInstallmentModalOpen(true);
            }}
          />

          {!isInstallmentsLoading && filteredInstallments.length > 0 && (
            <ClientPagination
              currentPage={installmentPage}
              totalPages={totalInstallmentPages}
              pageSize={installmentPageSize}
              onPageChange={setInstallmentPage}
              onPageSizeChange={(size) => {
                setInstallmentPageSize(size);
                setInstallmentPage(1);
              }}
            />
          )}
        </>
      )}

      {/* 7. Invoice Allocations Table */}
      {!errorMessage && activeTab === "allocations" && (
        <>
          <InvoiceAllocationsTable
            allocations={paginatedAllocations}
            onPreviewInvoice={(invId) => setPreviewInvoiceId(invId)}
          />

          {filteredAllocations.length > 0 && (
            <ClientPagination
              currentPage={allocationPage}
              totalPages={totalAllocationPages}
              pageSize={allocationPageSize}
              onPageChange={setAllocationPage}
              onPageSizeChange={(size) => {
                setAllocationPageSize(size);
                setAllocationPage(1);
              }}
            />
          )}
        </>
      )}

      {/* Modals */}
      <RecordPaymentModal
        isOpen={isRecordPaymentModalOpen}
        onClose={() => {
          setIsRecordPaymentModalOpen(false);
          setPayForInstallment(null);
        }}
        onSuccess={() => loadData()}
        defaultClientId={payForInstallment?.clientId}
        defaultClientName={payForInstallment?.clientName}
        defaultInstallmentId={payForInstallment?.installmentId}
        defaultAmount={payForInstallment?.remaining}
        defaultInvoiceId={payForInstallment?.invoiceId}
        installmentContext={
          payForInstallment
            ? {
                serviceName: payForInstallment.serviceName || undefined,
                title: payForInstallment.title,
                installmentNumber: payForInstallment.installmentNumber,
                amount: payForInstallment.amount,
                amountPaid: payForInstallment.amountPaid,
                remaining: payForInstallment.remaining,
              }
            : null
        }
        availableInstallments={
          payForInstallment
            ? installments
                .filter((i) => i.clientId === payForInstallment.clientId)
                .map((i) => ({
                  id: i.id,
                  title: i.title,
                  amount: i.amount,
                  amount_paid: i.amountPaid,
                  remaining: i.remaining,
                  due_date: i.dueDate,
                  status: i.status,
                }))
            : []
        }
      />

      <CreateInstallmentModal
        isOpen={isCreateInstallmentModalOpen}
        onClose={() => setIsCreateInstallmentModalOpen(false)}
        onSuccess={() => loadData()}
      />

      <EditInstallmentModal
        isOpen={!!editingInstallment}
        installment={editingInstallment}
        onClose={() => setEditingInstallment(null)}
        onSuccess={() => loadData()}
        onGenerateInvoice={(inst) => setGeneratingInvoiceInstallment(inst)}
      />

      <GenerateInstallmentInvoiceModal
        isOpen={!!generatingInvoiceInstallment}
        installment={generatingInvoiceInstallment}
        onClose={() => setGeneratingInvoiceInstallment(null)}
        onSuccess={(invId) => {
          loadData();
          if (invId) setPreviewInvoiceId(invId);
        }}
      />

      <InstallmentDetailsModal
        isOpen={!!viewingInstallment}
        installment={viewingInstallment}
        onClose={() => setViewingInstallment(null)}
        onQuickPay={(inst) => {
          setPayForInstallment({
            clientId: inst.clientId,
            clientName: inst.companyName,
            installmentId: inst.id,
            remaining: inst.remaining,
          });
          setIsRecordPaymentModalOpen(true);
        }}
        onViewInvoice={(invId) => setPreviewInvoiceId(invId)}
      />

      <CancelInstallmentModal
        isOpen={!!cancellingInstallment}
        installment={cancellingInstallment}
        onClose={() => setCancellingInstallment(null)}
        onSuccess={() => loadData()}
      />

      <AllocatePaymentModal
        isOpen={!!allocatingPayment}
        payment={allocatingPayment}
        onClose={() => setAllocatingPayment(null)}
        onSuccess={() => loadData()}
      />

      <EditPaymentModal
        isOpen={!!editingPayment}
        payment={editingPayment}
        onClose={() => setEditingPayment(null)}
        onSuccess={() => loadData()}
      />

      <ReversePaymentModal
        isOpen={!!reversingPayment}
        payment={reversingPayment}
        onClose={() => setReversingPayment(null)}
        onSuccess={() => loadData()}
      />

      <PaymentReceiptModal
        isOpen={!!viewingReceiptPayment}
        paymentId={viewingReceiptPayment?.id}
        receiptId={viewingReceiptPayment?.receipt?.id}
        onClose={() => setViewingReceiptPayment(null)}
        onSuccess={() => loadData()}
      />

      <InvoicePreviewModal
        isOpen={!!previewInvoiceId}
        invoiceId={previewInvoiceId || undefined}
        onClose={() => setPreviewInvoiceId(null)}
      />
      {verifyingPayment && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isVerifying && setVerifyingPayment(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-[#0481A2]" />
                <h3 className="text-sm font-bold text-slate-900">Verify Payment</h3>
              </div>
              <button
                type="button"
                disabled={isVerifying}
                onClick={() => setVerifyingPayment(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Client:</span>
                  <span className="font-semibold text-slate-900">
                    {verifyingPayment.client?.company_name || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-bold text-slate-900">
                    ₹{Number(verifyingPayment.amount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date:</span>
                  <span className="font-medium text-slate-700">
                    {verifyingPayment.payment_date || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method / Ref:</span>
                  <span className="font-medium text-slate-700">
                    {verifyingPayment.payment_method || "—"}
                    {verifyingPayment.reference_number ? ` (${verifyingPayment.reference_number})` : ""}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100">
                <button
                  type="button"
                  onClick={() => setVerifyMode("verify")}
                  className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                    verifyMode === "verify"
                      ? "bg-white text-emerald-700 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Verify Payment
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyMode("reject")}
                  className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                    verifyMode === "reject"
                      ? "bg-white text-rose-700 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Reject Payment
                </button>
              </div>

              {verifyMode === "reject" && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Rejection Reason <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter reason for rejecting this payment..."
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-xs focus:outline-none focus:border-[#0481A2]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isVerifying}
                  onClick={() => setVerifyingPayment(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isVerifying || (verifyMode === "reject" && !rejectionReason.trim())}
                  onClick={async () => {
                    if (isVerifying) return;
                    setIsVerifying(true);
                    try {
                      const res = await verifyPaymentAction({
                        paymentId: verifyingPayment.id,
                        decision: verifyMode === "verify" ? "Verified" : "Rejected",
                        rejectionReason: verifyMode === "reject" ? rejectionReason : undefined,
                      });
                      if (res.error) {
                        setErrorMessage(res.error);
                        return;
                      }
                      setVerifyingPayment(null);
                      await loadData();
                    } finally {
                      setIsVerifying(false);
                    }
                  }}
                  className={`px-4 py-2 rounded-lg text-white font-semibold disabled:opacity-50 cursor-pointer ${
                    verifyMode === "verify"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {isVerifying
                    ? "Saving..."
                    : verifyMode === "verify"
                      ? "Confirm Verify"
                      : "Confirm Reject"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
