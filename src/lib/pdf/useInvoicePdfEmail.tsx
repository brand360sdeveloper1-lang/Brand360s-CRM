"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { fetchInvoiceByIdAction, sendInvoiceEmailAction } from "@/app/actions/invoices";
import { fetchCrmSettingsAction } from "@/app/actions/settings";
import { PrintableInvoiceDocument } from "@/components/invoices/PrintableInvoiceDocument";
import { captureElementToPdfBase64, PDF_HOST_WIDTH } from "@/lib/pdf/capture-pdf";

interface CaptureJob {
  invoice: any;
  settings: any;
  filename: string;
  resolve: (att: { filename: string; contentBase64: string }) => void;
  reject: (err: Error) => void;
}

export interface SendInvoicePdfResult {
  success: boolean;
  cancelled?: boolean;
  recipient?: string;
  error?: string;
}

/**
 * Hook for dispatching the exact Tax Invoice PDF as an email attachment via Resend
 * from table rows (without needing to open the preview modal manually).
 */
export function useInvoicePdfEmail() {
  const offscreenRef = useRef<HTMLDivElement>(null);
  const [captureJob, setCaptureJob] = useState<CaptureJob | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!captureJob) return;
    let cancelled = false;

    const runCapture = async () => {
      try {
        // Wait two frames for React portal commit and layout calculation
        await new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r()))
        );

        if (cancelled) return;
        if (!offscreenRef.current) {
          throw new Error("Offscreen invoice container failed to mount.");
        }

        const pdfAttachment = await captureElementToPdfBase64(
          offscreenRef.current,
          captureJob.filename
        );
        if (!cancelled) {
          captureJob.resolve(pdfAttachment);
        }
      } catch (err: any) {
        if (!cancelled) {
          captureJob.reject(
            err instanceof Error ? err : new Error(err?.message || "Failed to generate invoice PDF.")
          );
        }
      } finally {
        if (!cancelled) {
          setCaptureJob(null);
        }
      }
    };

    runCapture();

    return () => {
      cancelled = true;
    };
  }, [captureJob]);

  const sendInvoicePdfEmail = useCallback(
    async (invoiceId: string, invoiceSummary?: any): Promise<SendInvoicePdfResult> => {
      // 1. Fetch full invoice details (items, allocations, client) & CRM settings
      const [invRes, settings] = await Promise.all([
        fetchInvoiceByIdAction(invoiceId),
        fetchCrmSettingsAction(),
      ]);

      const fullInvoice = invRes?.success && invRes?.data ? invRes.data : invoiceSummary;
      if (!fullInvoice) {
        return { success: false, error: invRes?.error || "Unable to load invoice for PDF generation." };
      }

      const clientObj = fullInvoice.client || {};
      const existingEmail = (
        clientObj.billing_email ||
        clientObj.billingEmail ||
        clientObj.email ||
        invoiceSummary?.email ||
        ""
      ).trim();

      let recipientEmail = existingEmail;
      if (!recipientEmail) {
        const companyLabel =
          clientObj.company_name ||
          clientObj.companyName ||
          invoiceSummary?.companyName ||
          "this invoice";
        const prompted = prompt(
          `Client has no registered email on file for ${companyLabel}.\nPlease enter recipient email address:`
        );
        if (!prompted || !prompted.trim()) {
          return { success: false, cancelled: true };
        }
        recipientEmail = prompted.trim();
      }

      // 2. Render exact invoice layout off-screen and capture PDF
      const invNum =
        fullInvoice.invoice_number ||
        fullInvoice.invoiceNumber ||
        invoiceSummary?.invoiceNumber ||
        "Tax-Invoice";
      const filename = `${invNum}.pdf`;

      const pdfAttachment = await new Promise<{ filename: string; contentBase64: string }>(
        (resolve, reject) => {
          setCaptureJob({
            invoice: fullInvoice,
            settings,
            filename,
            resolve,
            reject,
          });
        }
      );

      // 3. Send via Resend with PDF attached
      const res = await sendInvoiceEmailAction(invoiceId, recipientEmail, pdfAttachment);
      if (res.success) {
        return { success: true, recipient: recipientEmail };
      }

      return {
        success: false,
        error: res.error || "Failed to dispatch invoice PDF via Resend.",
      };
    },
    []
  );

  const offscreenPdfPortal =
    isMounted && captureJob && typeof document !== "undefined"
      ? createPortal(
          <div
            aria-hidden="true"
            data-pdf-capture-host="true"
            style={{
              position: "fixed",
              left: "-12000px",
              top: 0,
              width: PDF_HOST_WIDTH,
              boxSizing: "border-box",
              backgroundColor: "#ffffff",
              opacity: 1,
              pointerEvents: "none",
              zIndex: -1,
            }}
          >
            <PrintableInvoiceDocument
              ref={offscreenRef}
              invoice={captureJob.invoice}
              settings={captureJob.settings}
              forPdf={true}
              canEditDeliverables={false}
            />
          </div>,
          document.body
        )
      : null;

  return { sendInvoicePdfEmail, offscreenPdfPortal };
}
