"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  assignVendorToClientServiceAction,
  fetchVendorPaymentsAction,
  recordVendorPaymentAction,
  removeVendorAssignmentAction,
  reverseVendorPaymentAction,
  VendorPaymentRecord,
} from "@/app/actions/serviceVendors";

interface VendorProfile {
  id: string;
  name: string;
  category: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  status: string;
}

interface VendorAssignmentRow {
  id: string;
  client_service_id: string;
  vendor_id: string;
  agreed_cost?: number;
  vendor_cost?: number;
  paid_amount?: number;
  payment_status: string;
  work_description?: string | null;
  assignment_date?: string | null;
  expected_completion_date?: string | null;
  notes: string | null;
  client_services?: {
    id: string;
    service_name: string | null;
    service_status?: string | null;
    client_id: string;
    clients?: {
      id: string;
      company_name: string | null;
    } | null;
  } | null;
}

interface ClientOption {
  id: string;
  company_name: string;
}

interface ClientServiceOption {
  id: string;
  service_name: string;
  client_id: string;
}

const formatINR = (amount: number) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export default function VendorDetailPage() {
  const params = useParams<{ id: string }>();
  const vendorId = params?.id;

  const [vendor, setVendor] = useState<VendorProfile | null>(null);
  const [assignments, setAssignments] = useState<VendorAssignmentRow[]>([]);
  const [payments, setPayments] = useState<VendorPaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "services" | "payments"
  >("overview");

  // Assign Service modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [clientServices, setClientServices] = useState<ClientServiceOption[]>(
    []
  );
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [agreedCost, setAgreedCost] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Record Payment modal state
  const [paymentAssignment, setPaymentAssignment] =
    useState<VendorAssignmentRow | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const loadData = async () => {
    if (!vendorId) return;
    setLoading(true);
    const supabase = createClient();

    const [{ data: vendorData }, { data: assignmentData }, paymentsRes] =
      await Promise.all([
        supabase.from("vendors").select("*").eq("id", vendorId).single(),
        supabase
          .from("service_vendors")
          .select(
            "*, client_services(id, service_name, service_status, client_id, clients(id, company_name))"
          )
          .eq("vendor_id", vendorId)
          .order("created_at", { ascending: false }),
        fetchVendorPaymentsAction(vendorId),
      ]);

    setVendor((vendorData as VendorProfile) || null);
    setAssignments((assignmentData as VendorAssignmentRow[]) || []);
    setPayments(paymentsRes.payments || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [vendorId]);

  useEffect(() => {
    if (!showAssignModal) return;
    const supabase = createClient();
    supabase
      .from("clients")
      .select("id, company_name")
      .order("company_name", { ascending: true })
      .then(({ data }) => {
        setClients((data as ClientOption[]) || []);
      });
  }, [showAssignModal]);

  useEffect(() => {
    if (!selectedClientId) {
      setClientServices([]);
      setSelectedServiceId("");
      return;
    }
    const supabase = createClient();
    supabase
      .from("client_services")
      .select("id, service_name, client_id")
      .eq("client_id", selectedClientId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setClientServices((data as ClientServiceOption[]) || []);
        setSelectedServiceId("");
      });
  }, [selectedClientId]);

  const paidByAssignment = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of payments) {
      if (p.payment_status === "Reversed") continue;
      map[p.service_vendor_id] = (map[p.service_vendor_id] || 0) + Number(p.amount || 0);
    }
    return map;
  }, [payments]);

  const totals = useMemo(() => {
    const totalAgreed = assignments.reduce(
      (sum, a) => sum + Number(a.agreed_cost ?? a.vendor_cost ?? 0),
      0
    );
    const totalPaid = assignments.reduce(
      (sum, a) => sum + (paidByAssignment[a.id] ?? Number(a.paid_amount || 0)),
      0
    );
    const outstanding = Math.max(0, totalAgreed - totalPaid);
    const activeCount = assignments.filter((a) => {
      const sStatus = a.client_services?.service_status;
      return sStatus && sStatus !== "Completed" && sStatus !== "Cancelled";
    }).length;
    return {
      totalAgreed,
      totalPaid,
      outstanding,
      activeCount,
    };
  }, [assignments, paidByAssignment]);

  const handleAssignService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorId || !selectedServiceId) {
      setAssignError("Please select a client and service.");
      return;
    }
    const normalizedCost = Number(String(agreedCost || "0").replace(/,/g, "").trim());
    if (!Number.isFinite(normalizedCost) || normalizedCost < 0) {
      setAssignError("Please enter a valid non-negative agreed cost (₹).");
      return;
    }
    setAssigning(true);
    setAssignError(null);
    const fd = new FormData();
    fd.append("client_service_id", selectedServiceId);
    fd.append("vendor_id", vendorId);
    fd.append("agreed_cost", String(normalizedCost));
    if (assignmentNotes) fd.append("notes", assignmentNotes);
    const res = await assignVendorToClientServiceAction(null, fd);
    setAssigning(false);
    if (res.error) {
      setAssignError(res.error);
      return;
    }
    setShowAssignModal(false);
    setSelectedClientId("");
    setSelectedServiceId("");
    setAgreedCost("");
    setAssignmentNotes("");
    await loadData();
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentAssignment || !vendorId) return;
    setSavingPayment(true);
    setPaymentError(null);
    const res = await recordVendorPaymentAction({
      serviceVendorId: paymentAssignment.id,
      vendorId,
      amount: Number(paymentAmount),
      paymentDate,
      paymentMethod,
      referenceNumber,
      notes: paymentNotes,
    });
    setSavingPayment(false);
    if (res.error) {
      setPaymentError(res.error);
      return;
    }
    setPaymentAssignment(null);
    setPaymentAmount("");
    setReferenceNumber("");
    setPaymentNotes("");
    await loadData();
  };

  const handleReversePayment = async (paymentId: string) => {
    if (!vendorId) return;
    if (!confirm("Reverse this vendor payment?")) return;
    const res = await reverseVendorPaymentAction(paymentId, vendorId);
    if (res.error) {
      alert(res.error);
      return;
    }
    await loadData();
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    if (!confirm("Remove this vendor assignment?")) return;
    const res = await removeVendorAssignmentAction(assignmentId);
    if (res.error) {
      alert(res.error);
      return;
    }
    await loadData();
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-slate-200 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-slate-100 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-4">
        <Link
          href="/vendors"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Vendors
        </Link>
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
          Vendor not found.
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Breadcrumb + Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/vendors"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
            Vendors / {vendor.name}
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#006989]/10 text-[#006989] flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900">
                  {vendor.name}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    vendor.status === "Active"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600 border border-slate-200"
                  }`}
                >
                  {vendor.status === "Active" ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 mt-1">
                {vendor.category && <span>{vendor.category}</span>}
                {vendor.contact_person && (
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3.5 h-3.5" />
                    {vendor.contact_person}
                  </span>
                )}
                {vendor.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {vendor.phone}
                  </span>
                )}
                {vendor.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {vendor.email}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowAssignModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#006989] hover:bg-[#005570] text-white text-sm font-medium shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Assign Service
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              Total Agreed Cost
            </p>
            <p className="text-xl font-bold text-slate-900">
              {formatINR(totals.totalAgreed)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Paid</p>
            <p className="text-xl font-bold text-emerald-700">
              {formatINR(totals.totalPaid)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              Outstanding Payable
            </p>
            <p className="text-xl font-bold text-rose-700">
              {formatINR(totals.outstanding)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-cyan-50 text-cyan-700 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              Active Jobs
            </p>
            <p className="text-xl font-bold text-slate-900">
              {totals.activeCount}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex gap-6">
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "services", label: `Assigned Services (${assignments.length})` },
            { id: "payments", label: `Payments (${payments.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? "border-[#006989] text-[#006989]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview & Assigned Services Table */}
      {(activeTab === "overview" || activeTab === "services") && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Assigned Services</h2>
          </div>
          {assignments.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              No services assigned to this vendor yet. Click{" "}
              <button
                onClick={() => setShowAssignModal(true)}
                className="text-[#006989] font-medium hover:underline"
              >
                Assign Service
              </button>{" "}
              to get started.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3 text-right">Agreed Cost</th>
                    <th className="px-4 py-3 text-right">Paid</th>
                    <th className="px-4 py-3 text-right">Outstanding</th>
                    <th className="px-4 py-3">Payment Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assignments.map((a) => {
                    const agreed = Number(a.agreed_cost ?? a.vendor_cost ?? 0);
                    const paid = paidByAssignment[a.id] ?? Number(a.paid_amount || 0);
                    const remaining = Math.max(0, agreed - paid);
                    const statusLabel =
                      remaining <= 0.01 && agreed > 0
                        ? "Fully Paid"
                        : paid > 0
                          ? "Partially Paid"
                          : "Unpaid";
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {a.client_services?.clients?.company_name || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {a.client_services?.service_name || "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-900">
                          {formatINR(agreed)}
                        </td>
                        <td className="px-4 py-3 text-right text-emerald-700 font-medium">
                          {formatINR(paid)}
                        </td>
                        <td className="px-4 py-3 text-right text-rose-700 font-medium">
                          {formatINR(remaining)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              statusLabel === "Fully Paid"
                                ? "bg-emerald-50 text-emerald-700"
                                : statusLabel === "Partially Paid"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          {remaining > 0.01 && (
                            <button
                              onClick={() => {
                                setPaymentAssignment(a);
                                setPaymentAmount(String(remaining));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#006989]/10 text-[#006989] hover:bg-[#006989]/20 text-xs font-medium"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Pay
                            </button>
                          )}
                          <button
                            onClick={() => handleRemoveAssignment(a.id)}
                            className="inline-flex items-center p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Remove assignment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === "payments" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-semibold text-slate-900">
              Vendor Payment History
            </h2>
          </div>
          {payments.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              No vendor payments recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-slate-700 inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {p.payment_date}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {p.payment_method}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {p.reference_number || "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {formatINR(p.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            p.payment_status === "Reversed"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {p.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.payment_status !== "Reversed" && (
                          <button
                            onClick={() => handleReversePayment(p.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reverse
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Assign Service Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Assign Service
              </h3>
              <button
                onClick={() => setShowAssignModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignService} className="p-6 space-y-4">
              {assignError && (
                <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">
                  {assignError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Client *
                </label>
                <select
                  required
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Existing Client Service *
                </label>
                <select
                  required
                  disabled={!selectedClientId}
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                >
                  <option value="">
                    {selectedClientId
                      ? "Select service..."
                      : "Select a client first"}
                  </option>
                  {clientServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.service_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Agreed Vendor Cost (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={agreedCost}
                  onChange={(e) => setAgreedCost(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={assignmentNotes}
                  onChange={(e) => setAssignmentNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  className="px-4 py-2 rounded-xl bg-[#006989] hover:bg-[#005570] text-white text-sm font-medium disabled:opacity-50"
                >
                  {assigning ? "Assigning..." : "Assign Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Vendor Payment Modal */}
      {paymentAssignment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Record Vendor Payment
              </h3>
              <button
                onClick={() => setPaymentAssignment(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              {paymentError && (
                <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">
                  {paymentError}
                </div>
              )}
              <div className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Client:</span>
                  <span className="font-medium text-slate-900">
                    {paymentAssignment.client_services?.clients?.company_name ||
                      "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service:</span>
                  <span className="font-medium text-slate-900">
                    {paymentAssignment.client_services?.service_name || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Outstanding:</span>
                  <span className="font-semibold text-rose-700">
                    {formatINR(
                      Math.max(
                        0,
                        Number(paymentAssignment.agreed_cost ?? paymentAssignment.vendor_cost ?? 0) -
                          (paidByAssignment[paymentAssignment.id] ?? Number(paymentAssignment.paid_amount || 0))
                      )
                    )}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Method *
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Reference No.
                  </label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    placeholder="UTR / Txn ID"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentAssignment(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPayment}
                  className="px-4 py-2 rounded-xl bg-[#006989] hover:bg-[#005570] text-white text-sm font-medium disabled:opacity-50"
                >
                  {savingPayment ? "Saving..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

