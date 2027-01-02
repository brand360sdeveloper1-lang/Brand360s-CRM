"use client";

import React, { forwardRef } from "react";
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
  forPdf?: boolean;
  canEditDeliverables?: boolean;
  onEditDeliverables?: (item: any, deliverables: string[]) => void;
}

/**
 * Shared A4 Tax Invoice layout used by InvoicePreviewModal (screen preview)
 * and crisp A4 PDF generation (Download PDF & Resend Email attachment).
 */
export const PrintableInvoiceDocument = forwardRef<HTMLDivElement, PrintableInvoiceDocumentProps>(
  function PrintableInvoiceDocument(
    { invoice, settings, forPdf = false, canEditDeliverables = false, onEditDeliverables },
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

    const clientContactLine = [client?.email, client?.phone]
      .filter((v) => v && String(v).trim() && String(v).trim() !== "-")
      .join(" • ");

    return (
      <div
        ref={ref}
        className={
          forPdf
            ? "w-full max-w-full box-border px-4 py-2 bg-white text-slate-800 font-sans space-y-3.5"
            : "max-w-[780px] mx-auto p-8 bg-white border border-slate-200 rounded-lg shadow-xs space-y-6 text-slate-800 font-sans"
        }
      >
        {/* Top Brand Accent Bar (PDF polish) */}
        {forPdf && <div className="h-1.5 w-full bg-[#243E76] rounded-full" />}

        {/* Invoice Header */}
        <div
          className={`pdf-avoid-break flex items-start justify-between gap-4 border-b-2 border-[#243E76] ${
            forPdf ? "pb-3" : "pb-5"
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="mb-1.5">
              <img
                src={BRAND_LOGO_BASE64 || "/logo.webp"}
                alt="BRAND 360s"
                className={forPdf ? "h-10 w-auto object-contain" : "h-12 w-auto object-contain"}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/logo.webp";
                }}
              />
            </div>
            <p className="text-[11px] text-slate-600 mt-1 leading-snug">
              {settingsData.company_address}
            </p>
            <div className="text-[10.5px] text-slate-600 mt-1 space-y-0.5">
              <p>
                <strong className="text-slate-800">GSTIN:</strong>{" "}
                <span className="font-mono">{settingsData.gstin}</span>{" "}
                <span className="text-slate-300 mx-1">|</span>{" "}
                <strong className="text-slate-800">PAN:</strong>{" "}
                <span className="font-mono">{settingsData.pan}</span>
              </p>
              {settingsData.cin && (
                <p>
                  <strong className="text-slate-800">CIN:</strong>{" "}
                  <span className="font-mono">{settingsData.cin}</span>
                </p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            {forPdf ? (
              <div className="inline-block">
                <svg width="114" height="26" viewBox="0 0 114 26" xmlns="http://www.w3.org/2000/svg">
                  <rect width="114" height="26" rx="4" fill="#243E76" />
                  <text
                    x="57"
                    y="13.5"
                    fill="#FFFFFF"
                    fontSize="11.5"
                    fontWeight="700"
                    letterSpacing="1.6"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="Nunito, system-ui, -apple-system, sans-serif"
                  >
                    TAX INVOICE
                  </text>
                </svg>
              </div>
            ) : (
              <span className="inline-block px-3 py-1 bg-[#243E76] text-white font-bold text-xs tracking-widest uppercase rounded">
                TAX INVOICE
              </span>
            )}
            <p className="font-mono text-sm font-bold text-slate-900 mt-1.5">
              {invoice.invoiceNumber || invoice.invoice_number}
            </p>
            <div className="text-[11px] text-slate-600 mt-1.5 space-y-0.5">
              <p>
                <strong className="text-slate-800">Invoice Date:</strong>{" "}
                <span className="font-number">{invoice.issueDate || invoice.issue_date || "-"}</span>
              </p>
              <p>
                <strong className="text-slate-800">Due Date:</strong>{" "}
                <span className="font-number">{invoice.dueDate || invoice.due_date || "-"}</span>
              </p>
              <p>
                <strong className="text-slate-800">Payment Terms:</strong>{" "}
                {invoice.paymentTerms || invoice.payment_terms || "Due on Receipt"}
              </p>
            </div>
          </div>
        </div>

        {/* Client / Bill To & Tax Identification */}
        <div
          className={`pdf-avoid-break grid grid-cols-2 gap-6 bg-slate-50 rounded-lg border border-slate-200 text-xs ${
            forPdf ? "p-3.5" : "p-4"
          }`}
        >
          <div className="min-w-0 break-words text-[11px] text-slate-700">
            <span className="font-bold text-[#0481A2] uppercase tracking-wider text-[10px] block mb-1.5">
              Billed To
            </span>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-600 shrink-0">Company</span>
                <span className="font-sans font-bold text-slate-900 text-right">
                  {client?.companyName || client?.company_name || "Client Company"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-600 shrink-0">Contact Person</span>
                <span className="text-slate-900 text-right">
                  {client?.contactPerson || client?.contact_person || "Finance Dept"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-600 shrink-0">Address</span>
                <span className="text-slate-700 text-right">
                  {client?.address || client?.city || "Tamil Nadu, India"}
                </span>
              </div>
              {clientContactLine && (
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold text-slate-600 shrink-0">Contact</span>
                  <span className="text-slate-600 text-right break-all">{clientContactLine}</span>
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 border-l border-slate-200 pl-6 text-[11px] text-slate-700 break-words">
            <span className="font-bold text-[#0481A2] uppercase tracking-wider text-[10px] block mb-1.5">
              Client Tax Identification
            </span>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-600 shrink-0">GSTIN</span>
                <span className="font-mono text-slate-900 text-right">
                  {client?.gstNumber || client?.gst_number || "Unregistered"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-600 shrink-0">PAN</span>
                <span className="font-mono text-slate-900 text-right">
                  {client?.panNumber || client?.pan_number || "Not Provided"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-600 shrink-0">Place of Supply</span>
                <span className="text-slate-900 text-right">
                  {client?.state || "Tamil Nadu"} (33)
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-slate-600 shrink-0">Billing Category</span>
                <span className="text-slate-900 font-medium text-right">
                  {invoice?.billingType || invoice?.billing_type || "Full Payment"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="rounded-lg border border-slate-200 overflow-hidden w-full">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#243E76] text-white font-semibold text-[11px]">
                <th className={`${forPdf ? "pt-[7px] pb-[10px]" : "py-2"} px-2.5 w-7`}>#</th>
                <th className={`${forPdf ? "pt-[7px] pb-[10px]" : "py-2"} px-2.5`}>Service Deliverable / Description</th>
                <th className={`${forPdf ? "pt-[7px] pb-[10px]" : "py-2"} px-2 text-center w-10`}>Qty</th>
                <th className={`${forPdf ? "pt-[7px] pb-[10px]" : "py-2"} px-2.5 text-right w-24`}>Unit Price</th>
                <th className={`${forPdf ? "pt-[7px] pb-[10px]" : "py-2"} px-2 text-right w-16 whitespace-nowrap`}>Tax Rate</th>
                <th className={`${forPdf ? "pt-[7px] pb-[10px]" : "py-2"} px-2.5 text-right w-24`}>Total (₹)</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-5 text-center text-slate-400">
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
                      <tr className={`align-top pdf-avoid-break ${idx > 0 ? "border-t border-slate-200" : ""}`}>
                        <td className="py-2 px-2.5 text-slate-500 font-number">{idx + 1}</td>
                        <td className="py-2 px-2.5">
                          <div className="font-semibold text-slate-900">{it.description}</div>
                        </td>
                        <td className="py-2 px-2 text-center font-number">{it.quantity || 1}</td>
                        <td className="py-2 px-2.5 text-right font-number whitespace-nowrap">
                          {formatINR(Number(it.unit_price) || 0)}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-600 font-number whitespace-nowrap">
                          {it.tax_rate || 18}%
                        </td>
                        <td className="py-2 px-2.5 text-right font-bold text-slate-900 font-number whitespace-nowrap">
                          {formatINR(Number(it.total) || 0)}
                        </td>
                      </tr>
                      {(deliverables.length > 0 ||
                        (!forPdf && canEditDeliverables && onEditDeliverables && it.id && !isGovernmentFee)) && (
                        <tr className="pdf-avoid-break">
                          <td colSpan={6} className={forPdf ? "px-2.5 pb-2.5 pt-0.5" : "px-3 pb-3 pt-0.5"}>
                            {deliverables.length > 0 && (
                              <div
                                className={`rounded-md border border-slate-200 bg-slate-50/80 w-full ${
                                  forPdf ? "p-2.5" : "p-2.5"
                                }`}
                              >
                                <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#243E76] mb-1.5">
                                  Deliverables Included
                                </div>
                                <ul
                                  className={
                                    forPdf
                                      ? "grid grid-cols-2 gap-x-5 gap-y-1 text-[10.5px] text-slate-700 font-normal"
                                      : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-[11px] text-slate-600 font-normal"
                                  }
                                >
                                  {deliverables.map((d: string, dIdx: number) => (
                                    <li key={dIdx} className="flex items-start gap-2 min-w-0 leading-[16px]">
                                      <span
                                        aria-hidden="true"
                                        className="text-[#0481A2] font-bold text-[13px] leading-[16px] shrink-0 select-none"
                                      >
                                        •
                                      </span>
                                      <span className="break-words leading-[16px]">{d}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {!forPdf && canEditDeliverables && onEditDeliverables && it.id && !isGovernmentFee && (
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
        </div>

        {/* Totals & Tax Breakdown */}
        <div className="pdf-avoid-break grid grid-cols-2 gap-5 pt-2 border-t border-slate-200">
          {/* Payment Instructions & Bank Details */}
          <div
            className={`bg-slate-50 border border-slate-200 rounded-lg text-[10.5px] space-y-1 self-start min-w-0 break-words ${
              forPdf ? "p-3" : "p-4"
            }`}
          >
            <h5 className="font-bold text-[#243E76] uppercase tracking-wider text-[10.5px] pb-1 border-b border-slate-200">
              Remittance / Bank Account Details
            </h5>
            <p>
              <strong className="text-slate-700">Bank:</strong> {settingsData.bank_name}
            </p>
            <p>
              <strong className="text-slate-700">A/C Name:</strong> {settingsData.account_holder_name}
            </p>
            <p>
              <strong className="text-slate-700">A/C No:</strong>{" "}
              <span className="font-mono font-bold text-slate-900">{settingsData.account_number}</span>
            </p>
            <p>
              <strong className="text-slate-700">IFSC Code:</strong>{" "}
              <span className="font-mono text-slate-900">{settingsData.ifsc}</span>
            </p>
            <p>
              <strong className="text-slate-700">UPI ID:</strong>{" "}
              <span className="font-mono text-[#0481A2] font-bold">{settingsData.upi_id}</span>
            </p>
          </div>

          {/* Financial Calculation Column */}
          <div className="space-y-1 text-[11.5px] min-w-0">
            <div className="flex justify-between py-0.5 border-b border-slate-100">
              <span className="text-slate-600">Service Fee:</span>
              <span className="font-semibold text-slate-800 font-number whitespace-nowrap">
                {formatINR(originalServiceAmount)}
              </span>
            </div>
            {(() => {
              const govtFeeVal =
                Number(invoice.govt_fee || 0) > 0
                  ? Number(invoice.govt_fee)
                  : Math.max(0, Math.round((totalAmount - negotiatedServiceAmount - taxAmount) * 100) / 100);
              return govtFeeVal > 0 ? (
                <div className="flex justify-between py-0.5 border-b border-slate-100">
                  <span className="text-slate-600">Government Fee (Pure Agent):</span>
                  <span className="font-semibold text-slate-800 font-number whitespace-nowrap">
                    {formatINR(govtFeeVal)}
                  </span>
                </div>
              ) : null;
            })()}
            {discountAmount > 0 && (
              <div className="flex justify-between py-0.5 border-b border-slate-100 text-emerald-700">
                <span>Discount:</span>
                <span className="font-semibold font-number whitespace-nowrap">
                  -{formatINR(discountAmount)}
                </span>
              </div>
            )}

            <div className="flex justify-between py-0.5 border-b border-slate-100">
              <span className="text-slate-600">Taxable Amount:</span>
              <span className="font-semibold text-slate-800 font-number whitespace-nowrap">
                {formatINR(negotiatedServiceAmount)}
              </span>
            </div>

            {/* GST Breakdown (CGST/SGST or IGST) */}
            {isInterState ? (
              <div className="flex justify-between py-0.5 border-b border-slate-100 text-slate-600">
                <span>Integrated GST (IGST @ {taxRate}%):</span>
                <span className="font-semibold font-number whitespace-nowrap">
                  {formatINR(taxAmount)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex justify-between py-0.5 border-b border-slate-100 text-slate-600">
                  <span>Central GST (CGST @ {taxRate / 2}%):</span>
                  <span className="font-semibold font-number whitespace-nowrap">
                    {formatINR(taxAmount / 2)}
                  </span>
                </div>
                <div className="flex justify-between py-0.5 border-b border-slate-100 text-slate-600">
                  <span>State GST (SGST @ {taxRate / 2}%):</span>
                  <span className="font-semibold font-number whitespace-nowrap">
                    {formatINR(taxAmount / 2)}
                  </span>
                </div>
              </>
            )}

            <div className="flex justify-between py-1.5 border-b-2 border-[#243E76] text-sm font-bold text-[#243E76]">
              <span>Total Invoice Value:</span>
              <span className="font-number whitespace-nowrap">{formatINR(totalAmount)}</span>
            </div>

            <div className="flex justify-between py-0.5 text-slate-600">
              <span>Amount Paid / Credited:</span>
              <span className="font-semibold text-emerald-700 font-number whitespace-nowrap">
                {formatINR(amountPaid)}
              </span>
            </div>

            <div
              className={`flex justify-between items-center px-2.5 rounded text-xs font-bold ${
                forPdf ? "pt-[5px] pb-[8px]" : "py-1.5"
              } ${
                balanceDue > 0
                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              }`}
            >
              <span>{balanceDue > 0 ? "Balance Payable:" : "Status:"}</span>
              <span className="font-number whitespace-nowrap">
                {balanceDue > 0 ? formatINR(balanceDue) : "Paid in Full"}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Grid: Trust QR (Left) + Payment Receipts & Allocation History (Right) */}
        <div
          className={`pdf-avoid-break pt-3 border-t border-slate-200 grid ${
            forPdf ? "grid-cols-[128px_1fr]" : "grid-cols-1 md:grid-cols-[165px_1fr]"
          } gap-4 items-start`}
        >
          {/* BRAND360s Trust QR Section */}
          <div className="rounded-lg border border-slate-200 overflow-hidden bg-white">
            <img
              src="/brand360s-trust-qr.jpeg"
              alt="BRAND360s Trust QR — Your trusted partner."
              className="w-full h-auto object-contain block"
            />
          </div>

          {/* Payment Receipts & Allocation History */}
          <div className="min-w-0">
            {invoice.allocations && invoice.allocations.length > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h5 className="font-bold text-[#243E76] uppercase tracking-wider text-[10.5px]">
                    Payment Receipts &amp; Allocation History
                  </h5>
                  <span className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                    Total Credited: <strong className="text-emerald-700">{formatINR(amountPaid)}</strong>
                  </span>
                </div>
                <div className={forPdf ? "rounded border border-slate-200 overflow-hidden" : "overflow-x-auto rounded border border-slate-200"}>
                  <table className="w-full text-left text-[10.5px] border-collapse bg-slate-50/50">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                        <th className="py-1.5 px-2">Date</th>
                        <th className="py-1.5 px-2">Method</th>
                        <th className="py-1.5 px-2">Ref / UTR</th>
                        <th className="py-1.5 px-2 text-center">Status</th>
                        <th className="py-1.5 px-2 text-right font-bold">Allocated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {invoice.allocations.map((alloc: any, idx: number) => {
                        const pay = alloc.payment || {};
                        const allocAmt = Number(alloc.allocated_amount) || 0;
                        return (
                          <tr key={alloc.id || idx}>
                            <td className="py-1.5 px-2 font-medium text-slate-800 font-number whitespace-nowrap">
                              {pay.payment_date || alloc.created_at?.split("T")[0] || "-"}
                            </td>
                            <td className="py-1.5 px-2 text-slate-600">
                              {pay.payment_method || "Bank Transfer"}
                            </td>
                            <td className="py-1.5 px-2 font-mono text-[9.5px] text-slate-500 break-all">
                              {pay.transaction_ref || "-"}
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <span
                                style={forPdf ? { paddingTop: "2px", paddingBottom: "4px", lineHeight: 1.1 } : undefined}
                                className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-semibold border ${
                                  pay.status === "Verified"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                              >
                                {pay.status || "Verified"}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-right font-bold text-emerald-700 font-number whitespace-nowrap">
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
              <div className="p-3 rounded-lg bg-slate-50/70 border border-slate-100 text-[10.5px] text-slate-500 italic">
                No payment allocations recorded yet. Kindly share UTR / transaction reference upon remittance.
              </div>
            )}
          </div>
        </div>

        {/* Terms and Signature */}
        <div
          className={`pdf-avoid-break border-t border-slate-200 text-[9.5px] text-slate-600 space-y-4 ${
            forPdf ? "pt-3" : "pt-5"
          }`}
        >
          <div>
            <strong className="block text-slate-800 uppercase tracking-wider text-[10px] mb-1.5">
              Terms &amp; Conditions
            </strong>
            <ol className="grid grid-cols-2 gap-x-6 gap-y-1 list-decimal list-inside leading-snug">
              <li>
                <strong className="text-slate-700">Payment Terms:</strong> Payment is due within 15/30 days of the invoice date via bank transfer, NEFT, RTGS, or UPI.
              </li>
              <li>
                <strong className="text-slate-700">Government Fees:</strong> Filing, registration, domain, and hosting fees must be paid 100% in advance.
              </li>
              <li>
                <strong className="text-slate-700">Third-Party Costs:</strong> Ad budgets, stock media, plugins, and software subscriptions are billed separately or funded in advance.
              </li>
              <li>
                <strong className="text-slate-700">Late Payments:</strong> Overdue amounts attract 1.5% monthly interest. Services may be paused until payment is cleared.
              </li>
              <li>
                <strong className="text-slate-700">Client Delays:</strong> We are not responsible for penalties or missed deadlines caused by delayed approvals, documents, or payments.
              </li>
              <li>
                <strong className="text-slate-700">No Guarantees:</strong> Government approvals, registrations, search rankings, and campaign results are not guaranteed.
              </li>
              <li>
                <strong className="text-slate-700">Ownership:</strong> Website code, designs, assets, and credentials are transferred only after full payment.
              </li>
              <li>
                <strong className="text-slate-700">Scope &amp; Revisions:</strong> Additional revisions, filings, or services beyond the agreed scope are charged separately.
              </li>
              <li>
                <strong className="text-slate-700">Taxes &amp; TDS:</strong> GST applies as specified. Applicable TDS must be deposited on time, with the certificate shared promptly.
              </li>
              <li>
                <strong className="text-slate-700">Invoice Disputes:</strong> Discrepancies must be reported in writing within 7 days. E&amp;OE applies.
              </li>
              <li>
                <strong className="text-slate-700">Jurisdiction:</strong> All disputes are subject to Chennai, Tamil Nadu jurisdiction.
              </li>
            </ol>
          </div>

          <div className="flex items-end justify-end gap-5 pt-2">
            {balanceDue <= 0 && (
              <div className="select-none pointer-events-none -rotate-12 opacity-90" aria-label="Paid Seal">
                <svg width="88" height="88" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <path id="paid-top-arc" d="M 22,60 A 38,38 0 1,1 98,60" />
                    <path id="paid-bottom-arc" d="M 22,64 A 38,38 0 0,0 98,64" />
                  </defs>
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#164495" strokeWidth="3.5" />
                  <circle cx="60" cy="60" r="49" fill="none" stroke="#164495" strokeWidth="1.2" />
                  <circle cx="60" cy="60" r="30" fill="none" stroke="#164495" strokeWidth="1.8" />
                  <text fill="#164495" fontSize="13.5" fontWeight="900" fontFamily="sans-serif" letterSpacing="1.5">
                    <textPath href="#paid-top-arc" startOffset="50%" textAnchor="middle">
                      BRAND 360s
                    </textPath>
                  </text>
                  <text fill="#164495" fontSize="12.5" fontWeight="900" fontFamily="sans-serif" letterSpacing="2">
                    <textPath href="#paid-bottom-arc" startOffset="50%" textAnchor="middle">
                      INDIA
                    </textPath>
                  </text>
                  <text x="19" y="64" fill="#164495" fontSize="10" textAnchor="middle">★</text>
                  <text x="101" y="64" fill="#164495" fontSize="10" textAnchor="middle">★</text>
                  <text
                    x="60"
                    y="66"
                    fill="#164495"
                    fontSize="18"
                    fontWeight="900"
                    fontFamily="serif"
                    textAnchor="middle"
                    letterSpacing="1.2"
                  >
                    PAID
                  </text>
                </svg>
              </div>
            )}
            <div className="text-right flex flex-col justify-end items-end">
              <div className="w-40 border-b border-slate-400 pb-1 mb-1 font-bold text-slate-800 text-xs">
                {settingsData.company_name}
              </div>
              <span className="font-medium text-slate-700">Authorized Signatory</span>
              <span className="text-[9px] text-slate-400">Electronically generated tax invoice</span>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
