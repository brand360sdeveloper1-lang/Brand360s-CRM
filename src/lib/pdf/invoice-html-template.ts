import { formatINR } from "@/lib/utils";
import { getServiceDeliverables } from "@/lib/constants/service-deliverables";
import { BRAND_LOGO_BASE64 } from "@/lib/brandLogoBase64";
import { DEFAULT_CRM_SETTINGS } from "@/lib/constants/crm-settings";
import { loadPublicAssetDataUri } from "@/lib/pdf/chromium-pdf";

function escapeHtml(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Generate a self-contained, print-optimized A4 HTML document for Tax Invoices
 * rendered via headless Chromium (Puppeteer) into a crisp vector PDF.
 */
export function buildInvoicePdfDocumentHtml(invoice: any, settings?: any): string {
  const client = invoice?.client || {};
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  const settingsData = { ...DEFAULT_CRM_SETTINGS, ...(settings || {}) };

  const trustQrSrc = loadPublicAssetDataUri("brand360s-trust-qr.jpeg", "image/jpeg");
  const logoSrc = BRAND_LOGO_BASE64 || loadPublicAssetDataUri("logo.webp", "image/webp");

  const isInterState = Boolean(client?.state && !String(client.state).toLowerCase().includes("tamil nadu"));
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

  const govtFeeVal =
    Number(invoice?.govt_fee || 0) > 0
      ? Number(invoice.govt_fee)
      : Math.max(0, Math.round((totalAmount - negotiatedServiceAmount - taxAmount) * 100) / 100);

  const invoiceNumber = invoice?.invoiceNumber || invoice?.invoice_number || "Tax-Invoice";
  const issueDate = invoice?.issueDate || invoice?.issue_date || "-";
  const dueDate = invoice?.dueDate || invoice?.due_date || "-";
  const paymentTerms = invoice?.paymentTerms || invoice?.payment_terms || "Due on Receipt";
  const billingType = invoice?.billingType || invoice?.billing_type || "Full Payment";

  const clientName = client?.companyName || client?.company_name || "Client Company";
  const contactPerson = client?.contactPerson || client?.contact_person || "Finance Dept";
  const clientAddress = client?.address || client?.city || "Tamil Nadu, India";
  const clientContactLine = [client?.email, client?.phone]
    .filter((v) => v && String(v).trim() && String(v).trim() !== "-")
    .map(escapeHtml)
    .join(" &bull; ");

  const itemsRowsHtml =
    items.length === 0
      ? `<tr><td colspan="6" style="padding: 20px; text-align: center; color: #94a3b8;">Standard Client Professional Services</td></tr>`
      : items
          .map((it: any, idx: number) => {
            const isGovernmentFee = /government\s+(filing\s+)?fee|pure\s+agent\s+reimbursement/i.test(
              String(it.description || "")
            );
            const deliverables: string[] = isGovernmentFee
              ? []
              : Array.isArray(it.deliverables)
                ? it.deliverables
                : getServiceDeliverables(it.description);

            const deliverablesHtml =
              deliverables.length > 0
                ? `
                  <tr class="avoid-break">
                    <td colspan="6" style="padding: 0 10px 10px 10px; border: none;">
                      <div class="deliverables-box">
                        <div class="deliverables-title">Deliverables Included</div>
                        <ul class="deliverables-grid">
                          ${deliverables
                            .map(
                              (d) => `
                            <li class="deliverable-item">
                              <span class="bullet">&bull;</span>
                              <span>${escapeHtml(d)}</span>
                            </li>
                          `
                            )
                            .join("")}
                        </ul>
                      </div>
                    </td>
                  </tr>
                `
                : "";

            return `
              <tr class="avoid-break ${idx > 0 ? "item-divider" : ""}">
                <td style="padding: 8px 10px; color: #64748b;">${idx + 1}</td>
                <td style="padding: 8px 10px; font-weight: 600; color: #0f172a;">${escapeHtml(it.description)}</td>
                <td style="padding: 8px 8px; text-align: center;">${Number(it.quantity) || 1}</td>
                <td style="padding: 8px 10px; text-align: right; white-space: nowrap;">${escapeHtml(formatINR(Number(it.unit_price) || 0))}</td>
                <td style="padding: 8px 8px; text-align: right; color: #475569; white-space: nowrap;">${Number(it.tax_rate) || 18}%</td>
                <td style="padding: 8px 10px; text-align: right; font-weight: 700; color: #0f172a; white-space: nowrap;">${escapeHtml(formatINR(Number(it.total) || 0))}</td>
              </tr>
              ${deliverablesHtml}
            `;
          })
          .join("");

  const allocationsHtml =
    validAllocations.length > 0
      ? `
        <div>
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <div style="font-size: 10.5px; font-weight: 700; color: #243E76; text-transform: uppercase; letter-spacing: 0.4px;">
              Payment Receipts &amp; Allocation History
            </div>
            <div style="font-size: 10px; color: #64748b;">
              Total Credited: <strong style="color: #047857;">${escapeHtml(formatINR(amountPaid))}</strong>
            </div>
          </div>
          <div style="border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;">
            <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
              <thead>
                <tr style="background: #f1f5f9; color: #334155; border-bottom: 1px solid #e2e8f0;">
                  <th style="padding: 6px 8px; text-align: left;">Date</th>
                  <th style="padding: 6px 8px; text-align: left;">Method</th>
                  <th style="padding: 6px 8px; text-align: left;">Ref / UTR</th>
                  <th style="padding: 6px 8px; text-align: center;">Status</th>
                  <th style="padding: 6px 8px; text-align: right;">Allocated</th>
                </tr>
              </thead>
              <tbody>
                ${validAllocations
                  .map((alloc: any, idx: number) => {
                    const pay = Array.isArray(alloc?.payment) ? alloc.payment[0] : alloc?.payment || {};
                    const allocAmt = Number(alloc.allocated_amount ?? alloc.amount) || 0;
                    const pStatus = pay.status || "Verified";
                    const badgeStyle =
                      pStatus === "Verified"
                        ? "background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;"
                        : "background: #fffbeb; color: #b45309; border: 1px solid #fde68a;";
                    return `
                      <tr style="${idx > 0 ? "border-top: 1px solid #e2e8f0;" : ""}">
                        <td style="padding: 6px 8px; font-weight: 600; color: #1e293b; white-space: nowrap;">${escapeHtml(pay.payment_date || alloc.created_at?.split("T")[0] || "-")}</td>
                        <td style="padding: 6px 8px; color: #475569;">${escapeHtml(pay.payment_method || "Bank Transfer")}</td>
                        <td style="padding: 6px 8px; font-family: monospace; color: #64748b; word-break: break-all;">${escapeHtml(pay.transaction_ref || "-")}</td>
                        <td style="padding: 6px 8px; text-align: center;">
                          <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 600; ${badgeStyle}">${escapeHtml(pStatus)}</span>
                        </td>
                        <td style="padding: 6px 8px; text-align: right; font-weight: 700; color: #047857; white-space: nowrap;">+${escapeHtml(formatINR(allocAmt))}</td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `
      : `
        <div style="padding: 12px; border-radius: 6px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 10.5px; color: #64748b; font-style: italic;">
          No payment allocations recorded yet. Kindly share UTR / transaction reference upon remittance.
        </div>
      `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice ${escapeHtml(invoiceNumber)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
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
      font-size: 11px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      font-variant-numeric: tabular-nums;
    }
    .page-root {
      width: 100%;
    }
    .accent-bar {
      height: 5px;
      width: 100%;
      background: #243E76;
      border-radius: 9999px;
      margin-bottom: 12px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 12px;
      border-bottom: 2px solid #243E76;
      margin-bottom: 14px;
    }
    .badge {
      display: inline-block;
      background: #243E76;
      color: #ffffff;
      font-weight: 700;
      font-size: 11px;
      letter-spacing: 1.4px;
      text-transform: uppercase;
      padding: 5px 12px;
      border-radius: 4px;
    }
    .client-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 14px;
    }
    .section-label {
      font-size: 9.5px;
      font-weight: 800;
      color: #0481A2;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 3px;
    }
    .items-wrap {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 14px;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }
    .items-table thead tr {
      background: #243E76;
      color: #ffffff;
    }
    .items-table th {
      padding: 8px 10px;
      font-weight: 600;
      font-size: 10.5px;
      text-align: left;
    }
    .item-divider td {
      border-top: 1px solid #e2e8f0;
    }
    .deliverables-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 10px;
    }
    .deliverables-title {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #243E76;
      margin-bottom: 5px;
    }
    .deliverables-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3px 18px;
      font-size: 10px;
      color: #334155;
    }
    .deliverable-item {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      line-height: 1.4;
    }
    .bullet {
      color: #0481A2;
      font-weight: 800;
      font-size: 12px;
      line-height: 1.15;
      flex-shrink: 0;
    }
    .totals-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
      margin-bottom: 14px;
    }
    .bank-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
      font-size: 10.5px;
      align-self: start;
    }
    .bank-title {
      font-size: 10px;
      font-weight: 800;
      color: #243E76;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding-bottom: 5px;
      margin-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
    }
    .calc-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      border-bottom: 1px solid #f1f5f9;
      font-size: 11px;
    }
    .calc-total {
      display: flex;
      justify-content: space-between;
      padding: 7px 0;
      border-bottom: 2px solid #243E76;
      font-size: 13.5px;
      font-weight: 800;
      color: #243E76;
    }
    .status-pill {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 10px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 700;
      margin-top: 4px;
    }
    .bottom-grid {
      display: grid;
      grid-template-columns: 124px 1fr;
      gap: 16px;
      align-items: start;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      margin-bottom: 14px;
    }
    .footer-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      font-size: 10px;
      color: #64748b;
    }
    .avoid-break {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
  </style>
</head>
<body>
  <div class="page-root">
    <div class="accent-bar"></div>

    <!-- Header -->
    <div class="header avoid-break">
      <div style="flex: 1; min-width: 0;">
        ${logoSrc ? `<img src="${logoSrc}" alt="BRAND 360s" style="height: 42px; width: auto; object-fit: contain; display: block; margin-bottom: 6px;" />` : `<div style="font-size: 20px; font-weight: 800; color: #243E76;">${escapeHtml(settingsData.company_name)}</div>`}
        <div style="font-size: 10.5px; color: #475569; max-width: 320px;">${escapeHtml(settingsData.company_address)}</div>
        <div style="font-size: 10px; color: #475569; margin-top: 4px;">
          <strong style="color: #1e293b;">GSTIN:</strong> <span class="mono">${escapeHtml(settingsData.gstin)}</span>
          <span style="color: #cbd5e1; margin: 0 6px;">|</span>
          <strong style="color: #1e293b;">PAN:</strong> <span class="mono">${escapeHtml(settingsData.pan)}</span>
          ${settingsData.cin ? `<br/><strong style="color: #1e293b;">CIN:</strong> <span class="mono">${escapeHtml(settingsData.cin)}</span>` : ""}
        </div>
      </div>

      <div style="text-align: right; flex-shrink: 0;">
        <span class="badge">TAX INVOICE</span>
        <div class="mono" style="font-size: 13.5px; font-weight: 700; color: #0f172a; margin-top: 7px;">
          ${escapeHtml(invoiceNumber)}
        </div>
        <div style="font-size: 10.5px; color: #475569; margin-top: 5px; line-height: 1.55;">
          <div><strong style="color: #1e293b;">Invoice Date:</strong> ${escapeHtml(issueDate)}</div>
          <div><strong style="color: #1e293b;">Due Date:</strong> ${escapeHtml(dueDate)}</div>
          <div><strong style="color: #1e293b;">Payment Terms:</strong> ${escapeHtml(paymentTerms)}</div>
        </div>
      </div>
    </div>

    <!-- Client Info -->
    <div class="client-box avoid-break" style="gap: 24px;">
      <div style="color: #334155;">
        <div class="section-label" style="margin-bottom: 6px;">Billed To</div>
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">Company</span>
            <span style="font-weight: 700; color: #0f172a; text-align: right;">${escapeHtml(clientName)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">Contact Person</span>
            <span style="color: #0f172a; text-align: right;">${escapeHtml(contactPerson)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">Address</span>
            <span style="color: #334155; text-align: right;">${escapeHtml(clientAddress)}</span>
          </div>
          ${
            clientContactLine
              ? `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">Contact</span>
            <span style="color: #475569; text-align: right; word-break: break-all;">${clientContactLine}</span>
          </div>`
              : ""
          }
        </div>
      </div>
      <div style="border-left: 1px solid #e2e8f0; padding-left: 24px; color: #334155;">
        <div class="section-label" style="margin-bottom: 6px;">Client Tax Identification</div>
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">GSTIN</span>
            <span class="mono" style="color: #0f172a; text-align: right;">${escapeHtml(client?.gstNumber || client?.gst_number || "Unregistered")}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">PAN</span>
            <span class="mono" style="color: #0f172a; text-align: right;">${escapeHtml(client?.panNumber || client?.pan_number || "Not Provided")}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">Place of Supply</span>
            <span style="color: #0f172a; text-align: right;">${escapeHtml(client?.state || "Tamil Nadu")} (33)</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px;">
            <span style="font-weight: 600; color: #475569;">Billing Category</span>
            <span style="color: #0f172a; font-weight: 500; text-align: right;">${escapeHtml(billingType)}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Line Items -->
    <div class="items-wrap">
      <table class="items-table">
        <thead>
          <tr>
            <th style="width: 28px;">#</th>
            <th>Service Deliverable / Description</th>
            <th style="width: 42px; text-align: center;">Qty</th>
            <th style="width: 90px; text-align: right;">Unit Price</th>
            <th style="width: 64px; text-align: right;">Tax Rate</th>
            <th style="width: 96px; text-align: right;">Total (&#8377;)</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHtml}
        </tbody>
      </table>
    </div>

    <!-- Totals & Bank Details -->
    <div class="totals-grid avoid-break">
      <div class="bank-box">
        <div class="bank-title">Remittance / Bank Account Details</div>
        <div style="line-height: 1.65;">
          <div><strong style="color: #334155;">Bank:</strong> ${escapeHtml(settingsData.bank_name)}</div>
          <div><strong style="color: #334155;">A/C Name:</strong> ${escapeHtml(settingsData.account_holder_name)}</div>
          <div><strong style="color: #334155;">A/C No:</strong> <span class="mono" style="font-weight: 700; color: #0f172a;">${escapeHtml(settingsData.account_number)}</span></div>
          <div><strong style="color: #334155;">IFSC Code:</strong> <span class="mono" style="color: #0f172a;">${escapeHtml(settingsData.ifsc)}</span></div>
          <div><strong style="color: #334155;">UPI ID:</strong> <span class="mono" style="font-weight: 700; color: #0481A2;">${escapeHtml(settingsData.upi_id)}</span></div>
        </div>
      </div>

      <div>
        <div class="calc-row">
          <span style="color: #475569;">Service Fee:</span>
          <span style="font-weight: 600; color: #1e293b;">${escapeHtml(formatINR(originalServiceAmount))}</span>
        </div>
        ${govtFeeVal > 0 ? `
        <div class="calc-row">
          <span style="color: #475569;">Government Fee (Pure Agent):</span>
          <span style="font-weight: 600; color: #1e293b;">${escapeHtml(formatINR(govtFeeVal))}</span>
        </div>
        ` : ""}
        ${discountAmount > 0 ? `
        <div class="calc-row" style="color: #047857;">
          <span>Discount:</span>
          <span style="font-weight: 600;">-${escapeHtml(formatINR(discountAmount))}</span>
        </div>
        ` : ""}
        <div class="calc-row">
          <span style="color: #475569;">Taxable Amount:</span>
          <span style="font-weight: 600; color: #1e293b;">${escapeHtml(formatINR(negotiatedServiceAmount))}</span>
        </div>
        ${isInterState ? `
        <div class="calc-row" style="color: #475569;">
          <span>Integrated GST (IGST @ ${taxRate}%):</span>
          <span style="font-weight: 600;">${escapeHtml(formatINR(taxAmount))}</span>
        </div>
        ` : `
        <div class="calc-row" style="color: #475569;">
          <span>Central GST (CGST @ ${taxRate / 2}%):</span>
          <span style="font-weight: 600;">${escapeHtml(formatINR(taxAmount / 2))}</span>
        </div>
        <div class="calc-row" style="color: #475569;">
          <span>State GST (SGST @ ${taxRate / 2}%):</span>
          <span style="font-weight: 600;">${escapeHtml(formatINR(taxAmount / 2))}</span>
        </div>
        `}
        <div class="calc-total">
          <span>Total Invoice Value:</span>
          <span>${escapeHtml(formatINR(totalAmount))}</span>
        </div>
        <div class="calc-row" style="border-bottom: none; padding-top: 6px;">
          <span style="color: #475569;">Amount Paid / Credited:</span>
          <span style="font-weight: 700; color: #047857;">${escapeHtml(formatINR(amountPaid))}</span>
        </div>
        <div class="status-pill" style="${balanceDue > 0 ? "background: #fff1f2; color: #be123c; border: 1px solid #fecdd3;" : "background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;"}">
          <span>${balanceDue > 0 ? "Balance Payable:" : "Status:"}</span>
          <span>${balanceDue > 0 ? escapeHtml(formatINR(balanceDue)) : "Paid in Full"}</span>
        </div>
      </div>
    </div>

    <!-- Trust QR & Allocations -->
    <div class="bottom-grid avoid-break">
      <div style="border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background: #ffffff;">
        ${trustQrSrc ? `<img src="${trustQrSrc}" alt="BRAND 360s Trust QR" style="width: 100%; height: auto; display: block;" />` : ""}
      </div>
      <div>
        ${allocationsHtml}
      </div>
    </div>

    <!-- Terms & Signature -->
    <div class="avoid-break" style="border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 9.5px; color: #475569;">
      <div>
        <strong style="display: block; color: #1e293b; text-transform: uppercase; letter-spacing: 0.4px; font-size: 10px; margin-bottom: 6px;">Terms &amp; Conditions</strong>
        <ol style="margin: 0; padding-left: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 4px 20px; line-height: 1.4;">
          <li><strong style="color: #334155;">Payment Terms:</strong> Payment is due within 15/30 days of the invoice date via bank transfer, NEFT, RTGS, or UPI.</li>
          <li><strong style="color: #334155;">Government Fees:</strong> Filing, registration, domain, and hosting fees must be paid 100% in advance.</li>
          <li><strong style="color: #334155;">Third-Party Costs:</strong> Ad budgets, stock media, plugins, and software subscriptions are billed separately or funded in advance.</li>
          <li><strong style="color: #334155;">Late Payments:</strong> Overdue amounts attract 1.5% monthly interest. Services may be paused until payment is cleared.</li>
          <li><strong style="color: #334155;">Client Delays:</strong> We are not responsible for penalties or missed deadlines caused by delayed approvals, documents, or payments.</li>
          <li><strong style="color: #334155;">No Guarantees:</strong> Government approvals, registrations, search rankings, and campaign results are not guaranteed.</li>
          <li><strong style="color: #334155;">Ownership:</strong> Website code, designs, assets, and credentials are transferred only after full payment.</li>
          <li><strong style="color: #334155;">Scope &amp; Revisions:</strong> Additional revisions, filings, or services beyond the agreed scope are charged separately.</li>
          <li><strong style="color: #334155;">Taxes &amp; TDS:</strong> GST applies as specified. Applicable TDS must be deposited on time, with the certificate shared promptly.</li>
          <li><strong style="color: #334155;">Invoice Disputes:</strong> Discrepancies must be reported in writing within 7 days. E&amp;OE applies.</li>
          <li><strong style="color: #334155;">Jurisdiction:</strong> All disputes are subject to Chennai, Tamil Nadu jurisdiction.</li>
        </ol>
      </div>
      <div style="display: flex; justify-content: flex-end; align-items: flex-end; gap: 20px; margin-top: 14px;">
        ${balanceDue <= 0 ? `
        <div style="transform: rotate(-12deg); opacity: 0.9;">
          <svg width="88" height="88" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <path id="pdf-paid-top-arc" d="M 22,60 A 38,38 0 1,1 98,60" />
              <path id="pdf-paid-bottom-arc" d="M 22,64 A 38,38 0 0,0 98,64" />
            </defs>
            <circle cx="60" cy="60" r="54" fill="none" stroke="#164495" stroke-width="3.5" />
            <circle cx="60" cy="60" r="49" fill="none" stroke="#164495" stroke-width="1.2" />
            <circle cx="60" cy="60" r="30" fill="none" stroke="#164495" stroke-width="1.8" />
            <text fill="#164495" font-size="13.5" font-weight="900" font-family="sans-serif" letter-spacing="1.5">
              <textPath href="#pdf-paid-top-arc" startOffset="50%" text-anchor="middle">BRAND 360s</textPath>
            </text>
            <text fill="#164495" font-size="12.5" font-weight="900" font-family="sans-serif" letter-spacing="2">
              <textPath href="#pdf-paid-bottom-arc" startOffset="50%" text-anchor="middle">INDIA</textPath>
            </text>
            <text x="19" y="64" fill="#164495" font-size="10" text-anchor="middle">&#9733;</text>
            <text x="101" y="64" fill="#164495" font-size="10" text-anchor="middle">&#9733;</text>
            <text x="60" y="66" fill="#164495" font-size="18" font-weight="900" font-family="serif" text-anchor="middle" letter-spacing="1.2">PAID</text>
          </svg>
        </div>
        ` : ""}
        <div style="text-align: right; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-end;">
          <div style="width: 160px; border-bottom: 1px solid #94a3b8; padding-bottom: 4px; margin-bottom: 4px; font-weight: 700; color: #1e293b; font-size: 11px;">
            ${escapeHtml(settingsData.company_name)}
          </div>
          <span style="font-weight: 600; color: #334155;">Authorized Signatory</span>
          <span style="font-size: 9px; color: #94a3b8;">Electronically generated tax invoice</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
