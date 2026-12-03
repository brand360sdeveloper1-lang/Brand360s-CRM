"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, CalendarPlus, Loader2, Info, IndianRupee } from "lucide-react";
import { RenewalActionState, RenewalItem, createNextRenewalDraftAction } from "@/app/actions/renewals";
import { useToast } from "@/components/common/ToastProvider";

interface CreateNextRenewalModalProps {
  isOpen: boolean;
  onClose: () => void;
  parentRenewal: RenewalItem | null;
  onSuccess: () => void;
  onOpenExistingRenewal?: (renewalId: string) => void;
}

type DurationOption = "Monthly" | "Quarterly" | "Half-Yearly" | "Yearly" | "Custom";

function addDaysISO(dateStr: string, days: number): string {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split("T")[0];
}

function addMonthsMinusOneDayISO(startStr: string, months: number): string {
  if (!startStr) return "";
  const d = new Date(`${startStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

function getMonthsForDuration(dur: DurationOption): number | null {
  switch (dur) {
    case "Monthly":
      return 1;
    case "Quarterly":
      return 3;
    case "Half-Yearly":
      return 6;
    case "Yearly":
      return 12;
    default:
      return null;
  }
}

export function CreateNextRenewalModal({
  isOpen,
  onClose,
  parentRenewal,
  onSuccess,
  onOpenExistingRenewal,
}: CreateNextRenewalModalProps) {
  const [existingConflict, setExistingConflict] = useState<
    NonNullable<RenewalActionState["existingPendingRenewal"]> | null
  >(null);
  const { success, error: toastError } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [duration, setDuration] = useState<DurationOption>("Yearly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || !parentRenewal) return;
    const prevEnd =
      parentRenewal.renewalEndDate ||
      parentRenewal.currentExpiryDate ||
      new Date().toISOString().split("T")[0];
    const nextStart = addDaysISO(prevEnd, 1) || new Date().toISOString().split("T")[0];
    const nextEnd = addMonthsMinusOneDayISO(nextStart, 12);
    setDuration("Yearly");
    setStartDate(nextStart);
    setEndDate(nextEnd);
    setAmount(String(parentRenewal.renewalAmount || 0));
    setNotes("");
  }, [isOpen, parentRenewal]);

  const handleDurationChange = (nextDur: DurationOption) => {
    setDuration(nextDur);
    const months = getMonthsForDuration(nextDur);
    if (months && startDate) {
      setEndDate(addMonthsMinusOneDayISO(startDate, months));
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    const months = getMonthsForDuration(duration);
    if (months && nextStart) {
      setEndDate(addMonthsMinusOneDayISO(nextStart, months));
    }
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentRenewal || isSaving) return;

    const numericAmount = parseFloat(amount) || 0;
    if (numericAmount <= 0) {
      toastError("Invalid Amount", "Renewal amount must be greater than zero.");
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      toastError("Invalid Dates", "Renewal end date must be on or after start date.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await createNextRenewalDraftAction({
        parentRenewalId: parentRenewal.id,
        renewalStartDate: startDate,
        renewalEndDate: endDate,
        renewalAmount: numericAmount,
        salespersonId: parentRenewal.salespersonId || null,
        notes,
      });

      if (res.existingPendingRenewal) {
        setExistingConflict(res.existingPendingRenewal);
        return;
      }

      if (res.error) {
        toastError("Failed to create next renewal", res.error);
        return;
      }

      success(
        "Next Renewal Draft Created",
        "Saved as Pending Confirmation. No invoice has been generated yet."
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      toastError("Failed to create next renewal", err?.message || "Unexpected error.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !parentRenewal || !isMounted || typeof document === "undefined") {
    return null;
  }

  const prevEndDisplay =
    parentRenewal.renewalEndDate || parentRenewal.currentExpiryDate || "-";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-50 border border-cyan-200 flex items-center justify-center text-[#0481A2]">
              <CalendarPlus size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {existingConflict ? "Existing Renewal Found" : "Create Next Renewal"}
              </h3>
              <p className="text-[11px] text-slate-500">
                {existingConflict
                  ? "An active pending renewal already exists for this service."
                  : "Create the next renewal cycle for this service."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setExistingConflict(null);
              onClose();
            }}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {existingConflict ? (
          <div className="p-5 space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
              An active pending renewal already exists for{" "}
              <strong>{parentRenewal.serviceName}</strong>. Open the existing renewal instead of creating another one.
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Period:</span>
                <span className="font-semibold text-slate-900">
                  {existingConflict.renewalStartDate || "-"} → {existingConflict.renewalEndDate || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount:</span>
                <span className="font-semibold text-slate-900">
                  ₹{Number(existingConflict.renewalAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Renewal Status:</span>
                <span className="font-semibold text-slate-900">{existingConflict.renewalStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status:</span>
                <span className="font-semibold text-slate-900">{existingConflict.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Status:</span>
                <span className="font-semibold text-slate-900">
                  {existingConflict.invoiceId ? "Generated" : "Not Generated"}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setExistingConflict(null);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = existingConflict.id;
                  setExistingConflict(null);
                  onClose();
                  onOpenExistingRenewal?.(id);
                }}
                className="px-4 py-2 rounded-lg bg-[#0481A2] hover:bg-[#036c88] text-white font-semibold cursor-pointer"
              >
                Open Existing Renewal
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSaveDraft} className="p-5 space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Client <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                readOnly
                value={`${parentRenewal.clientName} (${parentRenewal.clientCode})`}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-medium"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Service <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                readOnly
                value={parentRenewal.serviceName}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-medium"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-[#243E76]">
            <Info size={14} className="shrink-0 text-[#0481A2]" />
            <span>
              Previous Renewal End: <strong>{prevEndDisplay}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                New Renewal Start <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0481A2]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                New Renewal End <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setDuration("Custom");
                }}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0481A2]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Billing Frequency <span className="text-red-500">*</span>
              </label>
              <select
                value={duration}
                onChange={(e) => handleDurationChange(e.target.value as DurationOption)}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0481A2]"
              >
                <option value="Monthly">Monthly (1 mo)</option>
                <option value="Quarterly">Quarterly (3 mos)</option>
                <option value="Half-Yearly">Half-Yearly (6 mos)</option>
                <option value="Yearly">Yearly (12 mos)</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Amount (₹) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <IndianRupee
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-[#0481A2]"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Salesperson <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                readOnly
                value={parentRenewal.salesperson || "CEO"}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Auto-renewal for next year"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0481A2]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-[#0481A2] hover:bg-[#036c88] text-white font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSaving && <Loader2 size={13} className="animate-spin" />}
              <span>Save Draft</span>
            </button>
          </div>
        </form>
        )}
      </div>
    </div>,
    document.body
  );
}

