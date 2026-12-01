"use client";

import React, { useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Download, Printer, Mail, X, AlertCircle, Loader2, MessageSquare } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { getServiceDeliverables } from "@/lib/constants/service-deliverables";
import { useToast } from "@/components/common/ToastProvider";
import {
  sendInvoiceEmailAction,
  fetchInvoiceByIdAction,
  updateInvoiceItemDeliverablesAction,
  fetchServiceDeliverablesLibraryAction,
  addServiceDeliverableToLibraryAction,
} from "@/app/actions/invoices";
import { getCurrentUserProfileAction } from "@/app/actions/profile";
import { fetchCrmSettingsAction } from "@/app/actions/settings";
import { PrintableInvoiceDocument, DEFAULT_INVOICE_SETTINGS } from "@/components/invoices/PrintableInvoiceDocument";
import { captureElementToPdfBase64, downloadElementAsPdf, PDF_HOST_WIDTH } from "@/lib/pdf/capture-pdf";

interface InvoicePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice?: any;
  invoiceId?: string;
  settings?: any;
  onSuccess?: () => void;
}

export function InvoicePreviewModal({
  isOpen,
  onClose,
  invoice: initialInvoice,
  invoiceId,
  settings: initialSettings,
  onSuccess,
}: InvoicePreviewModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<HTMLDivElement>(null);
  const [invoice, setInvoice] = useState<any>(initialInvoice || null);
  const [settings, setSettings] = useState<any>(initialSettings || null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [customEmail, setCustomEmail] = useState("");
  const [showEmailInput, setShowEmailInput] = useState(false);
  const [customPhone, setCustomPhone] = useState("");
  const [showWhatsAppInput, setShowWhatsAppInput] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { success, error: toastError } = useToast();

  const reqIdRef = useRef(0);

  // Mount tracking for React Portal SSR safety
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Background scroll lock with exact scroll position preservation
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY || document.documentElement.scrollTop;
    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;
    const originalTop = document.body.style.top;
    const originalWidth = document.body.style.width;

    // Lock body scroll and prevent jumping/shifting
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.top = originalTop;
      document.body.style.width = originalWidth;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  // Sync initialInvoice if passed or changed
  useEffect(() => {
    if (initialInvoice) {
      setInvoice(initialInvoice);
      setFetchError(null);
    }
  }, [initialInvoice]);

  // Sync initialSettings if passed or changed
  useEffect(() => {
    if (initialSettings) {
      setSettings(initialSettings);
    }
  }, [initialSettings]);

  // Fetch complete invoice data (including client, items, allocations) and CRM settings
  useEffect(() => {
    if (!isOpen) {
      setFetchError(null);
      return;
    }

    const currentReq = ++reqIdRef.current;
    const targetId = invoiceId || initialInvoice?.id || initialInvoice?.invoice_number;

    if (!targetId) {
      if (!initialInvoice) {
        setFetchError("No invoice ID provided.");
      }
      return;
    }

    console.log("[InvoicePreviewModal] Modal opened, fetching complete data for:", targetId);
    setIsLoading(true);
    setFetchError(null);

    Promise.all([
      fetchInvoiceByIdAction(targetId),
      initialSettings ? Promise.resolve(initialSettings) : fetchCrmSettingsAction(),
    ])
      .then(([invRes, sett]) => {
        if (currentReq !== reqIdRef.current) return;

        console.log("[InvoicePreviewModal] Data received:", { invRes, sett });

        if (invRes && invRes.success && invRes.data) {
          setInvoice(invRes.data);
          setFetchError(null);
        } else if (invRes && !invRes.success) {
          // If fetch fails but we already had initialInvoice with enough details, fallback gracefully
          if (initialInvoice) {
            console.warn("[InvoicePreviewModal] Complete fetch failed, falling back to initial invoice:", invRes.error);
            setInvoice(initialInvoice);
          } else {
            setFetchError(invRes?.error || "Failed to load invoice.");
          }
        } else if (invRes) {
          // Backward compatibility if returned direct data
          setInvoice(invRes);
          setFetchError(null);
        } else {
          setFetchError("Invoice record could not be found.");
        }

        if (sett) {
          setSettings(sett);
        }
      })
      .catch((err: any) => {
        if (currentReq !== reqIdRef.current) return;
        console.error("[InvoicePreviewModal] Error fetching invoice preview data:", err);
        if (initialInvoice) {
          setInvoice(initialInvoice);
        } else {
          setFetchError(err.message || "Failed to load invoice details.");
        }
      })
      .finally(() => {
        if (currentReq === reqIdRef.current) {
          setIsLoading(false);
          console.log("[InvoicePreviewModal] Data loading finished.");
        }
      });
  }, [isOpen, invoiceId, initialInvoice, initialSettings]);

  const [canEditDeliverables, setCanEditDeliverables] = useState(false);
  const [editingItem, setEditingItem] = useState<{ id: string; description: string; deliverables: string[] } | null>(null);
  const [newDeliverableText, setNewDeliverableText] = useState("");
  const [isSavingDeliverables, setIsSavingDeliverables] = useState(false);

  useEffect(() => {
    if (isOpen) {
      getCurrentUserProfileAction().then((prof: any) => {
        const email = String(prof?.email || "").trim().toLowerCase();
        const isAdmin = prof?.role?.toLowerCase() === "admin";
        setCanEditDeliverables(
          isAdmin || email === "growth.brand360@gmail.com" || email === "growth.brand360s@gmail.com"
        );
      });
    }
  }, [isOpen]);

  const [libraryDeliverables, setLibraryDeliverables] = useState<string[]>([]);
  const [librarySearch, setLibrarySearch] = useState("");
  const [showLibraryDropdown, setShowLibraryDropdown] = useState(false);
  const [saveToLibrary, setSaveToLibrary] = useState(false);

  const openDeliverablesEditor = async (item: any, currentDeliverables: string[]) => {
    setNewDeliverableText("");
    setLibrarySearch("");
    setShowLibraryDropdown(false);
    setSaveToLibrary(false);
    setLibraryDeliverables(getServiceDeliverables(item.description));
    setEditingItem({
      id: item.id,
      description: item.description,
      deliverables: [...currentDeliverables],
    });
    const libRes = await fetchServiceDeliverablesLibraryAction(item.description);
    if (libRes?.deliverables) {
      setLibraryDeliverables(libRes.deliverables);
    }
  };

  const handleSaveDeliverables = async () => {
    if (!editingItem || !invoice?.id || isSavingDeliverables) return;
    setIsSavingDeliverables(true);
    try {
      const res = await updateInvoiceItemDeliverablesAction({
        invoiceId: invoice.id,
        itemId: editingItem.id,
        deliverables: editingItem.deliverables,
      });
      if (res.error) {
        toastError("Failed to update deliverables", res.error);
        return;
      }

      const savedDeliverables = res.deliverables ?? editingItem.deliverables;

      // Immediately update local invoice state so the preview reflects changes without flicker or refresh
      setInvoice((prev: any) => {
        if (!prev) return prev;
        const updateList = (arr: any[]) =>
          arr.map((it: any) =>
            it.id === editingItem.id ? { ...it, deliverables: savedDeliverables } : it
          );
        return {
          ...prev,
          items: Array.isArray(prev.items) ? updateList(prev.items) : prev.items,
          invoice_items: Array.isArray(prev.invoice_items)
            ? updateList(prev.invoice_items)
            : prev.invoice_items,
        };
      });

      setEditingItem(null);
      success("Deliverables Updated", "Invoice deliverables saved without altering financial totals.");

      // Refresh full invoice in background to keep server state in sync
      const refreshed = await fetchInvoiceByIdAction(invoice.id);
      if (refreshed?.success && refreshed?.data) {
        setInvoice(refreshed.data);
      }
    } catch (err: any) {
      toastError("Failed to update deliverables", err?.message || "Unexpected error while saving.");
    } finally {
      setIsSavingDeliverables(false);
    }
  };

  if (!isOpen) return null;

  const renderContent = (content: React.ReactNode) => {
    if (!isMounted || typeof document === "undefined") {
      return content;
    }
    return createPortal(content, document.body);
  };

  if (isLoading && !invoice) {
    return renderContent(
      <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 max-w-sm w-full text-center space-y-3">
          <Loader2 size={24} className="animate-spin text-[#0481A2] mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">Loading Invoice Preview...</h3>
          <p className="text-xs text-slate-500">Retrieving GST invoice data and client details</p>
          <button
            onClick={onClose}
            className="mt-2 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  if (fetchError && !invoice) {
    return renderContent(
      <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <div className="bg-white rounded-2xl shadow-xl border border-rose-100 p-8 max-w-sm w-full text-center space-y-3">
          <AlertCircle size={28} className="text-rose-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">Failed to Load Invoice</h3>
          <p className="text-xs text-slate-500">{fetchError}</p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={() => {
                const targetId = invoiceId || initialInvoice?.id;
                if (targetId) {
                  setIsLoading(true);
                  setFetchError(null);
                  fetchInvoiceByIdAction(targetId)
                    .then((res) => {
                      if (res.success && res.data) setInvoice(res.data);
                      else setFetchError(res.error || "Failed to load.");
                    })
                    .catch((err) => setFetchError(err.message))
                    .finally(() => setIsLoading(false));
                }
              }}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#0481A2] text-white hover:bg-[#036c88] rounded-lg cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!invoice) return null;

  const client = invoice?.client || {};
  const settingsData = settings || DEFAULT_INVOICE_SETTINGS;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    const target = pdfRef.current || printRef.current;
    if (!target) return;
    setIsDownloading(true);
    const invNum = invoice?.invoiceNumber || invoice?.invoice_number || "Tax-Invoice";
    console.log("[InvoicePreviewModal] Starting crisp A4 PDF rendering for invoice:", invNum);

    try {
      await downloadElementAsPdf(target, `${invNum}.pdf`);
      console.log("[InvoicePreviewModal] PDF rendering & download completed successfully.");
      success("PDF generated", "Invoice downloaded successfully.");
    } catch (err: any) {
      console.error("[InvoicePreviewModal] PDF rendering error:", err);
      toastError("Download failed", err.message || "Failed to generate PDF.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSendEmail = async () => {
    const target = pdfRef.current || printRef.current;
    if (!invoice?.id || !target) return;
    setIsSendingEmail(true);
    try {
      const invNum = invoice?.invoiceNumber || invoice?.invoice_number || "Tax-Invoice";
      const pdfAttachment = await captureElementToPdfBase64(target, `${invNum}.pdf`);
      const res = await sendInvoiceEmailAction(
        invoice.id,
        customEmail.trim() || undefined,
        pdfAttachment
      );
      if (res.success) {
        success("Invoice PDF emailed", `Sent ${invNum}.pdf to ${customEmail.trim() || client?.billingEmail || client?.billing_email || client?.email || "client"}.`);
        setShowEmailInput(false);
        if (onSuccess) onSuccess();
      } else {
        toastError("Email dispatch failed", res.error);
      }
    } catch (err: any) {
      toastError("Delivery failed", err?.message || "Failed to generate or dispatch invoice PDF.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleOpenMailApp = () => {
    const invNum = invoice?.invoiceNumber || invoice?.invoice_number;
    const recipient = customEmail.trim() || client?.email || "";
    const subject = `Invoice ${invNum} | BRAND 360s`;
    const body = `Dear ${client?.contactPerson || client?.companyName || "Valued Client"},\n\nPlease find your tax invoice ${invNum} for ${formatINR(totalAmount)}.\nDue Date: ${invoice?.dueDate || invoice?.due_date || "-"}\nBalance Due: ${formatINR(balanceDue)}\n\nThank you,\nBRAND 360s`;
    window.open(`mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, "_blank");
  };

  const handleSendWhatsApp = () => {
    const invNum = invoice?.invoiceNumber || invoice?.invoice_number;
    const clientName = client?.companyName || client?.company_name || "Valued Client";
    const contact = client?.contactPerson || client?.contact_person || clientName;
    const phoneToUse = customPhone.trim() || client?.phone || client?.alternate_phone || "";

    const msg = [
      `*TAX INVOICE - BRAND 360s*`,
      ``,
      `Hello *${contact}*,`,
      `Here are your tax invoice details for *${clientName}*:`,
      ``,
      `📄 *Invoice No:* ${invNum}`,
      `💰 *Total Amount:* ${formatINR(totalAmount)}`,
      amountPaid > 0 ? `✅ *Amount Paid:* ${formatINR(amountPaid)}` : null,
      balanceDue > 0 ? `⚠️ *Balance Due:* ${formatINR(balanceDue)}` : `✅ *Status:* Paid in full`,
      `📅 *Due Date:* ${invoice?.dueDate || invoice?.due_date || "-"}`,
      ``,
      `*Bank Account for Payment:*`,
      `🏦 Bank: ${settingsData.bank_name || "HDFC Bank"}`,
      `🔢 A/C: ${settingsData.account_number || "50200088991122"}`,
      `🏷️ IFSC: ${settingsData.ifsc || "HDFC0001234"}`,
      `⚡ UPI ID: ${settingsData.upi_id || "brand360s@hdfcbank"}`,
      ``,
      `Thank you for choosing BRAND 360s!`,
    ]
      .filter((line) => line !== null)
      .join("\n");

    let cleanPhone = phoneToUse.replace(/\D/g, "");
    if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;

    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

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
  const amountPaid = Math.round(
    validAllocations.reduce(
      (sum: number, alloc: any) => sum + (Number(alloc?.allocated_amount ?? alloc?.amount) || 0),
      0
    ) * 100
  ) / 100;
  const balanceDue = Math.max(0, Math.round((totalAmount - amountPaid) * 100) / 100);

  return renderContent(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full overflow-hidden flex flex-col max-h-[95vh] my-auto">
        {/* Top Action Bar */}
        <div className="px-6 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-800">
              {invoice.invoiceNumber || invoice.invoice_number}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-sky-100 text-sky-800">
              {invoice.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowWhatsAppInput(!showWhatsAppInput);
                setShowEmailInput(false);
                if (!customPhone && client?.phone) setCustomPhone(client.phone);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
              title="Share invoice summary on WhatsApp"
            >
              <MessageSquare size={13} className="text-emerald-600" />
              <span>WhatsApp</span>
            </button>

            <button
              onClick={() => {
                setShowEmailInput(!showEmailInput);
                setShowWhatsAppInput(false);
                if (!customEmail && (client?.billingEmail || client?.billing_email || client?.email)) {
                  setCustomEmail(client.billingEmail || client.billing_email || client.email || "");
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
              title="Send invoice via Resend email"
            >
              <Mail size={13} className="text-[#0481A2]" />
              <span>Email</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
            >
              <Printer size={13} />
              <span>Print</span>
            </button>

            <button
              onClick={handleDownloadPDF}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Download size={13} />
              <span>{isDownloading ? "Generating..." : "Download PDF"}</span>
            </button>

            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* WhatsApp Dispatch Sub-bar */}
        {showWhatsAppInput && (
          <div className="px-6 py-2.5 bg-emerald-50/90 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden animate-in fade-in duration-150">
            <div className="flex items-center gap-2 flex-1 min-w-[260px]">
              <span className="font-semibold text-emerald-900">Client WhatsApp:</span>
              <input
                type="tel"
                value={customPhone || client.phone || ""}
                onChange={(e) => setCustomPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="flex-1 max-w-xs px-2.5 py-1 border border-emerald-300 rounded-lg bg-white text-xs font-number focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              />
            </div>
            <button
              onClick={handleSendWhatsApp}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            >
              <MessageSquare size={13} />
              <span>Open in WhatsApp</span>
            </button>
          </div>
        )}

        {/* Email Dispatch Sub-bar */}
        {showEmailInput && (
          <div className="px-6 py-2.5 bg-sky-50/70 border-b border-sky-100 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden animate-in fade-in duration-150">
            <div className="flex items-center gap-2 flex-1 min-w-[260px]">
              <span className="font-semibold text-slate-700">Recipient Email:</span>
              <input
                type="email"
                defaultValue={customEmail || client.email || ""}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="client-billing@company.com"
                className="flex-1 max-w-sm px-2.5 py-1 border border-slate-300 rounded-lg bg-white text-xs focus:outline-none focus:border-[#0481A2]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenMailApp}
                className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                title="Open in your default email client (Gmail / Outlook)"
              >
                Open Mail App
              </button>
              <button
                onClick={handleSendEmail}
                disabled={isSendingEmail}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0481A2] text-white rounded-lg text-xs font-semibold hover:bg-[#036c88] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSendingEmail ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Dispatching...</span>
                  </>
                ) : (
                  <>
                    <Mail size={12} />
                    <span>Send via Resend</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Printable Invoice Page */}
        <div className="overflow-y-auto p-8 flex-1 bg-white">
          <PrintableInvoiceDocument
            ref={printRef}
            invoice={invoice}
            settings={settingsData}
            canEditDeliverables={canEditDeliverables}
            onEditDeliverables={openDeliverablesEditor}
          />
        </div>
      </div>

      {editingItem && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs print:hidden">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Edit Deliverables</h3>
                <p className="text-[11px] text-slate-500">{editingItem.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3 overflow-y-auto flex-1 text-xs">
              {/* Add from Deliverables Library */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowLibraryDropdown((v) => !v)}
                  className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-[#243E76] cursor-pointer"
                >
                  <span>Add from Deliverables Library ({libraryDeliverables.length})</span>
                  <span className="text-[10px] text-slate-500">{showLibraryDropdown ? "Hide" : "Browse"}</span>
                </button>
                {showLibraryDropdown && (
                  <div className="mt-1.5 border border-slate-200 rounded-lg bg-white shadow-md p-2 space-y-2">
                    <input
                      type="text"
                      value={librarySearch}
                      onChange={(e) => setLibrarySearch(e.target.value)}
                      placeholder="Search deliverables library..."
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:border-[#0481A2]"
                    />
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {libraryDeliverables
                        .filter((libItem) =>
                          libItem.toLowerCase().includes(librarySearch.trim().toLowerCase())
                        )
                        .map((libItem, lIdx) => {
                          const alreadyAdded = editingItem.deliverables.some(
                            (d) => d.trim().toLowerCase() === libItem.trim().toLowerCase()
                          );
                          return (
                            <button
                              key={lIdx}
                              type="button"
                              disabled={alreadyAdded}
                              onClick={() => {
                                if (alreadyAdded) return;
                                setEditingItem({
                                  ...editingItem,
                                  deliverables: [...editingItem.deliverables, libItem],
                                });
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between gap-2 ${
                                alreadyAdded
                                  ? "bg-slate-50 text-slate-400 cursor-not-allowed"
                                  : "hover:bg-cyan-50 text-slate-700 cursor-pointer"
                              }`}
                            >
                              <span className="truncate">{libItem}</span>
                              <span className="text-[10px] font-semibold shrink-0 text-[#0481A2]">
                                {alreadyAdded ? "Added" : "+ Add"}
                              </span>
                            </button>
                          );
                        })}
                      {libraryDeliverables.filter((libItem) =>
                        libItem.toLowerCase().includes(librarySearch.trim().toLowerCase())
                      ).length === 0 && (
                        <p className="text-[11px] text-slate-400 text-center py-2">
                          No matching deliverables in library.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Add Custom Deliverable */}
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newDeliverableText}
                    onChange={(e) => setNewDeliverableText(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const t = newDeliverableText.trim();
                        if (!t) return;
                        if (editingItem.deliverables.some((d) => d.toLowerCase() === t.toLowerCase())) return;
                        setEditingItem({ ...editingItem, deliverables: [...editingItem.deliverables, t] });
                        setNewDeliverableText("");
                        if (saveToLibrary) {
                          await addServiceDeliverableToLibraryAction({
                            serviceName: editingItem.description,
                            deliverable: t,
                          });
                          setLibraryDeliverables((prev) =>
                            prev.some((x) => x.toLowerCase() === t.toLowerCase()) ? prev : [...prev, t]
                          );
                        }
                      }
                    }}
                    placeholder="Add custom deliverable..."
                    className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0481A2]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const t = newDeliverableText.trim();
                      if (!t) return;
                      if (editingItem.deliverables.some((d) => d.toLowerCase() === t.toLowerCase())) return;
                      setEditingItem({ ...editingItem, deliverables: [...editingItem.deliverables, t] });
                      setNewDeliverableText("");
                      if (saveToLibrary) {
                        await addServiceDeliverableToLibraryAction({
                          serviceName: editingItem.description,
                          deliverable: t,
                        });
                        setLibraryDeliverables((prev) =>
                          prev.some((x) => x.toLowerCase() === t.toLowerCase()) ? prev : [...prev, t]
                        );
                      }
                    }}
                    className="px-3 py-1.5 font-semibold text-white bg-[#0481A2] hover:bg-[#036c88] rounded-lg cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveToLibrary}
                    onChange={(e) => setSaveToLibrary(e.target.checked)}
                    className="rounded border-slate-300 text-[#0481A2] focus:ring-[#0481A2]"
                  />
                  <span>Save this custom deliverable to the reusable library</span>
                </label>
              </div>
              <div className="space-y-1.5">
                {editingItem.deliverables.map((d, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={d}
                      onChange={(e) => {
                        const next = [...editingItem.deliverables];
                        next[idx] = e.target.value;
                        setEditingItem({ ...editingItem, deliverables: next });
                      }}
                      className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const next = [...editingItem.deliverables];
                        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                        setEditingItem({ ...editingItem, deliverables: next });
                      }}
                      className="px-2 py-1 border border-slate-200 rounded text-[11px] disabled:opacity-40 cursor-pointer"
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === editingItem.deliverables.length - 1}
                      onClick={() => {
                        const next = [...editingItem.deliverables];
                        [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                        setEditingItem({ ...editingItem, deliverables: next });
                      }}
                      className="px-2 py-1 border border-slate-200 rounded text-[11px] disabled:opacity-40 cursor-pointer"
                      title="Move down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingItem({
                          ...editingItem,
                          deliverables: editingItem.deliverables.filter((_, i) => i !== idx),
                        })
                      }
                      className="px-2 py-1 text-rose-600 hover:bg-rose-50 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-3.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingDeliverables}
                onClick={handleSaveDeliverables}
                className="px-4 py-1.5 font-semibold text-white bg-[#0481A2] hover:bg-[#036c88] rounded-lg text-xs disabled:opacity-60 cursor-pointer"
              >
                {isSavingDeliverables ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Dedicated crisp A4 offscreen host for identical Download PDF & Email PDF */}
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
          ref={pdfRef}
          invoice={invoice}
          settings={settingsData}
          forPdf={true}
          canEditDeliverables={false}
        />
      </div>
    </div>
  );
}

