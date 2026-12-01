/**
 * Resend Email Dispatcher for BRAND 360s CRM
 * 
 * Dispatches emails with PDF attachments (Tax Invoices & Payment Receipts)
 * via the Resend HTTP API.
 */

export interface EmailAttachment {
  filename: string;
  /** Base64-encoded file contents (without data URI prefix) */
  content: string;
  content_type?: string;
}

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Dispatch an email (with optional PDF attachments) using the Resend HTTP API.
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
      error:
        "RESEND_API_KEY is missing in server environment variables. Please add RESEND_API_KEY in Netlify Site Configuration (or .env.local for local development) and redeploy.",
    };
  }

  // Sender preference: custom env -> options.from -> default verified or onboarding domain
  const configuredSender = process.env.RESEND_FROM_EMAIL?.trim();
  const defaultSender = configuredSender || "Brand360s CRM <onboarding@resend.dev>";
  const sender = options.from || defaultSender;

  const toRecipients = Array.isArray(options.to) ? options.to.filter(Boolean) : [options.to].filter(Boolean);

  if (toRecipients.length === 0) {
    return {
      success: false,
      error: "Recipient email address is missing or invalid.",
    };
  }

  const sanitizedAttachments = Array.isArray(options.attachments)
    ? options.attachments
        .filter((att) => att?.filename && att?.content)
        .map((att) => ({
          filename: att.filename,
          content: att.content.includes("base64,")
            ? att.content.slice(att.content.indexOf("base64,") + 7)
            : att.content,
          content_type: att.content_type || "application/pdf",
        }))
    : undefined;

  const payload = {
    from: sender,
    to: toRecipients,
    subject: options.subject,
    html: options.html,
    ...(options.text ? { text: options.text } : {}),
    ...(options.replyTo ? { reply_to: options.replyTo } : {}),
    ...(sanitizedAttachments?.length ? { attachments: sanitizedAttachments } : {}),
  };

  try {
    const response = await fetch("https://api.resend.com/emails", {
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

      if (isUnverifiedDomain && sender !== "Brand360s CRM <onboarding@resend.dev>") {
        console.warn("[Resend] Custom domain not verified. Retrying dispatch via onboarding@resend.dev...");
        const fallbackResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...payload,
            from: "Brand360s CRM <onboarding@resend.dev>",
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

function escapeHtml(val?: string | null): string {
  return String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Clean cover-note HTML body for attached Tax Invoice PDF emails (no redundant HTML invoice template).
 */
export function buildInvoiceEmailHtml(params: {
  invoiceNumber: string;
  clientName: string;
  contactPerson?: string;
  dueDate?: string;
}): string {
  const greetingName = escapeHtml(params.contactPerson || params.clientName || "Valued Client");
  const company = escapeHtml(params.clientName || "your organization");
  const invNum = escapeHtml(params.invoiceNumber);
  const dueLine = params.dueDate
    ? `<p style="margin: 0 0 12px 0;">Due Date: <strong>${escapeHtml(params.dueDate)}</strong></p>`
    : "";

  return `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; font-size: 14px; line-height: 1.6; max-width: 560px;">
  <p style="margin: 0 0 12px 0;">Dear <strong>${greetingName}</strong>,</p>
  <p style="margin: 0 0 12px 0;">
    Please find attached the Tax Invoice <strong>${invNum}</strong> for <strong>${company}</strong> as a PDF document.
  </p>
  ${dueLine}
  <p style="margin: 0 0 16px 0;">
    Kindly review the attached invoice PDF for full service deliverables, GST breakdown, and remittance details.
  </p>
  <p style="margin: 0;">
    Warm regards,<br/>
    <strong>BRAND 360s Finance &amp; Accounts</strong>
  </p>
</div>
  `.trim();
}

/**
 * Clean cover-note HTML body for attached Payment Receipt PDF emails.
 */
export function buildReceiptEmailHtml(params: {
  receiptNumber: string;
  clientName: string;
  contactPerson?: string;
  paymentDate?: string;
}): string {
  const greetingName = escapeHtml(params.contactPerson || params.clientName || "Valued Client");
  const recNum = escapeHtml(params.receiptNumber);
  const datePart = params.paymentDate ? ` dated <strong>${escapeHtml(params.paymentDate)}</strong>` : "";

  return `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; font-size: 14px; line-height: 1.6; max-width: 560px;">
  <p style="margin: 0 0 12px 0;">Dear <strong>${greetingName}</strong>,</p>
  <p style="margin: 0 0 12px 0;">
    Thank you for your payment. Please find attached your official Payment Receipt <strong>${recNum}</strong>${datePart} as a PDF document.
  </p>
  <p style="margin: 0;">
    Warm regards,<br/>
    <strong>BRAND 360s Finance &amp; Accounts</strong>
  </p>
</div>
  `.trim();
}
