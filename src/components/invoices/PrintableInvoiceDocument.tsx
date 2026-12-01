"use client";

import React, { forwardRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { getServiceDeliverables } from "@/lib/constants/service-deliverables";
import { BRAND_LOGO_BASE64 } from "@/lib/brandLogoBase64";

export const DEFAULT_INVOICE_SETTINGS = {
  company_name: "BRAND 360s",
  company_address: "1531/A Anna Nagar, Thondi Road, Sivaganga, Tamil Nadu 630561",
  gstin: "33AAAAA0000A1Z5",
  pan: "ABCDE1234F",
  bank_name: "HDFC Bank",
  account_number: "50200088991122",
  ifsc: "HDFC0001234",
  account_holder_name: "BRAND 360S PRIVATE LIMITED",
  upi_id: "brand360s@hdfcbank",
  terms_conditions: "1. Payments must be cleared by due date. 2. Disputes subject to Sivaganga jurisdiction.",
  authorized_signatory: "Managing Director",
};

interface PrintableInvoiceDocumentProps {
  invoice: any;
  settings?: any;
  canEditDeliverables?: boolean;
  onEditDeliverables?: (item: any, deliverables: string[]) => void;
}

/**
 * Shared A4 Tax Invoice layout used by InvoicePreviewModal (preview & Download PDF)
 * and offscreen PDF capture for Resend email attachments.
 */
export const PrintableInvoiceDocument = forwardRef<HTMLDivElement, PrintableInvoiceDocumentProps>(
  function PrintableInvoiceDocument(
    { invoice, settings, canEditDeliverables = false, onEditDeliverables },
    ref
  ) {
    const client = invoice?.client || {};
    const items = invoice?.items || [];
    const settingsData = settings || DEFAULT_INVOICE_SETTINGS;

    const isInterState = Boolean(client?.state && !client.state.toLowerCase().includes("tamil nadu"));
    const subtotal = Number(invoice?.subtotal) || 0;
    const discountAmount = Number(invoice?.discountAmount || invoice?.discount_amount) || 0;
    const negotiatedServiceAmount = subtotal;
    const originalServiceAmount = discountAmount > 0 ? subtotal + discountAmount : subtotal;
    const taxRate = Number(invoice?.taxRate || invoice?.tax_rate) || 18;
    const taxAmount = Number(invoice?.taxAmount || invoice?.tax_amount) || 0;
    const totalAmount = Number(invoice?.totalAmount || invoice?.total_amount) || 0;
    const discountPct =
      discountAmount > 0 && originalServiceAmount > 0
        ? Math.round((discountAmount / originalServiceAmount) * 10000) / 100
        : 0;
    const validAllocations = Array.isArray(invoice?.allocations)
      ? invoice.allocations.filter((alloc: any) => {
          const pmt = Array.isArray(alloc?.payment) ? alloc.payment[0] : alloc?.payment;
          if (!pmt) return true;
          return !["Reversed", "Failed", "Cancelled", "Deleted", "Rejected", "Pending"].includes(pmt.status);
        })
      : [];
    const amountPaid =
      Math.round(
        validAllocations.reduce(
          (sum: number, alloc: any) => sum + (Number(alloc?.allocated_amount ?? alloc?.amount) || 0),
          0
        ) * 100
      ) / 100;
    const balanceDue = Math.max(0, Math.round((totalAmount - amountPaid) * 100) / 100);

    return (
      <div
        ref={ref}
        className="max-w-[780px] mx-auto p-8 bg-white border border-slate-200 rounded-lg shadow-xs space-y-6 text-slate-800 font-sans"
        style={{ minHeight: "1050px" }}
      >
        {/* Invoice Header */}
        <div className="flex items-start justify-between pb-6 border-b-2 border-[#243E76]">
          <div>
            <div className="mb-2">
              <img
                src={BRAND_LOGO_BASE64 || "/logo.webp"}
                alt="BRAND 360s"
                className="h-12 sm:h-14 w-auto object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/logo.webp";
                }}
              />
            </div>
            <p className="text-[11px] text-slate-500 max-w-xs mt-1.5 leading-relaxed">
              {settingsData.company_address}
            </p>
            <div className="text-[11px] text-slate-600 mt-1 space-y-0.5">
              <p>
                <strong>GSTIN:</strong> {settingsData.gstin} | <strong>PAN:</strong> {settingsData.pan}
              </p>
              {settingsData.cin && (
                <p>
                  <strong>CIN:</strong> {settingsData.cin}
                </p>
              )}
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block px-3 py-1 bg-[#243E76] text-white font-bold text-sm tracking-wider uppercase rounded">
              TAX INVOICE
            </span>
            <p className="font-mono text-sm font-bold text-slate-900 mt-2">
              {invoice.invoiceNumber || invoice.invoice_number}
            </p>
            <div className="text-xs text-slate-600 mt-2 space-y-0.5">
              <p>
                <strong>Invoice Date:</strong> {invoice.issueDate || invoice.issue_date}
              </p>
              <p>
                <strong>Due Date:</strong> {invoice.dueDate || invoice.due_date}
              </p>
              <p>
                <strong>Payment Terms:</strong> {invoice.paymentTerms || invoice.payment_terms || "Due on Receipt"}
              </p>
            </div>
          </div>
        </div>

        {/* Client / Bill To & Ship To Details */}
        <div className="grid grid-cols-2 gap-6 p-4 bg-slate-50 rounded-lg border border-slate-100 text-xs">
          <div>
            <span className="font-bold text-[#0481A2] uppercase tracking-wider text-[10px] block mb-1">
              Billed To
            </span>
            <h4 className="font-bold text-slate-900 text-sm">
              {client?.companyName || client?.company_name || "Client Company"}
            </h4>
            <p className="text-slate-600 mt-0.5">
              Attn: {client?.contactPerson || client?.contact_person || "Finance Dept"}
            </p>
            <p className="text-slate-500 mt-0.5">{client?.address || client?.city || "Tamil Nadu, India"}</p>
            <p className="text-slate-500 mt-0.5">
              {client?.email || "-"} • {client?.phone || "-"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="font-bold text-[#0481A2] uppercase tracking-wider text-[10px] block mb-1">
              Client Tax Identification
            </span>
            <p>
              <strong>GSTIN:</strong> {client?.gstNumber || client?.gst_number || "Unregistered"}
            </p>
            <p>
              <strong>PAN:</strong> {client?.panNumber || client?.pan_number || "Not Provided"}
            </p>
            <p>
              <strong>Place of Supply:</strong> {client?.state || "Tamil Nadu"} (33)
            </p>
            <p>
              <strong>Billing Category:</strong> {invoice?.billingType || invoice?.billing_type || "Full Payment"}
            </p>
          </div>
        </div>

        {/* Line Items Table */}
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#243E76] text-white font-semibold">
              <th className="py-2.5 px-3 rounded-l">#</th>
              <th className="py-2.5 px-3">Service Deliverable / Description</th>
              <th className="py-2.5 px-3 text-center">Qty</th>
              <th className="py-2.5 px-3 text-right">Unit Price</th>
              <th className="py-2.5 px-3 text-right">Tax Rate</th>
              <th className="py-2.5 px-3 text-right rounded-r">Total (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  Standard Client Professional Services
                </td>
              </tr>
            ) : (
              items.map((it: any, idx: number) => {
                const isGovernmentFee = /government\s+(filing\s+)?fee|pure\s+agent\s+reimbursement/i.test(
                  String(it.description || "")
                );
                const deliverables = isGovernmentFee
                  ? []
                  : Array.isArray(it.deliverables)
                    ? it.deliverables
                    : getServiceDeliverables(it.description);
                return (
                  <React.Fragment key={it.id || idx}>
                    <tr className="align-top break-inside-avoid">
                      <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{it.description}</div>
                      </td>
                      <td className="py-3 px-3 text-center">{it.quantity || 1}</td>
                      <td className="py-3 px-3 text-right">{formatINR(Number(it.unit_price) || 0)}</td>
                      <td className="py-3 px-3 text-right text-slate-600">{it.tax_rate || 18}%</td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900">
                        {formatINR(Number(it.total) || 0)}
                      </td>
                    </tr>
                    {(deliverables.length > 0 || (canEditDeliverables && onEditDeliverables && it.id && !isGovernmentFee)) && (
                      <tr className="break-inside-avoid border-t-0">
                        <td colSpan={6} className="px-3 pb-3 pt-0">
                          {deliverables.length > 0 && (
                            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-2.5 w-full">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-[#243E76] mb-1.5">
                                Deliverables Included
                              </div>
                              <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-[11px] text-slate-600 font-normal">
                                {deliverables.map((d: string, dIdx: number) => (
                                  <li key={dIdx} className="flex items-start gap-1.5">
                                    <CheckCircle2 size={12} className="text-[#0481A2] shrink-0 mt-0.5" />
                                    <span>{d}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {canEditDeliverables && onEditDeliverables && it.id && !isGovernmentFee && (
                            <button
                              type="button"
                              data-html2canvas-ignore="true"
                              onClick={() => onEditDeliverables(it, deliverables)}
                              className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-[#0481A2] bg-cyan-50 hover:bg-cyan-100 rounded border border-cyan-200 transition-colors cursor-pointer print:hidden"
                            >
                              Edit Deliverables
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>

        {/* Totals & Tax Breakdown */}
        <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-200">
          {/* Payment Instructions & Bank Details */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-[11px] space-y-1.5">
            <h5 className="font-bold text-[#243E76] uppercase tracking-wider text-[11px]">
              Remittance / Bank Account Details
            </h5>
            <p>
              <strong>Bank:</strong> {settingsData.bank_name}
            </p>
            <p>
              <strong>A/C Name:</strong> {settingsData.account_holder_name}
            </p>
            <p>
              <strong>A/C No:</strong> <span className="font-mono font-bold">{settingsData.account_number}</span>
            </p>
            <p>
              <strong>IFSC Code:</strong> <span className="font-mono">{settingsData.ifsc}</span>
            </p>
            <p>
              <strong>UPI ID:</strong>{" "}
              <span className="font-mono text-[#0481A2] font-bold">{settingsData.upi_id}</span>
            </p>
          </div>

          {/* Financial Calculation Column */}
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Service Fee:</span>
              <span className="font-semibold text-slate-800">{formatINR(originalServiceAmount)}</span>
            </div>
            {(() => {
              const govtFeeVal =
                Number(invoice.govt_fee || 0) > 0
                  ? Number(invoice.govt_fee)
                  : Math.max(0, Math.round((totalAmount - negotiatedServiceAmount - taxAmount) * 100) / 100);
              return govtFeeVal > 0 ? (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Government Fee (Pure Agent Reimbursement):</span>
                  <span className="font-semibold text-slate-800">{formatINR(govtFeeVal)}</span>
                </div>
              ) : null;
            })()}
            {discountAmount > 0 && (
              <div className="flex justify-between py-1 border-b border-slate-100 text-emerald-700">
                <span>Discount ({discountPct}%):</span>
                <span className="font-semibold">-{formatINR(discountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-600">Taxable Amount:</span>
              <span className="font-semibold text-slate-800">{formatINR(negotiatedServiceAmount)}</span>
            </div>

            {/* GST Breakdown (CGST/SGST or IGST) */}
            {isInterState ? (
              <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                <span>Integrated GST (IGST @ {taxRate}%):</span>
                <span className="font-semibold">{formatINR(taxAmount)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                  <span>Central GST (CGST @ {taxRate / 2}%):</span>
                  <span className="font-semibold">{formatINR(taxAmount / 2)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                  <span>State GST (SGST @ {taxRate / 2}%):</span>
                  <span className="font-semibold">{formatINR(taxAmount / 2)}</span>
                </div>
              </>
            )}

            <div className="flex justify-between py-2 border-b-2 border-slate-900 text-base font-bold text-[#243E76]">
              <span>Total Invoice Value:</span>
              <span>{formatINR(totalAmount)}</span>
            </div>

            <div className="flex justify-between py-1 text-slate-600">
              <span>Amount Paid / Credited:</span>
              <span className="font-semibold text-emerald-700">{formatINR(amountPaid)}</span>
            </div>

            <div className="flex justify-between py-2 bg-rose-50 px-2 rounded text-sm font-bold text-rose-700">
              <span>Balance Payable:</span>
              <span>{formatINR(balanceDue)}</span>
            </div>
          </div>
        </div>

        {/* Bottom Grid: Trust QR (Left) + Payment Receipts & Allocation History (Right) */}
        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-[170px_1fr] gap-6 items-start break-inside-avoid">
          {/* BRAND360s Trust QR Section */}
          <div className="rounded-lg border border-slate-200 overflow-hidden bg-white">
            <img
              src="/brand360s-trust-qr.jpeg"
              alt="BRAND360s Trust QR — Your trusted partner."
              className="w-full h-auto object-contain block"
            />
          </div>

          {/* Payment Receipts & Allocation History */}
          <div>
            {invoice.allocations && invoice.allocations.length > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-bold text-[#243E76] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-emerald-600" />
                    <span>Payment Receipts &amp; Allocation History</span>
                  </h5>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Total Credited: <strong className="text-emerald-700">{formatINR(amountPaid)}</strong>
                  </span>
                </div>
                <div className="overflow-x-auto rounded border border-slate-200">
                  <table className="w-full text-left text-[11px] border-collapse bg-slate-50/50">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                        <th className="py-1.5 px-2.5">Date</th>
                        <th className="py-1.5 px-2.5">Method</th>
                        <th className="py-1.5 px-2.5">Reference / UTR</th>
                        <th className="py-1.5 px-2.5 text-center">Status</th>
                        <th className="py-1.5 px-2.5 text-right font-bold">Allocated Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {invoice.allocations.map((alloc: any, idx: number) => {
                        const pay = alloc.payment || {};
                        const allocAmt = Number(alloc.allocated_amount) || 0;
                        return (
                          <tr key={alloc.id || idx} className="hover:bg-slate-50 transition-colors">
                            <td className="py-1.5 px-2.5 font-medium text-slate-800">
                              {pay.payment_date || alloc.created_at?.split("T")[0] || "-"}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-600">{pay.payment_method || "Bank Transfer"}</td>
                            <td className="py-1.5 px-2.5 font-mono text-[10px] text-slate-500">
                              {pay.transaction_ref || "-"}
                            </td>
                            <td className="py-1.5 px-2.5 text-center">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-semibold border ${
                                  pay.status === "Verified"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                              >
                                {pay.status || "Verified"}
                              </span>
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-bold text-emerald-700 font-sans font-number">
                              +{formatINR(allocAmt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 italic py-2">
                No payment allocations recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Terms and Signature */}
        <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-6 text-[10px] text-slate-500">
          <div>
            <strong className="block text-slate-700 uppercase mb-1">Terms &amp; Conditions</strong>
            <p className="leading-relaxed">{invoice.terms || settingsData.terms_conditions}</p>
          </div>

          <div className="text-right flex flex-col justify-end items-end">
            <div className="w-36 border-b border-slate-400 pb-1 mb-1 font-bold text-slate-800 text-xs">
              {settingsData.company_name}
            </div>
            <span>Authorized Signatory</span>
            <span className="text-[9px] text-slate-400">Electronically generated tax invoice</span>
          </div>
        </div>
      </div>
    );
  }
);
