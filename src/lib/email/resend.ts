/**
 * Resend Email Dispatcher for BRAND 360s CRM
 * 
 * Provides a reliable, unified email dispatching engine for tax invoices,
 * payment receipts, and client communications.
 */

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Dispatch an email using the Resend HTTP API.
 * 
 * Automatically handles:
 * - API Key presence verification
 * - Dynamic sender fallbacks (custom domain -> onboarding@resend.dev)
 * - Detailed error extraction and reporting
 */
export async function sendEmailWithResend(options: SendEmailOptions): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey || apiKey === "your_resend_api_key_here" || apiKey.includes("your_resend_api_key")) {
    return {
      success: false,
      error: "RESEND_API_KEY is not configured in .env.local. Please add your Resend API key to enable email sending.",
    };
  }

  // Sender preference: custom env -> options.from -> default verified or onboarding domain
  const configuredSender = process.env.RESEND_FROM_EMAIL?.trim();
  const defaultSender = configuredSender || "BRAND 360s Invoicing <invoices@brand360s.co>";
  const sender = options.from || defaultSender;

  const toRecipients = Array.isArray(options.to) ? options.to.filter(Boolean) : [options.to].filter(Boolean);

  if (toRecipients.length === 0) {
    return {
      success: false,
      error: "Recipient email address is missing or invalid.",
    };
  }

  const payload = {
    from: sender,
    to: toRecipients,
    subject: options.subject,
    html: options.html,
    ...(options.text ? { text: options.text } : {}),
    ...(options.replyTo ? { reply_to: options.replyTo } : {}),
  };

  try {
    let response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const errMsg = errJson?.message || `Resend API returned status ${response.status}`;

      // If the error is due to an unverified custom domain, retry once with onboarding@resend.dev
      const isUnverifiedDomain =
        errMsg.toLowerCase().includes("domain") ||
        errMsg.toLowerCase().includes("not verified") ||
        errMsg.toLowerCase().includes("verify your domain");

      if (isUnverifiedDomain && sender !== "BRAND 360s <onboarding@resend.dev>") {
        console.warn("[Resend] Custom domain not verified. Retrying dispatch via onboarding@resend.dev...");
        const fallbackResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...payload,
            from: "BRAND 360s <onboarding@resend.dev>",
          }),
        });

        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          return { success: true, messageId: fallbackData?.id };
        } else {
          const fallbackErrJson = await fallbackResponse.json().catch(() => ({}));
          return {
            success: false,
            error: fallbackErrJson?.message || errMsg,
          };
        }
      }

      return { success: false, error: errMsg };
    }

    const data = await response.json();
    return { success: true, messageId: data?.id };
  } catch (err: any) {
    console.error("[Resend] Network/dispatch error:", err);
    return {
      success: false,
      error: err.message || "Network error occurred while connecting to Resend.",
    };
  }
}

/**
 * Format currency for HTML emails
 */
function formatCurrency(amount: number): string {
  return "₹" + Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Generate responsive branded HTML template for Tax Invoices
 */
export function buildInvoiceEmailHtml(params: {
  invoiceNumber: string;
  clientName: string;
  contactPerson?: string;
  issueDate?: string;
  dueDate?: string;
  totalAmount: number;
  amountPaid?: number;
  balanceDue?: number;
  bankDetails?: {
    bankName?: string;
    accountNumber?: string;
    ifsc?: string;
    accountHolder?: string;
    upiId?: string;
  };
  notes?: string;
}): string {
  const {
    invoiceNumber,
    clientName,
    contactPerson,
    issueDate,
    dueDate,
    totalAmount,
    amountPaid = 0,
    balanceDue = Math.max(0, totalAmount - amountPaid),
    bankDetails = {},
  } = params;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tax Invoice ${invoiceNumber}</title>
</head>
<body style="margin: 0; padding: 24px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #1e3a8a 0%, #0481A2 100%); padding: 32px 28px; text-align: left; color: #ffffff;">
      <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">BRAND 360s</h1>
      <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9; font-weight: 400;">Strategic Branding • Digital Excellence • Enterprise Growth</p>
    </div>

    <!-- Main Body -->
    <div style="padding: 28px;">
      <p style="font-size: 15px; line-height: 1.6; margin-top: 0;">
        Dear <strong>${contactPerson || clientName}</strong>,
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #475569;">
        Please find your official tax invoice details for <strong>${clientName}</strong> below.
      </p>

      <!-- Key Invoice Highlights Card -->
      <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 20px; margin: 24px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; color: #64748b; width: 45%;">Invoice Number:</td>
            <td style="padding: 6px 0; font-weight: 700; color: #0f172a; font-family: monospace; font-size: 14px; text-align: right;">${invoiceNumber}</td>
          </tr>
          ${issueDate ? `
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Issue Date:</td>
            <td style="padding: 6px 0; color: #334155; text-align: right;">${issueDate}</td>
          </tr>
          ` : ""}
          ${dueDate ? `
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Payment Due Date:</td>
            <td style="padding: 6px 0; color: #b91c1c; font-weight: 600; text-align: right;">${dueDate}</td>
          </tr>
          ` : ""}
          <tr style="border-top: 1px dashed #cbd5e1;">
            <td style="padding: 10px 0 6px 0; font-weight: 600; color: #334155;">Total Invoice Amount:</td>
            <td style="padding: 10px 0 6px 0; font-weight: 700; color: #0284c7; font-size: 16px; text-align: right;">${formatCurrency(totalAmount)}</td>
          </tr>
          ${amountPaid > 0 ? `
          <tr>
            <td style="padding: 6px 0; color: #16a34a; font-weight: 600;">Amount Paid:</td>
            <td style="padding: 6px 0; color: #16a34a; font-weight: 700; text-align: right;">${formatCurrency(amountPaid)}</td>
          </tr>
          ` : ""}
          <tr style="border-top: 1px solid #94a3b8;">
            <td style="padding: 10px 0 4px 0; font-weight: 800; font-size: 14px; color: #0f172a;">Balance Due:</td>
            <td style="padding: 10px 0 4px 0; font-weight: 800; font-size: 18px; color: ${balanceDue > 0 ? "#dc2626" : "#16a34a"}; text-align: right;">
              ${balanceDue > 0 ? formatCurrency(balanceDue) : "PAID IN FULL"}
            </td>
          </tr>
        </table>
      </div>

      <!-- Payment Remittance Bank Details -->
      ${bankDetails.accountNumber ? `
      <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 12px; padding: 18px; margin: 24px 0;">
        <h3 style="margin: 0 0 12px 0; font-size: 13px; font-weight: 700; color: #6b21a8; text-transform: uppercase; letter-spacing: 0.5px;">
          Bank Account Details for Remittance
        </h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px; color: #4b5563;">
          ${bankDetails.bankName ? `
          <tr>
            <td style="padding: 4px 0; width: 35%;">Bank Name:</td>
            <td style="padding: 4px 0; font-weight: 600; color: #1f2937;">${bankDetails.bankName}</td>
          </tr>
          ` : ""}
          ${bankDetails.accountHolder ? `
          <tr>
            <td style="padding: 4px 0;">Account Name:</td>
            <td style="padding: 4px 0; font-weight: 600; color: #1f2937;">${bankDetails.accountHolder}</td>
          </tr>
          ` : ""}
          <tr>
            <td style="padding: 4px 0;">Account Number:</td>
            <td style="padding: 4px 0; font-weight: 700; font-family: monospace; color: #1f2937;">${bankDetails.accountNumber}</td>
          </tr>
          ${bankDetails.ifsc ? `
          <tr>
            <td style="padding: 4px 0;">IFSC Code:</td>
            <td style="padding: 4px 0; font-weight: 700; font-family: monospace; color: #1f2937;">${bankDetails.ifsc}</td>
          </tr>
          ` : ""}
          ${bankDetails.upiId ? `
          <tr>
            <td style="padding: 4px 0;">UPI ID:</td>
            <td style="padding: 4px 0; font-weight: 700; font-family: monospace; color: #0481A2;">${bankDetails.upiId}</td>
          </tr>
          ` : ""}
        </table>
      </div>
      ` : ""}

      <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
        Kindly quote invoice number <strong>${invoiceNumber}</strong> in your payment remarks or UTR transaction reference.
      </p>

      <p style="font-size: 13px; color: #334155; margin-top: 24px;">
        Warm regards,<br>
        <strong>Finance &amp; Accounts Team</strong><br>
        BRAND 360S PRIVATE LIMITED
      </p>
    </div>

    <!-- Footer -->
    <div style="background-color: #f1f5f9; padding: 18px 28px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
      <p style="margin: 0;">This is an automated system email generated by BRAND 360s CRM.</p>
      <p style="margin: 4px 0 0 0;">© ${new Date().getFullYear()} BRAND 360S PRIVATE LIMITED. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Generate responsive branded HTML template for Payment Receipts
 */
export function buildReceiptEmailHtml(params: {
  receiptNumber: string;
  clientName: string;
  contactPerson?: string;
  paymentDate: string;
  amountReceived: number;
  paymentMethod: string;
  transactionRef?: string;
  invoiceNumber?: string;
}): string {
  const {
    receiptNumber,
    clientName,
    contactPerson,
    paymentDate,
    amountReceived,
    paymentMethod,
    transactionRef,
    invoiceNumber,
  } = params;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Receipt ${receiptNumber}</title>
</head>
<body style="margin: 0; padding: 24px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #065f46 0%, #059669 100%); padding: 32px 28px; text-align: left; color: #ffffff;">
      <div style="display: inline-block; background: rgba(255, 255, 255, 0.2); padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-bottom: 8px;">
        Payment Acknowledged
      </div>
      <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">BRAND 360s</h1>
      <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9;">Official Payment Receipt • Verified &amp; Recorded</p>
    </div>

    <!-- Main Body -->
    <div style="padding: 28px;">
      <p style="font-size: 15px; line-height: 1.6; margin-top: 0;">
        Dear <strong>${contactPerson || clientName}</strong>,
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #475569;">
        We have received and verified your payment. Thank you for your continued trust and business partnership.
      </p>

      <!-- Key Receipt Card -->
      <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 20px; margin: 24px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; color: #64748b; width: 45%;">Receipt Number:</td>
            <td style="padding: 6px 0; font-weight: 700; color: #065f46; font-family: monospace; font-size: 14px; text-align: right;">${receiptNumber}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Payment Date:</td>
            <td style="padding: 6px 0; color: #334155; text-align: right;">${paymentDate}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Payment Mode:</td>
            <td style="padding: 6px 0; color: #334155; text-align: right;">${paymentMethod}</td>
          </tr>
          ${transactionRef ? `
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Transaction Ref / UTR:</td>
            <td style="padding: 6px 0; font-family: monospace; color: #334155; text-align: right;">${transactionRef}</td>
          </tr>
          ` : ""}
          ${invoiceNumber ? `
          <tr>
            <td style="padding: 6px 0; color: #64748b;">Linked Invoice:</td>
            <td style="padding: 6px 0; font-family: monospace; font-weight: 600; color: #0284c7; text-align: right;">${invoiceNumber}</td>
          </tr>
          ` : ""}
          <tr style="border-top: 1px solid #6ee7b7;">
            <td style="padding: 12px 0 4px 0; font-weight: 800; font-size: 14px; color: #065f46;">Amount Received:</td>
            <td style="padding: 12px 0 4px 0; font-weight: 800; font-size: 20px; color: #059669; text-align: right;">
              ${formatCurrency(amountReceived)}
            </td>
          </tr>
        </table>
      </div>

      <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
        This document serves as your official digital receipt from BRAND 360S PRIVATE LIMITED.
      </p>

      <p style="font-size: 13px; color: #334155; margin-top: 24px;">
        Warm regards,<br>
        <strong>Finance &amp; Accounts Team</strong><br>
        BRAND 360S PRIVATE LIMITED
      </p>
    </div>

    <!-- Footer -->
    <div style="background-color: #f1f5f9; padding: 18px 28px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
      <p style="margin: 0;">This is an automated payment confirmation issued by BRAND 360s CRM.</p>
      <p style="margin: 4px 0 0 0;">© ${new Date().getFullYear()} BRAND 360S PRIVATE LIMITED. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}
