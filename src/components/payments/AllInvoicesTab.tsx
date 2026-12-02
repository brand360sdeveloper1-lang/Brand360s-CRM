"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  RotateCcw,
  Eye,
  Download,
  CreditCard,
} from "lucide-react";
import { formatINR } from "@/lib/utils";

interface AllInvoicesTabProps {
  invoices: any[];
  verifiedPaidByInvoice?: Record<string, number>;
  onPreviewInvoice: (invoiceId: string) => void;
  onRecordPayment?: (invoice: any) => void;
}

const VALID_INV_PAYMENT_STATUSES = new Set(["verified", "completed", "received", "approved"]);

function getInvoiceClient(inv: any) {
  const c = Array.isArray(inv.client) ? inv.client[0] : inv.client;
  return {
    id: inv.clientId || inv.client_id || c?.id || "",
    name: inv.clientName || c?.company_name || "Unknown",
    contact: inv.contactPerson || c?.contact_person || "",
  };
}

function getInvoiceVerifiedPaid(inv: any, verifiedPaidByInvoice?: Record<string, number>): number {
  if (Array.isArray(inv.allocations) && inv.allocations.length > 0) {
    let sum = 0;
    for (const a of inv.allocations) {
      const p = Array.isArray(a.payment) ? a.payment[0] : a.payment;
      const st = String(p?.status || "").trim().toLowerCase();
      if (!VALID_INV_PAYMENT_STATUSES.has(st)) continue;
      sum += Number(a.allocated_amount) || 0;
    }
    return Math.round(sum * 100) / 100;
  }
  if (verifiedPaidByInvoice && typeof verifiedPaidByInvoice[inv.id] === "number") {
    return verifiedPaidByInvoice[inv.id];
  }
  return Math.round((Number(inv.amountPaid ?? inv.amount_paid) || 0) * 100) / 100;
}

export function AllInvoicesTab({
  invoices,
  verifiedPaidByInvoice,
  onPreviewInvoice,
  onRecordPayment,
}: AllInvoicesTabProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dueFilter, setDueFilter] = useState("All");
  const [clientFilter, setClientFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const today = new Date().toISOString().split("T")[0];

  const uniqueClients = useMemo(() => {
    const map = new Map<string, string>();
    for (const inv of invoices) {
      const { id: cId, name: cName } = getInvoiceClient(inv);
      if (cId && !map.has(cId)) map.set(cId, cName);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [invoices]);

  const summary = useMemo(() => {
    let totalInvoiced = 0;
    let totalPaid = 0;
    let outstanding = 0;
    let overdueAmount = 0;
    let activeCount = 0;

    for (const inv of invoices) {
      const st = String(inv.status || "");
      if (st === "Cancelled" || st === "Void") continue;
      activeCount += 1;
      const tot = Number(inv.totalAmount ?? inv.total_amount) || 0;
      const paid = getInvoiceVerifiedPaid(inv, verifiedPaidByInvoice);
      const bal = Math.max(0, Math.round((tot - paid) * 100) / 100);
      totalInvoiced += tot;
      totalPaid += paid;
      outstanding += bal;
      const due = inv.dueDate || inv.due_date || "";
      if (bal > 0.009 && (st === "Overdue" || (due && due < today))) {
        overdueAmount += bal;
      }
    }

    return { totalInvoiced, totalPaid, outstanding, overdueAmount, activeCount };
  }, [invoices, today]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const invNum = String(inv.invoiceNumber ?? inv.invoice_number ?? "").toLowerCase();
      const cName = String(inv.clientName ?? inv.client?.company_name ?? "").toLowerCase();
      const contact = String(inv.contactPerson ?? inv.client?.contact_person ?? "").toLowerCase();
      if (q && !invNum.includes(q) && !cName.includes(q) && !contact.includes(q)) {
        return false;
      }

      const st = String(inv.status || "");
      if (statusFilter !== "All" && st !== statusFilter) return false;

      const cId = inv.clientId || inv.client_id;
      if (clientFilter !== "All" && cId !== clientFilter) return false;

      const due = inv.dueDate || inv.due_date || "";
      const bal = Math.max(0, Number(inv.balanceDue ?? inv.balance_due) || 0);
      if (dueFilter === "Overdue" && !(bal > 0.009 && due && due < today)) return false;
      if (dueFilter === "Due Today" && due !== today) return false;
      if (dueFilter === "Upcoming" && !(due && due > today)) return false;

      return true;
    });
  }, [invoices, search, statusFilter, dueFilter, clientFilter, today]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Paid":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Partially Paid":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Overdue":
      case "Overdue (Partially Paid)":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "Cancelled":
      case "Void":
        return "bg-slate-100 text-slate-500 border-slate-200";
      case "Draft":
        return "bg-slate-100 text-slate-700 border-slate-200";
      default:
        return "bg-sky-50 text-sky-700 border-sky-200";
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Invoiced</span>
            <IndianRupee size={14} className="text-[#243E76]" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {formatINR(summary.totalInvoiced)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Paid</span>
            <CheckCircle2 size={14} className="text-emerald-600" />
          </div>
          <div className="text-lg font-extrabold text-emerald-700 font-mono">
            {formatINR(summary.totalPaid)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Outstanding</span>
            <Clock size={14} className="text-amber-600" />
          </div>
          <div className="text-lg font-extrabold text-rose-600 font-mono">
            {formatINR(summary.outstanding)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Overdue Amount</span>
            <AlertTriangle size={14} className="text-rose-600" />
          </div>
          <div className="text-lg font-extrabold text-rose-700 font-mono">
            {formatINR(summary.overdueAmount)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Active Invoices</span>
            <FileText size={14} className="text-[#0481A2]" />
          </div>
          <div className="text-lg font-extrabold text-[#243E76] font-mono">
            {summary.activeCount}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-2xs flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search invoice #, client or contact..."
            className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0481A2]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Issued">Issued</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Paid">Paid</option>
          <option value="Overdue">Overdue</option>
          <option value="Draft">Draft</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <select
          value={dueFilter}
          onChange={(e) => {
            setDueFilter(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
        >
          <option value="All">All Due Dates</option>
          <option value="Overdue">Overdue</option>
          <option value="Due Today">Due Today</option>
          <option value="Upcoming">Upcoming</option>
        </select>
        <select
          value={clientFilter}
          onChange={(e) => {
            setClientFilter(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white max-w-[180px]"
        >
          <option value="All">All Clients</option>
          {uniqueClients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setStatusFilter("All");
            setDueFilter("All");
            setClientFilter("All");
            setPage(1);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw size={12} />
          <span>Reset</span>
        </button>
      </div>

      {/* Invoices Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#243E76] text-white font-semibold">
                <th className="py-2.5 px-3 whitespace-nowrap">Invoice Number</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Client</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Invoice Date</th>
                <th className="py-2.5 px-2.5 whitespace-nowrap">Due Date</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Taxable</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">GST</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Total</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Paid</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Balance</th>
                <th className="py-2.5 px-2.5 text-center whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-400">
                    No invoices match the selected filters.
                  </td>
                </tr>
              ) : (
                paged.map((inv) => {
                  const invNum = inv.invoiceNumber || inv.invoice_number || "-";
                  const { id: cId, name: cName, contact } = getInvoiceClient(inv);
                  const issueDate = inv.issueDate || inv.issue_date || "-";
                  const dueDate = inv.dueDate || inv.due_date || "-";
                  const subtotal = Number(inv.subtotal) || 0;
                  const tax = Number(inv.taxAmount ?? inv.tax_amount) || 0;
                  const total = Number(inv.totalAmount ?? inv.total_amount) || 0;
                  const paid = getInvoiceVerifiedPaid(inv, verifiedPaidByInvoice);
                  const balance = Math.max(0, Math.round((total - paid) * 100) / 100);
                  const rawStatus = String(inv.status || "Issued");
                  let status = rawStatus;
                  if (rawStatus !== "Cancelled" && rawStatus !== "Void" && rawStatus !== "Draft") {
                    if (total > 0 && balance <= 0.009) {
                      status = "Paid";
                    } else if (paid > 0.009 && balance > 0.009) {
                      status =
                        dueDate && dueDate !== "-" && dueDate < today
                          ? "Overdue (Partially Paid)"
                          : "Partially Paid";
                    } else if (dueDate && dueDate !== "-" && dueDate < today && balance > 0.009) {
                      status = "Overdue";
                    } else {
                      status = "Issued";
                    }
                  }

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#0481A2] whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onPreviewInvoice(inv.id)}
                          className="hover:underline cursor-pointer"
                        >
                          {invNum}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {cId ? (
                          <Link href={`/clients/${cId}`} className="font-semibold text-[#1B3260] hover:underline">
                            {cName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-slate-800">{cName}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-600 whitespace-nowrap">{issueDate}</td>
                      <td className="py-2.5 px-2.5 text-slate-600 whitespace-nowrap">{dueDate}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono text-slate-700 whitespace-nowrap">
                        {formatINR(subtotal)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono text-slate-600 whitespace-nowrap">
                        {formatINR(tax)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                        {formatINR(total)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-emerald-700 whitespace-nowrap">
                        {formatINR(paid)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-rose-600 whitespace-nowrap">
                        {formatINR(balance)}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadge(
                            status
                          )}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv.id)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="Preview / Email Invoice"
                          >
                            <Eye size={13} />
                          </button>
                          <a
                            href={`/api/invoices/${inv.id}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            title="Download Invoice PDF"
                          >
                            <Download size={13} />
                          </a>
                          {onRecordPayment && balance > 0.009 && status !== "Cancelled" && status !== "Void" && (
                            <button
                              type="button"
                              onClick={() => onRecordPayment(inv)}
                              className="p-1.5 rounded-lg bg-[#243E76] text-white hover:bg-[#1b2f5b] cursor-pointer"
                              title="Record Payment"
                            >
                              <CreditCard size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {paged.length} of {filtered.length} invoices
          </span>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 border border-slate-200 rounded bg-white"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 border border-slate-200 rounded disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span>
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 border border-slate-200 rounded disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

