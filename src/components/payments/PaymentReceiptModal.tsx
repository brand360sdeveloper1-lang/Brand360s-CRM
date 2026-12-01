"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  Download,
  Printer,
  Mail,
  X,
  AlertCircle,
  Receipt as ReceiptIcon,
  Loader2,
  RotateCcw,
  MessageSquare,
  Send,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useToast } from "@/components/common/ToastProvider";
import {
  fetchPaymentReceiptDetailsAction,
  sendReceiptEmailAction,
  generatePaymentReceiptAction,
  PaymentReceiptDetails,
} from "@/app/actions/receipts";
import { fetchCrmSettingsAction } from "@/app/actions/settings";
import { captureElementToPdfBase64, downloadElementAsPdf, PDF_HOST_WIDTH } from "@/lib/pdf/capture-pdf";
import { PrintableReceiptDocument } from "@/components/payments/PrintableReceiptDocument";

interface PaymentReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiptId?: string;
  paymentId?: string;
  onSuccess?: () => void;
}

export function PaymentReceiptModal({
  isOpen,
  onClose,
  receiptId,
  paymentId,
  onSuccess,
}: PaymentReceiptModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<HTMLDivElement>(null);
  const [receipt, setReceipt] = useState<PaymentReceiptDetails | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [customEmail, setCustomEmail] = useState("");
  const [showEmailInput, setShowEmailInput] = useState(false);
  const [customPhone, setCustomPhone] = useState("");
  const [showWhatsAppInput, setShowWhatsAppInput] = useState(false);
  const { success, error: toastError } = useToast();

  const [activeLookupId, setActiveLookupId] = useState<string | undefined>(receiptId || paymentId);

  useEffect(() => {
    setActiveLookupId(receiptId || paymentId);
  }, [receiptId, paymentId]);

  const loadReceiptData = async (overrideId?: string) => {
    const lookup = overrideId || activeLookupId;
    if (!lookup) return;
    setIsLoading(true);
    setFetchError(null);

    try {
      const [recRes, settRes] = await Promise.all([
        fetchPaymentReceiptDetailsAction(lookup),
        fetchCrmSettingsAction(),
      ]);

      if (recRes.success && recRes.receipt) {
        setReceipt(recRes.receipt);
        setCustomEmail(recRes.receipt.client?.email || "");
        setCustomPhone(recRes.receipt.client?.phone || "");
        setFetchError(null);
      } else {
        setFetchError(recRes.error || "Failed to load payment receipt.");
      }

      if (settRes) {
        setSettings(settRes);
      }
    } catch (err: any) {
      setFetchError(err.message || "Failed to connect to server.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && (receiptId || paymentId)) {
      loadReceiptData(receiptId || paymentId);
    } else {
      setReceipt(null);
      setFetchError(null);
      setShowEmailInput(false);
      setShowWhatsAppInput(false);
    }
  }, [isOpen, receiptId, paymentId]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    const target = pdfRef.current || printRef.current;
    if (!target || !receipt) return;
    setIsDownloading(true);

    try {
      const recNum = receipt.receiptNumber || "Payment-Receipt";
      await downloadElementAsPdf(target, `${recNum}.pdf`);
      success("PDF generated", "Payment receipt downloaded successfully.");
    } catch (err: any) {
      console.error("Receipt PDF rendering error:", err);
      toastError("Download failed", err.message || "Failed to generate receipt PDF.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRegenerate = async () => {
    const pId = receipt?.payment?.id || paymentId;
    if (!pId) return;

    setIsRegenerating(true);
    try {
      const res = await generatePaymentReceiptAction({ paymentId: pId });
      if (res.success && res.receipt?.id) {
        success("Receipt generated", "Payment receipt successfully synced.");
        setActiveLookupId(res.receipt.id);
        await loadReceiptData(res.receipt.id);
        if (onSuccess) onSuccess();
      } else {
        toastError("Generation failed", res.error || "Failed to generate receipt.");
      }
    } catch (err: any) {
      toastError("Error", err.message || "Failed to regenerate receipt.");
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSendEmail = async () => {
    const target = pdfRef.current || printRef.current;
    if (!receipt?.id || !target) return;
    setIsSendingEmail(true);

    try {
      const recNum = receipt.receiptNumber || "Payment-Receipt";
      const pdfAttachment = await captureElementToPdfBase64(target, `${recNum}.pdf`);
      const res = await sendReceiptEmailAction(
        receipt.id,
        customEmail.trim() || undefined,
        pdfAttachment
      );
      if (res.success) {
        success("Receipt PDF emailed", `Sent ${recNum}.pdf to ${customEmail.trim() || receipt.client?.email || "client"}.`);
        setShowEmailInput(false);
      } else {
        toastError("Email dispatch failed", res.error);
      }
    } catch (err: any) {
      toastError("Delivery failed", err?.message || "Failed to generate or dispatch receipt PDF.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleOpenMailApp = () => {
    const recNum = receipt?.receiptNumber;
    const recipient = customEmail.trim() || receipt?.client?.email || "";
    const subject = `Payment Receipt ${recNum} | BRAND 360s`;
    const body = `Dear ${receipt?.client?.contactPerson || receipt?.client?.companyName || "Valued Client"},\n\nWe acknowledge receipt of ${formatINR(receipt?.amountReceived || 0)}.\nReceipt No: ${recNum}\nPayment Method: ${receipt?.paymentMethod || "-"}\n\nThank you,\nBRAND 360s`;
    window.open(`mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, "_blank");
  };

  const handleSendWhatsApp = () => {
    const recNum = receipt?.receiptNumber;
    const clientName = receipt?.client?.companyName || "Valued Client";
    const contact = receipt?.client?.contactPerson || clientName;
    const phoneToUse = customPhone.trim() || receipt?.client?.phone || "";

    const msg = [
      `*PAYMENT RECEIPT - BRAND 360s*`,
      ``,
      `Hello *${contact}*,`,
      `We have received and verified your payment. Thank you!`,
      ``,
      `🧾 *Receipt No:* ${recNum}`,
      `🏢 *Client:* ${clientName}`,
      `💵 *Amount Received:* ${formatINR(receipt?.amountReceived || 0)}`,
      `💳 *Payment Method:* ${receipt?.paymentMethod || "-"}`,
      receipt?.transactionRef ? `🔖 *Ref / UTR:* ${receipt.transactionRef}` : null,
      `📅 *Date:* ${receipt?.paymentDate || "-"}`,
      ``,
      `Thank you for your business!`,
      `*BRAND 360s Team*`,
    ].filter(Boolean).join("\n");

    let cleanPhone = phoneToUse.replace(/\D/g, "");
    if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Control Bar */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#077EA1] flex items-center justify-center">
              <ReceiptIcon size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 text-sm">
                  {receipt?.receiptNumber || "Payment Receipt"}
                </span>
                {receipt && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Verified Credited
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">Official Payment Acknowledgement</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {receipt && (
              <>
                <button
                  onClick={() => {
                    setShowWhatsAppInput(!showWhatsAppInput);
                    if (showEmailInput) setShowEmailInput(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                  title="Share receipt via WhatsApp"
                >
                  <MessageSquare size={13} />
                  <span className="hidden sm:inline">WhatsApp</span>
                </button>

                <button
                  onClick={() => {
                    const next = !showEmailInput;
                    setShowEmailInput(next);
                    if (showWhatsAppInput) setShowWhatsAppInput(false);
                    if (next && !customEmail && receipt?.client?.email) {
                      setCustomEmail(receipt.client.email);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                  title="Send payment receipt via Resend email"
                >
                  <Mail size={13} />
                  <span className="hidden sm:inline">Email</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                  title="Print receipt"
                >
                  <Printer size={13} />
                  <span className="hidden sm:inline">Print</span>
                </button>

                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloading}
                  className="px-3 py-1.5 rounded-lg bg-[#243E76] hover:bg-[#1B2F5B] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                  title="Download receipt PDF"
                >
                  {isDownloading ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                  <span>Download PDF</span>
                </button>
              </>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* WhatsApp Input Bar */}
        {showWhatsAppInput && receipt && (
          <div className="bg-emerald-50/80 border-b border-emerald-100 px-6 py-2.5 flex items-center gap-2 sm:gap-3 flex-wrap animate-in fade-in slide-in-from-top-1 duration-150">
            <span className="text-xs font-semibold text-emerald-800">Client WhatsApp Phone:</span>
            <input
              type="text"
              value={customPhone}
              onChange={(e) => setCustomPhone(e.target.value)}
              placeholder="e.g. 9876543210 (10 digits or with +91)"
              className="flex-1 min-w-[200px] max-w-sm px-3 py-1 text-xs border border-emerald-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white text-slate-900"
            />
            <button
              onClick={handleSendWhatsApp}
              className="px-3 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <MessageSquare size={12} />
              <span>Open WhatsApp</span>
            </button>
          </div>
        )}

        {/* Email Input Bar */}
        {showEmailInput && receipt && (
          <div className="bg-sky-50/80 border-b border-sky-100 px-6 py-2.5 flex items-center gap-2 sm:gap-3 flex-wrap animate-in fade-in slide-in-from-top-1 duration-150">
            <span className="text-xs font-semibold text-slate-700">Recipient Email:</span>
            <input
              type="email"
              value={customEmail}
              onChange={(e) => setCustomEmail(e.target.value)}
              placeholder="billing@clientcompany.com"
              className="flex-1 min-w-[200px] max-w-sm px-3 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#077EA1] bg-white"
            />
            <button
              onClick={handleSendEmail}
              disabled={isSendingEmail || !customEmail.trim()}
              className="px-3 py-1 text-xs font-bold rounded-lg bg-[#077EA1] hover:bg-[#05607C] text-white flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {isSendingEmail ? <Loader2 size={12} className="animate-spin" /> : <Mail size={12} />}
              <span>{isSendingEmail ? "Dispatching..." : "Send via Resend"}</span>
            </button>
            <button
              onClick={handleOpenMailApp}
              className="px-3 py-1 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-1 cursor-pointer"
              title="Open in your default email client (Outlook, Mail, etc.)"
            >
              <Send size={12} />
              <span>Open Mail App</span>
            </button>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/60 flex justify-center">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 size={28} className="animate-spin text-[#077EA1]" />
              <p className="text-xs font-semibold">Generating receipt preview...</p>
            </div>
          ) : fetchError ? (
            <div className="py-16 text-center max-w-md mx-auto space-y-3">
              <AlertCircle size={36} className="text-amber-500 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">Receipt Not Available</h4>
              <p className="text-xs text-slate-500">{fetchError}</p>
              <button
                onClick={handleRegenerate}
                disabled={isRegenerating}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#243E76] text-white text-xs font-bold hover:bg-[#1B2F5B] transition-all cursor-pointer shadow-2xs"
              >
                {isRegenerating ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                <span>Generate Receipt Now</span>
              </button>
            </div>
          ) : receipt ? (
            <PrintableReceiptDocument ref={printRef} receipt={receipt} settings={settings} />
          ) : null}
        </div>
      </div>

      {/* Dedicated crisp A4 offscreen host for identical Download PDF & Email PDF */}
      {receipt && (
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
          <PrintableReceiptDocument ref={pdfRef} receipt={receipt} settings={settings} forPdf={true} />
        </div>
      )}
    </div>
  );
}
