"use client";

import React, { forwardRef } from "react";
import { formatINR, numberToWordsINR } from "@/lib/utils";
import { PaymentReceiptDetails } from "@/app/actions/receipts";

interface PrintableReceiptDocumentProps {
  receipt: PaymentReceiptDetails;
  settings?: any;
  forPdf?: boolean;
}

/**
 * Crisp inline vector dark-mode BRAND 360s logo so html2canvas / PDF export
 * renders razor-sharp edges without external SVG loading glitches.
 */
function Brand360sDarkLogoSvg({ width = 128 }: { width?: number }) {
  const height = Math.round((width * 83.15) / 209.36);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 209.36 83.15"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="BRAND 360s"
    >
      <g>
        <path
          fill="#f8f9fa"
          fillRule="evenodd"
          d="M10,52.99H0v-22.84h8.89c1.55,0,2.88.19,4,.56,1.12.37,1.97.87,2.53,1.5,1.02,1.18,1.54,2.51,1.54,3.99,0,1.79-.58,3.12-1.73,3.99-.39.31-.66.5-.82.57-.15.08-.42.2-.82.38,1.42.3,2.54.94,3.38,1.91.84.97,1.26,2.17,1.26,3.61,0,1.59-.54,3-1.63,4.22-1.26,1.42-3.46,2.12-6.6,2.12h0ZM5.1,39.4h2.42c1.42,0,2.47-.15,3.15-.46.69-.31,1.03-.96,1.03-1.98s-.32-1.68-.95-2.01c-.63-.33-1.7-.49-3.2-.49h-2.45v4.93h0ZM5.1,48.68h3.5c1.46,0,2.55-.18,3.28-.54.73-.36,1.09-1.07,1.09-2.12s-.39-1.75-1.16-2.09c-.77-.34-2.01-.51-3.71-.51h-3.01v5.26Z"
        />
        <path
          fill="#f8f9fa"
          fillRule="evenodd"
          d="M41.04,37.73c0,3.66-1.45,6.02-4.35,7.09l5.78,8.17h-6.27l-5.06-7.29h-3.53v7.29h-5.1v-22.84h8.66c3.55,0,6.08.6,7.6,1.8s2.27,3.13,2.27,5.78h0ZM31.34,41.3c1.74,0,2.93-.28,3.56-.85.63-.57.95-1.46.95-2.7s-.33-2.07-.98-2.53c-.65-.46-1.8-.69-3.43-.69h-3.82v6.76h3.73Z"
        />
        <polygon
          fill="#f8f9fa"
          points="90.08 30.15 95.18 30.15 95.18 52.99 90.08 52.99 79.2 38.68 79.2 52.99 74.1 52.99 74.1 30.15 78.87 30.15 90.08 44.86 90.08 30.15"
        />
        <path
          fill="#f8f9fa"
          fillRule="evenodd"
          d="M108.87,30.15c4.07,0,7.2,1,9.38,2.99,2.18,1.99,3.27,4.77,3.27,8.32s-1.06,6.36-3.19,8.43c-2.12,2.07-5.36,3.1-9.72,3.1h-7.81v-22.84h8.07ZM109.13,48.48c2.33,0,4.12-.59,5.38-1.76,1.25-1.18,1.88-2.89,1.88-5.13s-.63-3.97-1.88-5.18-3.18-1.81-5.77-1.81h-2.84v13.89h3.24Z"
        />
        <circle fill="#007ea0" cx="167.79" cy="41.57" r="41.57" />
        <path
          fill="#f8f9fa"
          fillRule="evenodd"
          d="M140.31,53.98c5.64,0,9.18-3.22,9.18-7.25,0-2.9-1.7-5.14-4.6-5.8v-.09c2.3-.79,3.94-2.49,3.94-5.3,0-3.53-3.06-6.37-8.23-6.37-3.97,0-6.68,1.58-8.1,4.04-.22.41-.38.85-.38,1.36,0,1.45,1.2,2.65,2.68,2.65,1.07,0,1.99-.69,2.4-1.61.6-1.29,1.64-1.95,3.09-1.95,1.61,0,2.9.98,2.9,2.74,0,1.99-1.39,2.74-3.06,2.74h-.54c-1.07,0-1.95.88-1.95,1.95,0,.22.03.41.09.63.41,1.17,1.51,2.05,2.77,1.92,1.7-.22,3.22.79,3.22,2.81,0,1.8-1.32,3.09-3.44,3.09-1.58,0-2.71-.66-3.37-2.21-.41-1.01-1.39-1.73-2.55-1.73-1.54,0-2.81,1.26-2.81,2.77,0,.5.09,1.04.32,1.42,1.42,2.49,4.23,4.19,8.45,4.19Z"
        />
        <path
          fill="#f8f9fa"
          fillRule="evenodd"
          d="M160.96,53.92c5.74,0,9.21-3.78,9.21-8.36,0-5.3-3.56-7.6-7.63-7.6-2.74,0-4.23.82-5.45,2.21h-.06c.28-4.38,2.05-6.62,4.29-6.62,1.13,0,1.99.41,2.65,1.45.44.73,1.26,1.2,2.18,1.2,1.42,0,2.59-1.14,2.59-2.55,0-.63-.19-1.2-.54-1.64-1.36-1.67-3.41-2.81-6.65-2.81-5.8,0-10.28,4.19-10.28,13.59,0,7.66,3.85,11.13,9.71,11.13h0ZM160.99,49.5c-2.24,0-3.53-1.48-3.53-3.63s1.39-3.66,3.53-3.66,3.53,1.51,3.53,3.66-1.39,3.63-3.53,3.63Z"
        />
        <path
          fill="#f8f9fa"
          fillRule="evenodd"
          d="M181.71,53.98c6.31,0,9.96-4.04,9.96-12.39s-3.59-12.39-9.9-12.39-9.96,4.13-9.96,12.39,3.5,12.39,9.9,12.39h0ZM181.74,49.53c-2.52,0-3.82-2.14-3.82-7.95s1.39-7.95,3.82-7.95,3.81,2.14,3.81,7.95-1.45,7.95-3.81,7.95Z"
        />
        <path
          fill="#f8f9fa"
          fillRule="evenodd"
          d="M198.34,53.94c3.96,0,5.7-1.74,5.7-4.2,0-1.98-1.12-3.01-3.76-3.56l-1.72-.35c-.97-.2-1.36-.42-1.36-.92,0-.64.59-.95,1.52-.95s1.3.33,1.54.66c.31.4.7.73,1.36.73.9,0,1.65-.64,1.65-1.74,0-1.72-2.42-2.33-4.49-2.33-3.26,0-5.43,1.56-5.43,4.11,0,1.96,1.3,2.99,4,3.54l1.5.31c1.08.22,1.28.51,1.28.95,0,.73-.57,1.06-1.69,1.06s-1.34-.31-1.72-.77c-.35-.42-.73-.73-1.36-.73-1.08,0-1.74.88-1.74,1.8,0,1.83,2.44,2.4,4.73,2.4Z"
        />
        <polygon fill="#f8f9fa" points="51.21 41.22 54.45 47.05 51.27 52.99 44.97 52.99 51.21 41.22" />
        <polygon fill="#f8f9fa" points="58.35 39.75 55.37 45.33 52.23 39.3 58.27 27.91 64.47 39.55 61.39 45.45 58.35 39.75" />
        <polygon fill="#f8f9fa" points="65.49 41.46 71.63 52.99 65.42 52.99 62.32 47.06 65.49 41.46" />
        <polygon fill="#f8f9fa" points="54.83 47.04 58.29 44.6 61.79 47.05 58.31 49.49 54.83 47.04" />
      </g>
    </svg>
  );
}

/**
 * Shared A4 Payment Receipt layout used by PaymentReceiptModal (screen preview)
 * and crisp A4 PDF generation (Download PDF & Resend Email attachment).
 */
export const PrintableReceiptDocument = forwardRef<HTMLDivElement, PrintableReceiptDocumentProps>(
  function PrintableReceiptDocument({ receipt, settings, forPdf = false }, ref) {
    const company = {
      name: settings?.company_name || "BRAND 360S PRIVATE LIMITED",
      address:
        settings?.company_address ||
        "2nd Floor, Innovation Hub, Madurai Main Road, Sivaganga, TN - 630561",
      gstin: settings?.gstin || "33AAAAA0000A1Z5",
      pan: settings?.pan || "AAAAA0000A",
      authorizedSignatory: settings?.authorized_signatory || "Managing Director",
    };

    const amountInWords = numberToWordsINR(receipt.amountReceived);
    const snaps = Array.isArray(receipt.allocationSnapshots) ? receipt.allocationSnapshots : [];
    const invBalance = receipt.invoice ? Number(receipt.invoice.balanceDue) : null;
    const invPaid = receipt.invoice ? Number(receipt.invoice.amountPaid) : 0;
    const isPartiallyPaid =
      snaps.length > 0
        ? snaps.some((s: any) => Number(s.remainingBalance) > 0.009)
        : invBalance !== null && invBalance > 0.009 && invPaid > 0;
    const stampSrc = isPartiallyPaid ? "/Partially Paid Stamp.png" : "/PAID Stamp.png";
    const stampAlt = isPartiallyPaid ? "Partially Paid" : "Paid in Full";

    return (
      <div
        ref={ref}
        className={
          forPdf
            ? "w-full max-w-full box-border bg-white text-slate-800 font-sans border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
            : "bg-white rounded-2xl shadow-sm border border-slate-200/90 w-full max-w-2xl text-slate-800 font-sans relative flex flex-col justify-between h-auto self-start"
        }
      >
        <div>
          {/* 1. Curved #243E76 Brand Header */}
          <div
            className={`relative bg-[#243E76] text-white px-7 ${
              forPdf ? "pt-6 pb-9" : "pt-6 pb-10 rounded-t-2xl"
              } overflow-hidden pdf-avoid-break`}
          >
            <div className="flex justify-between items-start relative z-10">
              <div>
                <Brand360sDarkLogoSvg width={126} />
              </div>
              <div className="text-right">
                <h2 className="text-2xl sm:text-3xl font-black tracking-wide uppercase">RECEIPT</h2>
                <p className="text-xs text-sky-100 font-mono mt-1">
                  Receipt No: <strong className="text-white">{receipt.receiptNumber}</strong>
                </p>
              </div>
            </div>
            <svg
              width="1440"
              height="90"
              viewBox="0 0 1440 90"
              className="absolute -bottom-[1px] left-0 w-full h-7 pointer-events-none"
              preserveAspectRatio="none"
            >
              <path
                fill="#ffffff"
                d="M0,32 C360,95 1080,-10 1440,48 L1440,92 L0,92 Z"
              />
            </svg>
          </div>

          <div className={forPdf ? "px-7 pb-5 pt-2" : "px-7 pb-6 pt-3"}>
            {/* 2. Receipt To / From */}
            <div className="pdf-avoid-break grid grid-cols-2 gap-6 pb-4 border-b border-slate-200 text-xs">
              <div>
                <span className="text-[11px] font-bold text-[#0481A2] uppercase tracking-wider block mb-1">
                  Receipt To:
                </span>
                <p className="font-bold text-slate-900 text-sm leading-snug">
                  {receipt.client?.companyName}
                </p>
                {receipt.client?.clientCode && (
                  <p className="text-[11px] text-slate-600 mt-0.5 font-mono">
                    {receipt.client.clientCode}
                  </p>
                )}
                {receipt.client?.phone && (
                  <p className="text-[11px] text-slate-600 mt-0.5 font-number">{receipt.client.phone}</p>
                )}
                {receipt.client?.address && (
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {receipt.client.address}
                  </p>
                )}
                {receipt.client?.email && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{receipt.client.email}</p>
                )}
              </div>

              <div className="text-right">
                <span className="text-[11px] font-bold text-[#0481A2] uppercase tracking-wider block mb-1">
                  From:
                </span>
                <p className="font-bold text-slate-900 text-sm leading-snug">{company.name}</p>
                {settings?.phone && (
                  <p className="text-[11px] text-slate-600 mt-0.5 font-number">{settings.phone}</p>
                )}
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{company.address}</p>
                {settings?.email && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{settings.email}</p>
                )}
                {company.gstin && (
                  <p className="text-[10px] font-mono text-slate-500 mt-0.5">GSTIN: {company.gstin}</p>
                )}
              </div>
            </div>

            {/* Date & Payment Method Bar */}
            <div className="pdf-avoid-break flex flex-wrap items-center justify-between gap-2 py-3 text-xs text-slate-700">
              <div>
                <span className="font-bold text-slate-900">Receipt Date:</span>{" "}
                <span className="font-number">{receipt.paymentDate}</span>
              </div>
              <div>
                <span className="font-bold text-slate-900">Payment Method:</span>{" "}
                <span>{receipt.paymentMethod}</span>
              </div>
            </div>

            {/* 3. Payment Description Table */}
            <div className="pdf-avoid-break mt-1 mb-4 overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#243E76] text-white text-[11px] font-semibold">
                    <th className={`${forPdf ? "pt-[8px] pb-[11px]" : "py-2.5"} px-3.5`}>Description</th>
                    <th className={`${forPdf ? "pt-[8px] pb-[11px]" : "py-2.5"} px-3 text-center w-16`}>Qty</th>
                    <th className={`${forPdf ? "pt-[8px] pb-[11px]" : "py-2.5"} px-3 text-right w-28`}>Unit Price (₹)</th>
                    <th className={`${forPdf ? "pt-[8px] pb-[11px]" : "py-2.5"} px-3.5 text-right w-28`}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr className="bg-white">
                    <td className="py-3 px-3.5 font-medium text-slate-900">
                      {receipt.installment
                        ? receipt.installment.title
                        : receipt.invoice
                          ? `Payment towards Invoice ${receipt.invoice.invoiceNumber}`
                          : `Payment Receipt (${receipt.paymentMethod})`}
                    </td>
                    <td className="py-3 px-3 text-center font-mono">1</td>
                    <td className="py-3 px-3 text-right font-mono font-number">
                      {receipt.amountReceived.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono font-semibold text-slate-900 font-number">
                      {receipt.amountReceived.toLocaleString("en-IN")}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 4. Full-Width Payment Summary & Account Balance */}
            <div className="pdf-avoid-break mb-4 w-full rounded-lg border border-slate-200 overflow-hidden text-xs">
              <div className="bg-slate-50 px-3.5 py-2 font-bold text-[#243E76] border-b border-slate-200 text-[11px] uppercase tracking-wide">
                Payment Summary &amp; Account Balance
              </div>
              <div className="divide-y divide-slate-100">
                {snaps.length > 0 ? (
                  snaps.map((snap: any) => (
                    <React.Fragment key={snap.allocationId || snap.invoiceId}>
                      <div className="flex justify-between items-center px-3.5 py-2 bg-slate-50/50">
                        <span className="font-semibold text-[#243E76] flex-1 pr-3 min-w-0">
                          Total Invoice Amount ({snap.invoiceNumber})
                        </span>
                        <span className="font-mono font-semibold text-slate-900 shrink-0 text-right font-number whitespace-nowrap">
                          {formatINR(snap.invoiceTotal)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center px-3.5 py-2">
                        <span className="text-slate-600 flex-1 pr-3 min-w-0">Previously Paid</span>
                        <span className="font-mono text-slate-700 shrink-0 text-right font-number whitespace-nowrap">
                          {formatINR(snap.previouslyPaid)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center px-3.5 py-2">
                        <span className="text-slate-600 flex-1 pr-3 min-w-0">Current Payment Received</span>
                        <span className="font-mono font-semibold text-emerald-700 shrink-0 text-right font-number whitespace-nowrap">
                          {formatINR(snap.currentPayment)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center px-3.5 py-2">
                        <span className="font-semibold text-slate-800 flex-1 pr-3 min-w-0">Total Paid on Invoice</span>
                        <span className="font-mono font-bold text-emerald-700 shrink-0 text-right font-number whitespace-nowrap">
                          {formatINR(snap.totalPaid)}
                        </span>
                      </div>
                      <div
                        className={`flex justify-between items-center px-3.5 py-2 ${Number(snap.remainingBalance) > 0.009 ? "bg-rose-50/40" : "bg-emerald-50/50"
                          }`}
                      >
                        <span className="font-bold text-slate-800 flex-1 pr-3 min-w-0">
                          Remaining Balance Due ({snap.invoiceStatus})
                        </span>
                        <span
                          className={`font-mono font-bold shrink-0 text-right font-number whitespace-nowrap ${Number(snap.remainingBalance) > 0.009 ? "text-rose-600" : "text-emerald-700"
                            }`}
                        >
                          {formatINR(snap.remainingBalance)}
                        </span>
                      </div>
                    </React.Fragment>
                  ))
                ) : receipt.invoice ? (
                  <>
                    <div className="flex justify-between items-center px-3.5 py-2">
                      <span className="text-slate-600 flex-1 pr-3 min-w-0">
                        Total Invoice Amount ({receipt.invoice.invoiceNumber})
                      </span>
                      <span className="font-mono font-semibold text-slate-900 shrink-0 text-right font-number whitespace-nowrap">
                        {formatINR(receipt.invoice.totalAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2">
                      <span className="text-slate-600 flex-1 pr-3 min-w-0">Previously Paid</span>
                      <span className="font-mono text-slate-700 shrink-0 text-right font-number whitespace-nowrap">
                        {formatINR(Math.max(0, receipt.invoice.amountPaid - receipt.amountReceived))}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2">
                      <span className="text-slate-600 flex-1 pr-3 min-w-0">Current Payment Received</span>
                      <span className="font-mono font-semibold text-emerald-700 shrink-0 text-right font-number whitespace-nowrap">
                        {formatINR(receipt.amountReceived)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2">
                      <span className="font-semibold text-slate-800 flex-1 pr-3 min-w-0">Total Paid on Invoice</span>
                      <span className="font-mono font-bold text-emerald-700 shrink-0 text-right font-number whitespace-nowrap">
                        {formatINR(receipt.invoice.amountPaid)}
                      </span>
                    </div>
                    <div
                      className={`flex justify-between items-center px-3.5 py-2 ${receipt.invoice.balanceDue > 0 ? "bg-rose-50/40" : "bg-emerald-50/50"
                        }`}
                    >
                      <span className="font-bold text-slate-800 flex-1 pr-3 min-w-0">Remaining Balance Due</span>
                      <span
                        className={`font-mono font-bold shrink-0 text-right font-number whitespace-nowrap ${receipt.invoice.balanceDue > 0 ? "text-rose-600" : "text-emerald-700"
                          }`}
                      >
                        {formatINR(receipt.invoice.balanceDue)}
                      </span>
                    </div>
                  </>
                ) : null}
                <div className="flex justify-between items-center px-3.5 py-2 bg-slate-50/70">
                  <span className="text-slate-600 flex-1 pr-3 min-w-0">Subtotal</span>
                  <span className="font-mono font-semibold text-slate-800 shrink-0 text-right font-number whitespace-nowrap">
                    {formatINR(receipt.amountReceived)}
                  </span>
                </div>
                <div
                  className={`flex justify-between items-center px-3.5 bg-[#243E76] text-white font-bold ${forPdf ? "pt-[8px] pb-[11px]" : "py-2.5"
                    }`}
                >
                  <span className="flex-1 pr-3 min-w-0">TOTAL RECEIVED</span>
                  <span className="font-mono shrink-0 text-right font-number whitespace-nowrap">
                    {formatINR(receipt.amountReceived)}
                  </span>
                </div>
              </div>
            </div>

            {/* 4b. Amount in Words */}
            <div className="pdf-avoid-break mb-4 text-xs">
              <span className="font-bold text-slate-900 block mb-0.5">Amount in Words:</span>
              <p className="text-slate-600 italic leading-relaxed">{amountInWords}</p>
            </div>

            {/* 5. Payment Information & Official Stamp Image */}
            <div className="pdf-avoid-break flex items-center justify-between gap-4 pt-1 pb-2">
              <div className="text-xs space-y-1.5">
                <h4 className="font-bold text-slate-900 text-xs mb-2">Payment Information:</h4>
                {settings?.bank_name && (
                  <p className="text-slate-600">
                    <span className="inline-block w-28 font-semibold text-slate-800">Bank:</span>
                    {settings.bank_name}
                  </p>
                )}
                <p className="text-slate-600">
                  <span className="inline-block w-28 font-semibold text-slate-800">Transaction ID:</span>
                  <span className="font-mono">{receipt.transactionRef || "N/A"}</span>
                </p>
                {receipt.invoice && (
                  <p className="text-slate-600">
                    <span className="inline-block w-28 font-semibold text-slate-800">Paid For:</span>
                    Invoice:{" "}
                    <span className="font-mono text-[#243E76] font-semibold">
                      {receipt.invoice.invoiceNumber}
                    </span>
                  </p>
                )}
                {receipt.installment && (
                  <p className="text-slate-600">
                    <span className="inline-block w-28 font-semibold text-slate-800">Payment Towards:</span>
                    {receipt.installment.title}
                  </p>
                )}
                <p className="text-slate-600">
                  <span className="inline-block w-28 font-semibold text-slate-800">Recorded By:</span>
                  {receipt.payment.recordedBy || "Staff"}
                </p>
              </div>

              {/* Official Blue Paid Seal */}
              <div className="shrink-0 pr-1 flex flex-col items-center gap-1.5 select-none pointer-events-none">
                <div className="-rotate-12 opacity-90" aria-label="Paid Seal">
                  <svg width="96" height="96" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <path id="receipt-paid-top-arc" d="M 22,60 A 38,38 0 1,1 98,60" />
                      <path id="receipt-paid-bottom-arc" d="M 22,64 A 38,38 0 0,0 98,64" />
                    </defs>
                    <circle cx="60" cy="60" r="54" fill="none" stroke="#164495" strokeWidth="3.5" />
                    <circle cx="60" cy="60" r="49" fill="none" stroke="#164495" strokeWidth="1.2" />
                    <circle cx="60" cy="60" r="30" fill="none" stroke="#164495" strokeWidth="1.8" />
                    <text fill="#164495" fontSize="13.5" fontWeight="900" fontFamily="sans-serif" letterSpacing="1.5">
                      <textPath href="#receipt-paid-top-arc" startOffset="50%" textAnchor="middle">
                        BRAND 360s
                      </textPath>
                    </text>
                    <text fill="#164495" fontSize="12.5" fontWeight="900" fontFamily="sans-serif" letterSpacing="2">
                      <textPath href="#receipt-paid-bottom-arc" startOffset="50%" textAnchor="middle">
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
                {isPartiallyPaid && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#164495]">
                    Partially Paid
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 7. Footer */}
        <div className="pdf-avoid-break px-7 pb-5 pt-4 border-t border-slate-200 flex justify-between items-end text-xs">
          <div className="max-w-xs text-slate-500 text-[10px] space-y-0.5">
            <p className="font-bold text-slate-700">Note:</p>
            <p>This is a computer-generated receipt and is valid without signature.</p>
          </div>

          <div className="text-right">
            <p className="text-lg font-extrabold italic text-[#243E76] tracking-tight">Thank You!</p>
            <p className="text-[10px] text-slate-400 mt-0.5">BRAND 360s</p>
          </div>
        </div>
      </div>
    );
  }
);
