import { formatINR, numberToWordsINR } from "@/lib/utils";
import { PaymentReceiptDetails } from "@/app/actions/receipts";
import { loadPublicAssetDataUri } from "@/lib/pdf/chromium-pdf";

function escapeHtml(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const DARK_LOGO_SVG = `
<svg width="128" height="51" viewBox="0 0 209.36 83.15" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="BRAND 360s">
  <g>
    <path fill="#f8f9fa" fill-rule="evenodd" d="M10,52.99H0v-22.84h8.89c1.55,0,2.88.19,4,.56,1.12.37,1.97.87,2.53,1.5,1.02,1.18,1.54,2.51,1.54,3.99,0,1.79-.58,3.12-1.73,3.99-.39.31-.66.5-.82.57-.15.08-.42.2-.82.38,1.42.3,2.54.94,3.38,1.91.84.97,1.26,2.17,1.26,3.61,0,1.59-.54,3-1.63,4.22-1.26,1.42-3.46,2.12-6.6,2.12h0ZM5.1,39.4h2.42c1.42,0,2.47-.15,3.15-.46.69-.31,1.03-.96,1.03-1.98s-.32-1.68-.95-2.01c-.63-.33-1.7-.49-3.2-.49h-2.45v4.93h0ZM5.1,48.68h3.5c1.46,0,2.55-.18,3.28-.54.73-.36,1.09-1.07,1.09-2.12s-.39-1.75-1.16-2.09c-.77-.34-2.01-.51-3.71-.51h-3.01v5.26Z"/>
    <path fill="#f8f9fa" fill-rule="evenodd" d="M41.04,37.73c0,3.66-1.45,6.02-4.35,7.09l5.78,8.17h-6.27l-5.06-7.29h-3.53v7.29h-5.1v-22.84h8.66c3.55,0,6.08.6,7.6,1.8s2.27,3.13,2.27,5.78h0ZM31.34,41.3c1.74,0,2.93-.28,3.56-.85.63-.57.95-1.46.95-2.7s-.33-2.07-.98-2.53c-.65-.46-1.8-.69-3.43-.69h-3.82v6.76h3.73Z"/>
    <polygon fill="#f8f9fa" points="90.08 30.15 95.18 30.15 95.18 52.99 90.08 52.99 79.2 38.68 79.2 52.99 74.1 52.99 74.1 30.15 78.87 30.15 90.08 44.86 90.08 30.15"/>
    <path fill="#f8f9fa" fill-rule="evenodd" d="M108.87,30.15c4.07,0,7.2,1,9.38,2.99,2.18,1.99,3.27,4.77,3.27,8.32s-1.06,6.36-3.19,8.43c-2.12,2.07-5.36,3.1-9.72,3.1h-7.81v-22.84h8.07ZM109.13,48.48c2.33,0,4.12-.59,5.38-1.76,1.25-1.18,1.88-2.89,1.88-5.13s-.63-3.97-1.88-5.18-3.18-1.81-5.77-1.81h-2.84v13.89h3.24Z"/>
    <circle fill="#007ea0" cx="167.79" cy="41.57" r="41.57"/>
    <path fill="#f8f9fa" fill-rule="evenodd" d="M140.31,53.98c5.64,0,9.18-3.22,9.18-7.25,0-2.9-1.7-5.14-4.6-5.8v-.09c2.3-.79,3.94-2.49,3.94-5.3,0-3.53-3.06-6.37-8.23-6.37-3.97,0-6.68,1.58-8.1,4.04-.22.41-.38.85-.38,1.36,0,1.45,1.2,2.65,2.68,2.65,1.07,0,1.99-.69,2.4-1.61.6-1.29,1.64-1.95,3.09-1.95,1.61,0,2.9.98,2.9,2.74,0,1.99-1.39,2.74-3.06,2.74h-.54c-1.07,0-1.95.88-1.95,1.95,0,.22.03.41.09.63.41,1.17,1.51,2.05,2.77,1.92,1.7-.22,3.22.79,3.22,2.81,0,1.8-1.32,3.09-3.44,3.09-1.58,0-2.71-.66-3.37-2.21-.41-1.01-1.39-1.73-2.55-1.73-1.54,0-2.81,1.26-2.81,2.77,0,.5.09,1.04.32,1.42,1.42,2.49,4.23,4.19,8.45,4.19Z"/>
    <path fill="#f8f9fa" fill-rule="evenodd" d="M160.96,53.92c5.74,0,9.21-3.78,9.21-8.36,0-5.3-3.56-7.6-7.63-7.6-2.74,0-4.23.82-5.45,2.21h-.06c.28-4.38,2.05-6.62,4.29-6.62,1.13,0,1.99.41,2.65,1.45.44.73,1.26,1.2,2.18,1.2,1.42,0,2.59-1.14,2.59-2.55,0-.63-.19-1.2-.54-1.64-1.36-1.67-3.41-2.81-6.65-2.81-5.8,0-10.28,4.19-10.28,13.59,0,7.66,3.85,11.13,9.71,11.13h0ZM160.99,49.5c-2.24,0-3.53-1.48-3.53-3.63s1.39-3.66,3.53-3.66,3.53,1.51,3.53,3.66-1.39,3.63-3.53,3.63Z"/>
    <path fill="#f8f9fa" fill-rule="evenodd" d="M181.71,53.98c6.31,0,9.96-4.04,9.96-12.39s-3.59-12.39-9.9-12.39-9.96,4.13-9.96,12.39,3.5,12.39,9.9,12.39h0ZM181.74,49.53c-2.52,0-3.82-2.14-3.82-7.95s1.39-7.95,3.82-7.95,3.81,2.14,3.81,7.95-1.45,7.95-3.81,7.95Z"/>
    <path fill="#f8f9fa" fill-rule="evenodd" d="M198.34,53.94c3.96,0,5.7-1.74,5.7-4.2,0-1.98-1.12-3.01-3.76-3.56l-1.72-.35c-.97-.2-1.36-.42-1.36-.92,0-.64.59-.95,1.52-.95s1.3.33,1.54.66c.31.4.7.73,1.36.73.9,0,1.65-.64,1.65-1.74,0-1.72-2.42-2.33-4.49-2.33-3.26,0-5.43,1.56-5.43,4.11,0,1.96,1.3,2.99,4,3.54l1.5.31c1.08.22,1.28.51,1.28.95,0,.73-.57,1.06-1.69,1.06s-1.34-.31-1.72-.77c-.35-.42-.73-.73-1.36-.73-1.08,0-1.74.88-1.74,1.8,0,1.83,2.44,2.4,4.73,2.4Z"/>
    <polygon fill="#f8f9fa" points="51.21 41.22 54.45 47.05 51.27 52.99 44.97 52.99 51.21 41.22"/>
    <polygon fill="#f8f9fa" points="58.35 39.75 55.37 45.33 52.23 39.3 58.27 27.91 64.47 39.55 61.39 45.45 58.35 39.75"/>
    <polygon fill="#f8f9fa" points="65.49 41.46 71.63 52.99 65.42 52.99 62.32 47.06 65.49 41.46"/>
    <polygon fill="#f8f9fa" points="54.83 47.04 58.29 44.6 61.79 47.05 58.31 49.49 54.83 47.04"/>
  </g>
</svg>`.trim();

/**
 * Generate a self-contained, print-optimized A4 HTML document for Payment Receipts
 * rendered via headless Chromium (Puppeteer) into a crisp vector PDF.
 */
export function buildReceiptPdfDocumentHtml(receipt: PaymentReceiptDetails, settings?: any): string {
  const company = {
    name: settings?.company_name || "BRAND 360S PRIVATE LIMITED",
    address:
      settings?.company_address ||
      "2nd Floor, Innovation Hub, Madurai Main Road, Sivaganga, TN - 630561",
    gstin: settings?.gstin || "33AAAAA0000A1Z5",
    pan: settings?.pan || "AAAAA0000A",
  };

  const amountInWords = numberToWordsINR(receipt.amountReceived);
  const snaps = Array.isArray(receipt.allocationSnapshots) ? receipt.allocationSnapshots : [];
  const invBalance = receipt.invoice ? Number(receipt.invoice.balanceDue) : null;
  const invPaid = receipt.invoice ? Number(receipt.invoice.amountPaid) : 0;
  const isPartiallyPaid =
    snaps.length > 0
      ? snaps.some((s: any) => Number(s.remainingBalance) > 0.009)
      : invBalance !== null && invBalance > 0.009 && invPaid > 0;

  const stampSrc = loadPublicAssetDataUri(
    isPartiallyPaid ? "Partially Paid Stamp.png" : "PAID Stamp.png",
    "image/png"
  );

  const descriptionText = receipt.installment
    ? receipt.installment.title
    : receipt.invoice
      ? `Payment towards Invoice ${receipt.invoice.invoiceNumber}`
      : `Payment Receipt (${receipt.paymentMethod})`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Payment Receipt ${escapeHtml(receipt.receiptNumber)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Merriweather:wght@700;900&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,600;1,800&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 8mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #1e293b;
      font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 11.5px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      font-variant-numeric: tabular-nums;
    }
    .receipt-card {
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      overflow: hidden;
      background: #ffffff;
    }
    .hero-banner {
      position: relative;
      background: #243E76;
      color: #ffffff;
      padding: 24px 28px 36px 28px;
    }
    .hero-wave {
      position: absolute;
      bottom: -1px;
      left: 0;
      width: 100%;
      height: 28px;
      display: block;
    }
    .content-body {
      padding: 8px 28px 20px 28px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      padding-bottom: 14px;
      border-bottom: 1px solid #e2e8f0;
    }
    .section-label {
      font-size: 10px;
      font-weight: 800;
      color: #0481A2;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 4px;
    }
    .desc-wrap {
      margin: 4px 0 16px 0;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
    }
    .desc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    .desc-table thead tr {
      background: #243E76;
      color: #ffffff;
    }
    .desc-table th {
      padding: 9px 14px;
      font-weight: 600;
      font-size: 11px;
      text-align: left;
    }
    .summary-box {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 14px;
      font-size: 11.5px;
    }
    .summary-header {
      background: #f8fafc;
      padding: 8px 14px;
      font-weight: 800;
      color: #243E76;
      border-bottom: 1px solid #e2e8f0;
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 14px;
      border-top: 1px solid #f1f5f9;
    }
    .summary-total {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      background: #243E76;
      color: #ffffff;
      font-weight: 800;
      font-size: 12.5px;
    }
    .footer {
      padding: 14px 28px 20px 28px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .avoid-break {
      break-inside: avoid;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>
  <div class="receipt-card">
    <div class="hero-banner avoid-break">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
        <div>${DARK_LOGO_SVG}</div>
        <div style="text-align: right;">
          <div style="font-family: 'Merriweather', Georgia, serif; font-size: 26px; font-weight: 900; letter-spacing: 1px; text-transform: uppercase; line-height: 1.1;">RECEIPT</div>
          <div class="mono" style="font-size: 11.5px; color: #e0f2fe; margin-top: 4px;">
            Receipt No: <strong style="color: #ffffff;">${escapeHtml(receipt.receiptNumber)}</strong>
          </div>
        </div>
      </div>
      <svg class="hero-wave" viewBox="0 0 1440 90" preserveAspectRatio="none">
        <path fill="#ffffff" d="M0,32 C360,95 1080,-10 1440,48 L1440,92 L0,92 Z" />
      </svg>
    </div>

    <div class="content-body">
      <div class="meta-grid avoid-break">
        <div>
          <div class="section-label">Receipt To:</div>
          <div style="font-size: 13.5px; font-weight: 800; color: #0f172a;">${escapeHtml(receipt.client?.companyName)}</div>
          ${receipt.client?.clientCode ? `<div class="mono" style="font-size: 10.5px; color: #475569; margin-top: 2px;">${escapeHtml(receipt.client.clientCode)}</div>` : ""}
          ${receipt.client?.phone ? `<div style="font-size: 10.5px; color: #475569; margin-top: 2px;">${escapeHtml(receipt.client.phone)}</div>` : ""}
          ${receipt.client?.address ? `<div style="font-size: 10.5px; color: #64748b; margin-top: 2px;">${escapeHtml(receipt.client.address)}</div>` : ""}
          ${receipt.client?.email ? `<div style="font-size: 10.5px; color: #64748b; margin-top: 2px;">${escapeHtml(receipt.client.email)}</div>` : ""}
        </div>

        <div style="text-align: right;">
          <div class="section-label">From:</div>
          <div style="font-size: 13.5px; font-weight: 800; color: #0f172a;">${escapeHtml(company.name)}</div>
          ${settings?.phone ? `<div style="font-size: 10.5px; color: #475569; margin-top: 2px;">${escapeHtml(settings.phone)}</div>` : ""}
          <div style="font-size: 10.5px; color: #64748b; margin-top: 2px;">${escapeHtml(company.address)}</div>
          ${settings?.email ? `<div style="font-size: 10.5px; color: #64748b; margin-top: 2px;">${escapeHtml(settings.email)}</div>` : ""}
          ${company.gstin ? `<div class="mono" style="font-size: 10px; color: #64748b; margin-top: 2px;">GSTIN: ${escapeHtml(company.gstin)}</div>` : ""}
        </div>
      </div>

      <div class="avoid-break" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; font-size: 11.5px; color: #334155;">
        <div><strong style="color: #0f172a;">Receipt Date:</strong> ${escapeHtml(receipt.paymentDate)}</div>
        <div><strong style="color: #0f172a;">Payment Method:</strong> ${escapeHtml(receipt.paymentMethod)}</div>
      </div>

      <div class="desc-wrap avoid-break">
        <table class="desc-table">
          <thead>
            <tr>
              <th>Description</th>
              <th style="width: 60px; text-align: center;">Qty</th>
              <th style="width: 115px; text-align: right;">Unit Price (&#8377;)</th>
              <th style="width: 115px; text-align: right;">Amount (&#8377;)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 11px 14px; font-weight: 600; color: #0f172a;">${escapeHtml(descriptionText)}</td>
              <td class="mono" style="padding: 11px 12px; text-align: center;">1</td>
              <td class="mono" style="padding: 11px 12px; text-align: right;">${escapeHtml(Number(receipt.amountReceived || 0).toLocaleString("en-IN"))}</td>
              <td class="mono" style="padding: 11px 14px; text-align: right; font-weight: 700; color: #0f172a;">${escapeHtml(Number(receipt.amountReceived || 0).toLocaleString("en-IN"))}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="summary-box avoid-break">
        <div class="summary-header">Payment Summary &amp; Account Balance</div>
        ${snaps.length > 0
      ? snaps
        .map(
          (snap: any) => `
          <div class="summary-row" style="background: #f8fafc;">
            <span style="font-weight: 700; color: #243E76;">Total Invoice Amount (${escapeHtml(snap.invoiceNumber)})</span>
            <span class="mono" style="font-weight: 600; color: #0f172a;">${escapeHtml(formatINR(snap.invoiceTotal))}</span>
          </div>
          <div class="summary-row">
            <span style="color: #475569;">Previously Paid</span>
            <span class="mono" style="color: #334155;">${escapeHtml(formatINR(snap.previouslyPaid))}</span>
          </div>
          <div class="summary-row">
            <span style="color: #475569;">Current Payment Received</span>
            <span class="mono" style="font-weight: 600; color: #047857;">${escapeHtml(formatINR(snap.currentPayment))}</span>
          </div>
          <div class="summary-row">
            <span style="font-weight: 700; color: #1e293b;">Total Paid on Invoice</span>
            <span class="mono" style="font-weight: 700; color: #047857;">${escapeHtml(formatINR(snap.totalPaid))}</span>
          </div>
          <div class="summary-row" style="background: ${Number(snap.remainingBalance) > 0.009 ? "#fff1f2" : "#ecfdf5"};">
            <span style="font-weight: 700; color: #1e293b;">Remaining Balance Due (${escapeHtml(snap.invoiceStatus)})</span>
            <span class="mono" style="font-weight: 800; color: ${Number(snap.remainingBalance) > 0.009 ? "#dc2626" : "#047857"};">${escapeHtml(formatINR(snap.remainingBalance))}</span>
          </div>
        `
        )
        .join("")
      : receipt.invoice
        ? `
          <div class="summary-row">
            <span style="color: #475569;">Total Invoice Amount (${escapeHtml(receipt.invoice.invoiceNumber)})</span>
            <span class="mono" style="font-weight: 600; color: #0f172a;">${escapeHtml(formatINR(receipt.invoice.totalAmount))}</span>
          </div>
          <div class="summary-row">
            <span style="color: #475569;">Previously Paid</span>
            <span class="mono" style="color: #334155;">${escapeHtml(formatINR(Math.max(0, receipt.invoice.amountPaid - receipt.amountReceived)))}</span>
          </div>
          <div class="summary-row">
            <span style="color: #475569;">Current Payment Received</span>
            <span class="mono" style="font-weight: 600; color: #047857;">${escapeHtml(formatINR(receipt.amountReceived))}</span>
          </div>
          <div class="summary-row">
            <span style="font-weight: 700; color: #1e293b;">Total Paid on Invoice</span>
            <span class="mono" style="font-weight: 700; color: #047857;">${escapeHtml(formatINR(receipt.invoice.amountPaid))}</span>
          </div>
          <div class="summary-row" style="background: ${receipt.invoice.balanceDue > 0 ? "#fff1f2" : "#ecfdf5"};">
            <span style="font-weight: 700; color: #1e293b;">Remaining Balance Due</span>
            <span class="mono" style="font-weight: 800; color: ${receipt.invoice.balanceDue > 0 ? "#dc2626" : "#047857"};">${escapeHtml(formatINR(receipt.invoice.balanceDue))}</span>
          </div>
        `
        : ""
    }
        <div class="summary-row" style="background: #f8fafc;">
          <span style="color: #475569;">Subtotal</span>
          <span class="mono" style="font-weight: 600; color: #1e293b;">${escapeHtml(formatINR(receipt.amountReceived))}</span>
        </div>
        <div class="summary-total">
          <span>TOTAL RECEIVED</span>
          <span class="mono">${escapeHtml(formatINR(receipt.amountReceived))}</span>
        </div>
      </div>

      <div class="avoid-break" style="margin-bottom: 14px;">
        <div style="font-weight: 800; color: #0f172a; margin-bottom: 2px;">Amount in Words:</div>
        <div style="color: #475569; font-style: italic;">${escapeHtml(amountInWords)}</div>
      </div>

      <div class="avoid-break" style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 4px 0;">
        <div style="line-height: 1.75; color: #475569;">
          <div style="font-weight: 800; color: #0f172a; margin-bottom: 4px;">Payment Information:</div>
          ${settings?.bank_name ? `<div><span style="display: inline-block; width: 112px; font-weight: 700; color: #1e293b;">Bank:</span>${escapeHtml(settings.bank_name)}</div>` : ""}
          <div><span style="display: inline-block; width: 112px; font-weight: 700; color: #1e293b;">Transaction ID:</span><span class="mono">${escapeHtml(receipt.transactionRef || "N/A")}</span></div>
          ${receipt.invoice ? `<div><span style="display: inline-block; width: 112px; font-weight: 700; color: #1e293b;">Paid For:</span>Invoice: <span class="mono" style="color: #243E76; font-weight: 700;">${escapeHtml(receipt.invoice.invoiceNumber)}</span></div>` : ""}
          ${receipt.installment ? `<div><span style="display: inline-block; width: 112px; font-weight: 700; color: #1e293b;">Payment Towards:</span>${escapeHtml(receipt.installment.title)}</div>` : ""}
          <div><span style="display: inline-block; width: 112px; font-weight: 700; color: #1e293b;">Recorded By:</span>${escapeHtml(receipt.payment.recordedBy || "Staff")}</div>
        </div>
        <div style="display: flex; flex-direction: column; align-items: center; gap: 5px; flex-shrink: 0;">
          <div style="transform: rotate(-12deg); opacity: 0.9;">
            <svg width="96" height="96" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <path id="pdf-receipt-paid-top-arc" d="M 22,60 A 38,38 0 1,1 98,60" />
                <path id="pdf-receipt-paid-bottom-arc" d="M 22,64 A 38,38 0 0,0 98,64" />
              </defs>
              <circle cx="60" cy="60" r="54" fill="none" stroke="#164495" stroke-width="3.5" />
              <circle cx="60" cy="60" r="49" fill="none" stroke="#164495" stroke-width="1.2" />
              <circle cx="60" cy="60" r="30" fill="none" stroke="#164495" stroke-width="1.8" />
              <text fill="#164495" font-size="13.5" font-weight="900" font-family="sans-serif" letter-spacing="1.5">
                <textPath href="#pdf-receipt-paid-top-arc" startOffset="50%" text-anchor="middle">BRAND 360s</textPath>
              </text>
              <text fill="#164495" font-size="12.5" font-weight="900" font-family="sans-serif" letter-spacing="2">
                <textPath href="#pdf-receipt-paid-bottom-arc" startOffset="50%" text-anchor="middle">INDIA</textPath>
              </text>
              <text x="19" y="64" fill="#164495" font-size="10" text-anchor="middle">&#9733;</text>
              <text x="101" y="64" fill="#164495" font-size="10" text-anchor="middle">&#9733;</text>
              <text x="60" y="66" fill="#164495" font-size="18" font-weight="900" font-family="serif" text-anchor="middle" letter-spacing="1.2">PAID</text>
            </svg>
          </div>
          ${isPartiallyPaid ? `<div style="font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: #164495;">Partially Paid</div>` : ""}
        </div>
      </div>
    </div>

    <div class="footer avoid-break">
      <div style="max-width: 280px; color: #64748b; font-size: 10px;">
        <div style="font-weight: 700; color: #334155;">Note:</div>
        <div>This is a computer-generated receipt and is valid without signature.</div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 18px; font-weight: 800; font-style: italic; color: #243E76;">Thank You!</div>
        <div style="font-size: 9.5px; color: #94a3b8; margin-top: 2px;">BRAND 360s</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
