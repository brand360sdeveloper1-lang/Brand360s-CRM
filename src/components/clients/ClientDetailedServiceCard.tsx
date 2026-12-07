"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  MoreVertical,
  X,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  CreditCard,
  Plus,
  Eye,
  Download,
  Calendar,
  Layers,
  Shield,
  FileCheck,
  Globe,
  Briefcase,
  ArrowRight,
  TrendingUp,
  Tag,
  User,
  ExternalLink,
  Trash2,
  FolderOpen,
  Award,
  Edit,
  Loader2,
  RefreshCw,
  MessageSquare,
  Check,
  Pencil,
} from "lucide-react";
import { formatINR, cn } from "@/lib/utils";
import { DetailedServiceData } from "@/app/actions/client-detailed-services";
import { RenewalItem } from "@/app/actions/renewals";
import {
  fetchServiceVendorsAction,
  removeVendorAssignmentAction,
  assignVendorToClientServiceAction,
  updateVendorAssignmentAction,
  recordVendorPaymentAction,
} from "@/app/actions/serviceVendors";
import { fetchVendorsAction } from "@/app/actions/vendors";
import { computeServiceFulfillment } from "@/lib/services/fulfillment-workflows";
import { ServiceFulfillmentTimeline } from "@/components/services/ServiceFulfillmentTimeline";
import { InlineAssignEmployeeCell } from "@/components/services/InlineAssignEmployeeCell";
import { TargetDateCell } from "@/components/services/TargetDateCell";
import { PortalDropdown } from "@/components/common/PortalDropdown";
import { ServiceFinancialHistoryModal } from "@/components/services/ServiceFinancialHistoryModal";
import { ServiceActivityHistoryModal } from "@/components/services/ServiceActivityHistoryModal";
import { deleteClientDocumentAction } from "@/app/actions/documents";
import { deleteFollowupAction } from "@/app/actions/followups";
import { CreateFollowupModal } from "@/components/followups/CreateFollowupModal";
import { CompleteFollowupModal } from "@/components/followups/CompleteFollowupModal";
import { useToast } from "@/components/common/ToastProvider";

interface ClientDetailedServiceCardProps {
  service: DetailedServiceData;
  index: number;
  totalServices: number;
  defaultExpanded?: boolean;
  isSelected?: boolean;
  canEdit?: boolean;
  isAdmin?: boolean;
  clientName?: string;
  onPreviewInvoice?: (invoiceId: string) => void;
  onAddDocument?: (serviceId: string) => void;
  onManageService?: (service: DetailedServiceData) => void;
  onManageStage?: (serviceId: string) => void;
  onEditService?: (service: DetailedServiceData) => void;
  onDeleteService?: (service: DetailedServiceData) => void;
  onCreateInvoice?: (service: DetailedServiceData) => void;
  onViewAllInvoices?: (service: DetailedServiceData) => void;
  onViewFullActivity?: (service: DetailedServiceData) => void;
  onRefresh?: () => void;
  serviceRenewals?: RenewalItem[];
  onGenerateRenewalInvoice?: (renewalId: string) => void;
  serviceFollowups?: any[];
  onFollowupUpdated?: () => void;
  clientContactPerson?: string;
  clientPhone?: string;
  clientAssignedSalespersonId?: string | null;
}

export function ClientDetailedServiceCard({
  service,
  index,
  totalServices,
  defaultExpanded = true,
  isSelected = false,
  canEdit = true,
  isAdmin = false,
  clientName,
  onPreviewInvoice,
  onAddDocument,
  onManageService,
  onManageStage,
  onEditService,
  onDeleteService,
  onCreateInvoice,
  onViewAllInvoices,
  onViewFullActivity,
  onRefresh,
  serviceRenewals = [],
  onGenerateRenewalInvoice,
  serviceFollowups = [],
  onFollowupUpdated,
  clientContactPerson,
  clientPhone,
  clientAssignedSalespersonId,
}: ClientDetailedServiceCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [showRenewalHistory, setShowRenewalHistory] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ fileName: string; fileUrl: string } | null>(null);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [assignedVendors, setAssignedVendors] = useState<any[]>([]);
  const [isAssignVendorModalOpen, setIsAssignVendorModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<any | null>(null);
  const [vendorCardMenuId, setVendorCardMenuId] = useState<string | null>(null);
  const [activeVendorsList, setActiveVendorsList] = useState<{ id: string; name: string; category: string | null }[]>([]);
  const [loadingVendorsList, setLoadingVendorsList] = useState(false);
  const [assignVendorId, setAssignVendorId] = useState("");
  const [assignAgreedCost, setAssignAgreedCost] = useState("");
  const [assignDate, setAssignDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [assignExpectedDate, setAssignExpectedDate] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignInitPayAmt, setAssignInitPayAmt] = useState("");
  const [assignInitPayDate, setAssignInitPayDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [assignInitPayMethod, setAssignInitPayMethod] = useState("Bank Transfer");
  const [assignInitPayRef, setAssignInitPayRef] = useState("");
  const [isSavingVendorAssign, setIsSavingVendorAssign] = useState(false);
  const [assignVendorError, setAssignVendorError] = useState<string | null>(null);

  const openAssignVendorModal = async (existingAssignment?: any) => {
    const validExisting =
      existingAssignment && typeof existingAssignment.id === "string"
        ? existingAssignment
        : null;
    setAssignVendorError(null);
    setEditingAssignment(validExisting);
    setAssignVendorId(validExisting?.vendor?.id || validExisting?.vendor_id || "");
    setAssignAgreedCost(
      validExisting ? String(validExisting.agreed_cost ?? validExisting.vendor_cost ?? 0) : ""
    );
    setAssignDate(
      validExisting?.created_at
        ? new Date(validExisting.created_at).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0]
    );
    setAssignExpectedDate("");
    setAssignNotes(validExisting?.notes || "");
    setAssignInitPayAmt("");
    setAssignInitPayDate(new Date().toISOString().split("T")[0]);
    setAssignInitPayMethod("Bank Transfer");
    setAssignInitPayRef("");
    setIsAssignVendorModalOpen(true);
    setLoadingVendorsList(true);
    try {
      const res = await fetchVendorsAction();
      const list = Array.isArray(res) ? res : res?.data || [];
      const active = list.filter((v: any) => v.status === "Active");
      setActiveVendorsList(
        active.map((v: any) => ({
          id: v.id,
          name: v.name,
          category: v.category || null,
        }))
      );
    } catch {
      setAssignVendorError("Failed to load active vendors.");
    } finally {
      setLoadingVendorsList(false);
    }
  };

  const handleSaveInPageVendorAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignVendorError(null);
    if (!assignVendorId) {
      setAssignVendorError("Please select a vendor.");
      return;
    }
    const normalizedCost = Number(String(assignAgreedCost || "0").replace(/,/g, "").trim());
    if (!Number.isFinite(normalizedCost) || normalizedCost < 0) {
      setAssignVendorError("Please enter a valid non-negative agreed cost (₹).");
      return;
    }
    const initPay = Number(String(assignInitPayAmt || "0").replace(/,/g, "").trim());
    if (assignInitPayAmt.trim() !== "" && (!Number.isFinite(initPay) || initPay < 0)) {
      setAssignVendorError("Initial payment must be a valid non-negative amount.");
      return;
    }
    if (initPay > normalizedCost + 0.01) {
      setAssignVendorError("Initial payment cannot exceed the agreed vendor cost.");
      return;
    }

    if (editingAssignment) {
      const alreadyPaid = Number(editingAssignment.paid_amount || 0);
      if (normalizedCost < alreadyPaid - 0.01) {
        setAssignVendorError(
          `Agreed cost cannot be less than already paid amount (₹${alreadyPaid.toLocaleString("en-IN")}).`
        );
        return;
      }
    }

    setIsSavingVendorAssign(true);
    try {
      if (editingAssignment) {
        const fd = new FormData();
        fd.append("assignment_id", editingAssignment.id);
        fd.append("vendor_id", assignVendorId);
        fd.append("agreed_cost", String(normalizedCost));
        fd.append("payment_status", editingAssignment.payment_status || "Pending");
        if (assignNotes.trim()) fd.append("notes", assignNotes.trim());

        const res = await updateVendorAssignmentAction(null, fd);
        if (res.error) {
          setAssignVendorError(res.error);
          return;
        }
        const refreshed = await fetchServiceVendorsAction(service.id);
        const list = Array.isArray(refreshed) ? refreshed : refreshed?.data || [];
        setAssignedVendors(list);
        setIsAssignVendorModalOpen(false);
        setEditingAssignment(null);
        success("Assignment Updated", "Vendor assignment updated successfully.");
        return;
      }

      const fd = new FormData();
      fd.append("client_service_id", service.id);
      fd.append("vendor_id", assignVendorId);
      fd.append("agreed_cost", String(normalizedCost));
      if (assignNotes.trim()) fd.append("notes", assignNotes.trim());

      const res = await assignVendorToClientServiceAction(null, fd);
      if (res.error) {
        setAssignVendorError(res.error);
        return;
      }

      if (initPay > 0 && res.assignment?.id) {
        const payRes = await recordVendorPaymentAction({
          serviceVendorId: res.assignment.id,
          vendorId: assignVendorId,
          amount: initPay,
          paymentDate: assignInitPayDate,
          paymentMethod: assignInitPayMethod,
          referenceNumber: assignInitPayRef,
        });
        if (payRes.error) {
          toastError(
            "Vendor assigned, but initial payment failed",
            payRes.error
          );
        }
      }

      const refreshed = await fetchServiceVendorsAction(service.id);
      const list = Array.isArray(refreshed) ? refreshed : refreshed?.data || [];
      setAssignedVendors(list);
      setIsAssignVendorModalOpen(false);
      success("Vendor Assigned", "Vendor assignment saved successfully.");
    } catch (err: any) {
      setAssignVendorError(err?.message || "Failed to assign vendor.");
    } finally {
      setIsSavingVendorAssign(false);
    }
  };

  useEffect(() => {
    let active = true;
    if (!service.id) return;
    fetchServiceVendorsAction(service.id).then((res) => {
      const list = Array.isArray(res) ? res : res?.data || [];
      if (active) setAssignedVendors(list);
    });
    return () => {
      active = false;
    };
  }, [service.id]);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);
  const [editingFollowup, setEditingFollowup] = useState<any | null>(null);
  const [completingFollowup, setCompletingFollowup] = useState<any | null>(null);
  const [deletingFollowupId, setDeletingFollowupId] = useState<string | null>(null);
  const { success, error: toastError } = useToast();

  const handleDeleteFollowup = async (id: string) => {
    setDeletingFollowupId(id);
    const res = await deleteFollowupAction(id);
    setDeletingFollowupId(null);
    if (res?.error) {
      toastError("Delete Failed", res.error);
    } else {
      success("Follow-up Deleted", "The follow-up has been removed.");
      onFollowupUpdated?.();
    }
  };

  const handleDownloadDocument = async (url: string, fileName: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank");
    }
  };

  const handleDeleteDocument = async (docId: string, docName: string) => {
    if (!confirm(`Are you sure you want to delete "${docName}"?`)) return;
    setDeletingDocId(docId);
    try {
      const res = await deleteClientDocumentAction(docId, service.clientId);
      if (res.success) {
        success("Document Deleted", `${docName} has been deleted.`);
        if (onRefresh) onRefresh();
      } else {
        toastError("Delete Failed", res.error || "Could not delete document.");
      }
    } catch {
      toastError("Delete Failed", "An unexpected error occurred.");
    } finally {
      setDeletingDocId(null);
    }
  };

  // Compute fulfillment milestone stages from actual persisted service stages and progress
  const fulfillment = computeServiceFulfillment({
    service_name: service.serviceName,
    service_category: service.serviceCategory,
    service_status: service.serviceStatus,
    fulfillment_stages: service.fulfillmentStages,
    current_stage_name: service.currentStageName,
    current_stage_description: service.currentStageDescription,
    progress_percentage: service.progressPercentage,
  });

  // Service Category Icon
  const getServiceIcon = (name: string, category?: string) => {
    const norm = (name + " " + (category || "")).toLowerCase();
    if (norm.includes("trademark") || norm.includes("ip") || norm.includes("patent")) {
      return Shield;
    }
    if (norm.includes("gst") || norm.includes("tax") || norm.includes("tds")) {
      return FileCheck;
    }
    if (norm.includes("web") || norm.includes("app") || norm.includes("software")) {
      return Globe;
    }
    if (norm.includes("incorporat") || norm.includes("company") || norm.includes("pvt ltd")) {
      return Layers;
    }
    return Briefcase;
  };

  const ServiceIcon = getServiceIcon(service.serviceName, service.serviceCategory);

  // Status Badge Colors matching Reference Image
  const isCompleted = service.serviceStatus === "Completed";
  const statusBadge = isCompleted
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : "bg-amber-50 text-amber-700 border-amber-200";

  return (
    <div
      id={`service-${service.id}`}
      className={`bg-white border rounded-2xl shadow-xs overflow-hidden transition-all duration-300 scroll-mt-24 ${
        isSelected
          ? "border-[#0481A2] ring-2 ring-[#0481A2]/20 shadow-md"
          : "border-slate-200/90"
      }`}
    >
      {/* 1. Collapsible Service Header matching Reference Image 2 */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-6 py-5 bg-gradient-to-r from-slate-50/80 via-white to-sky-50/40 border-b border-slate-100 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/90 transition-all select-none min-h-[76px]"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Expand / Collapse Icon */}
          <button
            type="button"
            className="w-8 h-8 rounded-lg bg-slate-100/90 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition-colors shrink-0 shadow-2xs"
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {/* Service Icon */}
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#077EA1] border border-sky-100 flex items-center justify-center shrink-0 shadow-2xs">
            <ServiceIcon size={20} />
          </div>

          {/* Title & Service Sequence Number */}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link
                href={`/services/${service.id}`}
                onClick={(e) => e.stopPropagation()}
                className="font-bold text-slate-900 text-sm tracking-tight truncate hover:text-[#0481A2] hover:underline cursor-pointer inline-flex items-center gap-1.5 group text-left"
                title={`Open ${service.serviceName} service detail page`}
              >
                <span>{service.serviceName}</span>
                <ExternalLink size={13} className="text-slate-400 group-hover:text-[#0481A2] shrink-0" />
              </Link>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-[#0481A2] border border-sky-200 shrink-0">
                Service {index + 1} of {totalServices}
              </span>
              {service.hasCommercialMismatch && (
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0"
                  title={`Commercial Mismatch: Agreed Contract Value (${formatINR(service.contractValue)}) differs from Taxable Billable Subtotal (${formatINR(service.contractValue)})`}
                >
                  Contract/Invoice Mismatch
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate">{service.serviceCategory}</p>
          </div>
        </div>

        {/* Header Financial Indicators matching Reference Image 2 */}
        <div className="flex items-center gap-6 sm:gap-8 text-xs shrink-0">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block">Contract Value</span>
            <span className="font-bold text-slate-900 text-sm font-sans font-number">{formatINR(service.contractValue)}</span>
          </div>

          <div className="text-right hidden sm:block">
            <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block">Invoiced</span>
            <span className="font-bold text-slate-800 text-sm font-sans font-number">{formatINR(service.invoicedAmount)}</span>
          </div>

          <div className="text-right">
            <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block">Collected</span>
            <span className="font-bold text-emerald-700 text-sm font-sans font-number">{formatINR(service.collectedAmount)}</span>
          </div>

          <div className="text-right">
            <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block">Outstanding</span>
            <span className="font-bold text-rose-600 text-sm font-sans font-number">{formatINR(service.outstandingAmount)}</span>
          </div>

          {/* Status Pills */}
          <div className="flex items-center gap-2">
            {/* Payment Status Pill */}
            {service.paymentStatus === "Paid" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                <span>PAID</span>
              </span>
            ) : service.paymentStatus === "Partially Paid" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>PARTIALLY PAID</span>
              </span>
            ) : service.paymentStatus === "Not Invoiced" || !service.hasIssuedInvoice ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                <span>NOT INVOICED</span>
              </span>
            ) : service.paymentStatus === "Overdue" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0" />
                <span>OVERDUE</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-600 border border-slate-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                <span>UNPAID</span>
              </span>
            )}

            {/* Service Fulfillment Status Pill */}
            <span className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shadow-2xs", statusBadge)}>
              <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", isCompleted ? "bg-emerald-600" : "bg-amber-500")} />
              <span>{service.serviceStatus}</span>
            </span>
          </div>

          {/* Actions Dropdown Menu */}
          <div>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMenuOpen((prev) => !prev);
              }}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors"
              title="Service Actions"
            >
              <MoreVertical size={16} />
            </button>

            <PortalDropdown
              isOpen={isMenuOpen}
              onClose={() => setIsMenuOpen(false)}
              triggerRef={menuButtonRef}
              minWidth={210}
            >
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onManageService?.(service);
                }}
                className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <FolderOpen size={14} className="text-slate-400" />
                <span>View Documents &amp; Details</span>
              </button>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onEditService?.(service);
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium text-[#0481A2]"
                >
                  <Edit size={14} className="text-[#0481A2]" />
                  <span>Edit Service Deliverable</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onManageStage?.(service.id);
                }}
                className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Award size={14} className="text-slate-400" />
                <span>Manage Fulfillment Stage</span>
              </button>

              {isAdmin && (
                <>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onDeleteService?.(service);
                    }}
                    className="w-full px-3.5 py-2 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <Trash2 size={14} className="text-rose-600" />
                    <span>Delete Service</span>
                  </button>
                </>
              )}
              <div className="my-1 border-t border-slate-100" />
              {assignedVendors.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    openAssignVendorModal();
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium cursor-pointer"
                >
                  <Briefcase size={14} className="text-[#0481A2]" />
                  <span>Assign Vendor</span>
                </button>
              ) : (
                <>
                  <Link
                    href={`/vendors/${assignedVendors[0]?.vendor?.id || assignedVendors[0]?.vendor_id}`}
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                  >
                    <ExternalLink size={14} className="text-[#0481A2]" />
                    <span>View Vendor Details</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      openAssignVendorModal();
                    }}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <Briefcase size={14} className="text-[#0481A2]" />
                    <span>Change / Assign Another Vendor</span>
                  </button>
                  <Link
                    href={`/vendors/${assignedVendors[0]?.vendor?.id || assignedVendors[0]?.vendor_id}`}
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                  >
                    <CreditCard size={14} className="text-[#0481A2]" />
                    <span>Record Vendor Payment</span>
                  </Link>
                  <Link
                    href={`/vendors/${assignedVendors[0]?.vendor?.id || assignedVendors[0]?.vendor_id}`}
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                  >
                    <Clock size={14} className="text-[#0481A2]" />
                    <span>View Vendor Payment History</span>
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setIsMenuOpen(false);
                      const primary = assignedVendors[0];
                      if (!primary) return;
                      if (Number(primary.paid_amount || 0) > 0) {
                        toastError(
                          "Cannot remove assignment",
                          "Vendor payments have already been recorded. Reverse payments on the Vendor Detail page first."
                        );
                        return;
                      }
                      if (!confirm("Remove this vendor assignment?")) return;
                      const res = await removeVendorAssignmentAction(primary.id);
                      if (res.error) {
                        toastError("Failed to remove assignment", res.error);
                        return;
                      }
                      const refreshed = await fetchServiceVendorsAction(service.id);
                      const list = Array.isArray(refreshed) ? refreshed : refreshed?.data || [];
                      setAssignedVendors(list);
                      success("Assignment removed", "Vendor assignment has been removed.");
                    }}
                    className="w-full px-3.5 py-2 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <Trash2 size={14} className="text-rose-600" />
                    <span>Remove Vendor Assignment</span>
                  </button>
                </>
              )}
            </PortalDropdown>
          </div>
        </div>
      </div>

      {/* 2. Expanded Body Section */}
      {isExpanded && (
        <div className="pt-7 px-8 pb-9 space-y-7 bg-white">
          {/* Unified Renewals (N Cycles) Table */}
          {serviceRenewals.length > 0 && (() => {
            const cycles = [...serviceRenewals].sort((a, b) => {
              const aDate = a.renewalStartDate || a.currentExpiryDate || "";
              const bDate = b.renewalStartDate || b.currentExpiryDate || "";
              return aDate.localeCompare(bDate);
            });
            const today = new Date().toISOString().split("T")[0];
            return (
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                <div className="px-5 py-3 bg-[#F4F8FC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <RefreshCw size={15} className="text-[#243E76]" />
                    <span className="font-bold text-slate-900 text-xs sm:text-sm">
                      Renewals ({cycles.length} {cycles.length === 1 ? "Cycle" : "Cycles"})
                    </span>
                    <span className="text-[11px] text-slate-500 hidden sm:inline">
                      Renewal billing history and upcoming renewals for this service.
                    </span>
                  </div>
                  <Link
                    href="/renewals"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#243E76] hover:bg-[#1b2f5b] text-white text-xs font-semibold transition-colors"
                  >
                    <Plus size={13} />
                    <span>Create Next Renewal</span>
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#EAF3FF]/70 text-[#243E76] font-semibold border-b border-slate-200 text-[11px]">
                        <th className="py-2.5 px-4 whitespace-nowrap">Cycle</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Renewal Period</th>
                        <th className="py-2.5 px-4 whitespace-nowrap">Invoice</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Amount</th>
                        <th className="py-2.5 px-4 text-center whitespace-nowrap">Payment Status</th>
                        <th className="py-2.5 px-4 text-center whitespace-nowrap">Renewal Status</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cycles.map((cyc, cIdx) => {
                        const isFuture = Boolean(
                          cyc.renewalStartDate && cyc.renewalStartDate > today
                        );
                        const canGenInv = Boolean(!cyc.invoiceId && onGenerateRenewalInvoice);
                        return (
                          <tr key={cyc.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-2.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                              <span>Cycle {cIdx + 1}</span>
                              {isFuture && (
                                <span className="ml-2 px-2 py-0.5 rounded-full bg-sky-50 text-[#0481A2] border border-sky-200 text-[10px] font-bold">
                                  Next / Scheduled
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                              {cyc.renewalStartDate || "-"} – {cyc.renewalEndDate || cyc.currentExpiryDate || "-"}
                            </td>
                            <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                              {cyc.invoiceNumber && cyc.invoiceId && onPreviewInvoice ? (
                                <button
                                  type="button"
                                  onClick={() => onPreviewInvoice(cyc.invoiceId!)}
                                  className="text-[#0481A2] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <span>{cyc.invoiceNumber}</span>
                                  <ExternalLink size={11} />
                                </button>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-sans font-semibold">
                                  Not Generated
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                              {formatINR(cyc.invoiceTotalAmount ?? cyc.renewalAmount)}
                              {!cyc.invoiceId && (
                                <span className="block text-[10px] text-slate-400 font-sans font-normal">
                                  (Expected)
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-center whitespace-nowrap">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                {cyc.paymentStatus}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-center whitespace-nowrap">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {cyc.renewalStatus === "Renewed" ? "Completed" : cyc.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5 justify-end">
                                {canGenInv && (
                                  <button
                                    type="button"
                                    onClick={() => onGenerateRenewalInvoice!(cyc.id)}
                                    className="px-2.5 py-1 rounded-lg bg-[#243E76] hover:bg-[#1b2f5b] text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Generate Invoice
                                  </button>
                                )}
                                {cyc.invoiceId && onPreviewInvoice ? (
                                  <button
                                    type="button"
                                    onClick={() => onPreviewInvoice(cyc.invoiceId!)}
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold cursor-pointer"
                                  >
                                    View
                                  </button>
                                ) : (
                                  <Link
                                    href="/renewals"
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold"
                                  >
                                    View
                                  </Link>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {/* Top 2-Column Layout: Left (Commercial Details + Vendor Assignment), Right (Fulfillment Progress + Payment Summary) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* A. Service & Commercial Details */}
              <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4 text-xs">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-200/80">
                  <Briefcase size={15} className="text-[#0481A2]" />
                  <h4 className="font-bold text-slate-900">Service &amp; Commercial Details</h4>
                </div>

                <div className="space-y-2.5 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Service Name</span>
                    <strong className="text-slate-900 font-semibold text-right max-w-[65%] truncate" title={service.serviceName}>{service.serviceName}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Category</span>
                    <span className="text-slate-700">{service.serviceCategory}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Service Fee</span>
                    <span className="font-semibold text-slate-800 font-sans font-number">{formatINR(service.serviceFee)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Government Fee</span>
                    <span className="font-semibold text-slate-800 font-sans font-number">{formatINR(service.govtFee)}</span>
                  </div>
                  {service.additionalFee > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Additional Fee</span>
                      <span className="font-semibold text-slate-800 font-sans font-number">{formatINR(service.additionalFee)}</span>
                    </div>
                  )}
                  {service.discount > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Discount</span>
                      <span className="font-semibold text-emerald-600 font-sans font-number">-{formatINR(service.discount)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                    <span className="text-slate-500">Taxable Amount</span>
                    <span className="font-semibold text-slate-800 font-sans font-number">{formatINR(service.taxableAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">GST Rate</span>
                    <span className="font-semibold text-slate-700 font-sans font-number">{service.taxRate}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">GST Amount</span>
                    <span className="font-semibold text-slate-800 font-sans font-number">{formatINR(service.taxAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <span className="font-bold text-slate-900 leading-tight">Total Service Value<br/><span className="text-[10px] font-normal text-slate-500">(Including GST)</span></span>
                    <strong className="font-bold text-slate-900 text-sm font-sans font-number">{formatINR(service.totalServiceValue)}</strong>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-200/60">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Assigned To</span>
                    <InlineAssignEmployeeCell
                      serviceId={service.id}
                      clientId={service.clientId}
                      assignedEmployeeId={service.assignedEmployeeId}
                      assignedEmployeeName={service.assignedEmployeeName}
                      editable={canEdit}
                      onUpdated={() => onRefresh?.()}
                    />
                  </div>
                  {service.startDate && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Start Date</span>
                      <span className="font-medium text-slate-700 font-sans font-number">
                        {new Date(service.startDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Target Completion</span>
                    <TargetDateCell
                      serviceId={service.id}
                      clientId={service.clientId}
                      initialDate={service.expectedCompletionDate}
                      isCompleted={service.serviceStatus === "Completed"}
                      editable={canEdit}
                      onDateUpdated={() => onRefresh?.()}
                    />
                  </div>
                </div>
              </div>
              </div>

            </div>

            {/* RIGHT COLUMN */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {/* B. Fulfillment Progress */}
              <div
                onClick={() => onManageStage?.(service.id)}
                className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between cursor-pointer hover:border-sky-300 hover:shadow-xs transition-all group"
                title="Click to manage fulfillment stages"
              >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                  <div className="flex items-center gap-2">
                    <TrendingUp size={15} className="text-[#0481A2]" />
                    <h4 className="font-bold text-slate-900 text-xs group-hover:text-[#0481A2] transition-colors">Fulfilment Progress</h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-500 font-semibold">
                      Progress: <strong className="text-slate-900 font-sans font-number">{fulfillment.progressPercentage}%</strong>
                    </span>
                    <span className="text-[10px] text-[#0481A2] font-semibold underline ml-1">Manage</span>
                  </div>
                </div>

                {/* Horizontal Milestone Tracker */}
                <div className="py-7 px-2">
                  <ServiceFulfillmentTimeline
                    stages={fulfillment.stages}
                    currentStageName={fulfillment.currentStageName}
                    progressPercentage={fulfillment.progressPercentage}
                    size="md"
                  />
                </div>
              </div>

              {/* Progress Summary Footer Bar */}
              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  Current Stage: <strong className="text-slate-800">{fulfillment.currentStageName}</strong>
                </span>
                <span className="text-emerald-700 font-semibold">{fulfillment.currentStageDescription}</span>
              </div>
            </div>

            {/* C. Payment Summary */}
            <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-200/80">
                  <CreditCard size={15} className="text-[#0481A2]" />
                  <h4 className="font-bold text-slate-900 text-xs">Payment Summary</h4>
                </div>

                <div className="pt-4 space-y-2.5">
                  <span className="text-[11px] text-slate-500 block">Paid Amount</span>
                  <div className="flex items-baseline justify-between">
                    <p className="text-lg font-bold text-slate-900 font-sans font-number">
                      {service.invoicedAmount > 0 ? (
                        <>
                          <span className={service.collectedAmount >= service.invoicedAmount ? "text-emerald-600" : "text-slate-900"}>
                            {formatINR(service.collectedAmount)}
                          </span>{" "}
                          <span className="text-slate-400 text-xs font-normal">/ {formatINR(service.invoicedAmount)}</span>
                        </>
                      ) : service.contractValue > 0 ? (
                        <>
                          <span className="text-slate-900">{formatINR(service.collectedAmount)}</span>{" "}
                          <span className="text-slate-400 text-xs font-normal">/ {formatINR(service.contractValue)}</span>
                        </>
                      ) : (
                        <span className="text-slate-500 text-sm font-normal">Not Invoiced</span>
                      )}
                    </p>
                    <span className="text-xs font-bold text-slate-600 font-sans font-number">{service.paymentProgress}%</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mt-2">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        service.paymentProgress >= 100
                          ? "bg-emerald-600"
                          : service.paymentProgress > 0
                          ? "bg-[#0481A2]"
                          : "bg-slate-300"
                      )}
                      style={{ width: `${Math.min(100, Math.max(0, service.paymentProgress))}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                <span className="text-slate-500">Outstanding:</span>
                <strong className={cn("font-bold font-sans font-number", service.outstandingAmount > 0 ? "text-rose-600" : "text-emerald-700")}>
                  {formatINR(service.outstandingAmount)}
                </strong>
              </div>
            </div>
            </div>
          </div>

          {/* Row 2: Vendor Assignment (5 Cols) + Invoice & Payment History (7 Cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5">
              {/* Separate Vendor Assignment Card */}
              <div className="bg-white border border-slate-200/80 rounded-2xl overflow-visible shadow-2xs">
                <div className="px-3.5 py-2.5 bg-slate-100/70 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Briefcase size={14} className="text-[#0481A2]" />
                    <span className="font-bold text-slate-900 text-xs">Vendor Assignment</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      assignedVendors.length > 0
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-500 border border-slate-200"
                    }`}
                  >
                    {assignedVendors.length > 0 ? "Assigned" : "Not Assigned"}
                  </span>
                </div>

                {assignedVendors.length === 0 ? (
                  <div className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-500">No vendor assigned to this service yet.</span>
                    <button
                      type="button"
                      onClick={() => openAssignVendorModal()}
                      className="px-2.5 py-1 rounded-lg bg-[#0481A2] hover:bg-[#036c88] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      Assign Vendor
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200/80">
                    {assignedVendors.map((av: any) => {
                      const agreed = Number(av.agreed_cost ?? 0);
                      const paid = Number(av.paid_amount ?? 0);
                      const outstanding = Math.max(0, agreed - paid);
                      const statusLabel =
                        agreed > 0 && paid >= agreed - 0.01
                          ? "Fully Paid"
                          : paid > 0
                            ? "Partially Paid"
                            : "Unpaid";
                      const assignedDate = av.created_at
                        ? new Date(av.created_at).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "—";
                      return (
                        <div key={av.id} className="p-3.5 bg-white space-y-3 text-xs">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-cyan-50 border border-cyan-100 text-[#0481A2] flex items-center justify-center shrink-0">
                                <Briefcase size={14} />
                              </div>
                              <div>
                                <Link
                                  href={`/vendors/${av.vendor?.id || av.vendor_id}`}
                                  className="font-bold text-slate-900 hover:text-[#0481A2] hover:underline"
                                >
                                  {av.vendor?.name || "Vendor"}
                                </Link>
                                <p className="text-[11px] text-slate-500">
                                  {av.vendor?.category || "General"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <div className="text-[11px] text-slate-500 sm:text-right space-y-0.5">
                                <p>
                                  Assigned on: <strong className="text-slate-700">{assignedDate}</strong>
                                </p>
                                <p>
                                  Contact:{" "}
                                  <strong className="text-slate-700">
                                    {av.vendor?.contact_person || "—"}
                                    {av.vendor?.phone ? ` (${av.vendor.phone})` : ""}
                                  </strong>
                                </p>
                              </div>
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setVendorCardMenuId((prev) => (prev === av.id ? null : av.id))
                                  }
                                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  title="Vendor Actions"
                                >
                                  <MoreVertical size={14} />
                                </button>
                                {vendorCardMenuId === av.id && (
                                  <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-[999] text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setVendorCardMenuId(null);
                                        openAssignVendorModal(av);
                                      }}
                                      className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                                    >
                                      Edit Assignment
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setVendorCardMenuId(null);
                                        openAssignVendorModal(av);
                                      }}
                                      className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                                    >
                                      Change Vendor
                                    </button>
                                    <Link
                                      href={`/vendors/${av.vendor?.id || av.vendor_id}`}
                                      onClick={() => setVendorCardMenuId(null)}
                                      className="block w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 font-medium"
                                    >
                                      View Vendor Details
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        setVendorCardMenuId(null);
                                        if (paid > 0) {
                                          toastError(
                                            "Cannot remove assignment",
                                            "Vendor payments exist. Reverse payments on the Vendor Detail page first."
                                          );
                                          return;
                                        }
                                        if (!confirm("Remove this vendor assignment?")) return;
                                        const res = await removeVendorAssignmentAction(av.id);
                                        if (res.error) {
                                          toastError("Failed to remove assignment", res.error);
                                          return;
                                        }
                                        const refreshed = await fetchServiceVendorsAction(service.id);
                                        const list = Array.isArray(refreshed) ? refreshed : refreshed?.data || [];
                                        setAssignedVendors(list);
                                        success("Assignment removed", "Vendor assignment has been removed.");
                                      }}
                                      className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 font-medium cursor-pointer"
                                    >
                                      Remove Assignment
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                            <div>
                              <p className="text-[10px] text-slate-500">Agreed Cost</p>
                              <p className="font-bold text-slate-900 font-number">{formatINR(agreed)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-500">Paid</p>
                              <p className="font-bold text-emerald-700 font-number">{formatINR(paid)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-500">Outstanding</p>
                              <p className="font-bold text-rose-700 font-number">{formatINR(outstanding)}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                            <span className="text-slate-500">Payment Status</span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                statusLabel === "Fully Paid"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : statusLabel === "Partially Paid"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            {/* D. Invoice & Payment History (7 Cols) */}
            <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-[#0481A2]" />
                    <h4 className="font-bold text-slate-900 text-xs">Invoice &amp; Payment History</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onViewAllInvoices) {
                        onViewAllInvoices(service);
                      } else {
                        setIsHistoryModalOpen(true);
                      }
                    }}
                    className="text-[11px] text-[#0481A2] hover:underline font-semibold cursor-pointer flex items-center gap-0.5"
                  >
                    <span>View All</span>
                    <ArrowRight size={11} />
                  </button>
                </div>

                <div className="space-y-2.5 pt-3">
                  {service.invoices.length === 0 && service.payments.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No invoices or payments logged for this service yet.</p>
                  ) : (
                    <>
                      {service.invoices.map((inv) => (
                        <div
                          key={inv.id}
                          className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText size={16} className="text-[#0481A2] shrink-0" />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate">{inv.invoiceNumber}</span>
                              <span className="text-[10px] text-slate-400 block truncate">
                                Issued: {inv.issueDate} • Due: {inv.dueDate}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <strong className="font-bold text-slate-900 font-sans font-number">{formatINR(inv.totalAmount)}</strong>
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[10px] font-semibold",
                                inv.status === "Paid"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border border-rose-200"
                              )}
                            >
                              {inv.status}
                            </span>
                            {onPreviewInvoice && (
                              <button
                                type="button"
                                onClick={() => onPreviewInvoice(inv.id)}
                                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                                title="Preview Invoice"
                              >
                                <Eye size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}

                      {service.payments.map((p) => (
                        <div
                          key={p.id}
                          className="p-3 rounded-xl border border-emerald-100 bg-emerald-50/30 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CreditCard size={16} className="text-emerald-600 shrink-0" />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate">{p.paymentNumber}</span>
                              <span className="text-[10px] text-slate-400 block truncate">
                                Date: {p.paymentDate} • {p.paymentMethod}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <strong className="font-bold text-emerald-700 font-sans font-number">{formatINR(p.allocatedAmount)}</strong>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                              Received
                            </span>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Row 3: Documents (58%) + Next Action (42%) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* E. Documents (7 Cols) */}
              <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-[#0481A2]" />
                    <h4 className="font-bold text-slate-900 text-xs">Documents ({service.documents.length})</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddDocument?.(service.id)}
                    className="text-[11px] text-[#0481A2] hover:underline font-semibold cursor-pointer flex items-center gap-0.5"
                  >
                    <Plus size={12} />
                    <span>Add Document</span>
                  </button>
                </div>

                <div className="space-y-2.5 pt-3">
                  {service.documents.length === 0 ? (
                    <div className="py-7 px-3 border border-dashed border-slate-200 rounded-xl text-center space-y-2 bg-slate-50/50">
                      <p className="text-xs text-slate-400">No documents uploaded yet.</p>
                      <button
                        type="button"
                        onClick={() => onAddDocument?.(service.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#0481A2] hover:underline font-semibold cursor-pointer"
                      >
                        <Plus size={11} />
                        <span>Upload Document</span>
                      </button>
                    </div>
                  ) : (
                    service.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 block truncate" title={doc.fileName}>
                            {doc.fileName}
                          </span>
                          <span className="text-[10px] text-slate-400 block truncate">
                            Uploaded: {new Date(doc.uploadedAt).toLocaleDateString("en-IN")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Received
                          </span>
                          {doc.fileUrl && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewZoom(1);
                                  setPreviewDoc({ fileName: doc.fileName, fileUrl: doc.fileUrl });
                                }}
                                className="p-1 text-slate-500 hover:text-[#0481A2] hover:bg-sky-50 rounded transition-colors cursor-pointer"
                                title="Preview document"
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadDocument(doc.fileUrl, doc.fileName)}
                                className="p-1 text-slate-500 hover:text-[#0481A2] hover:bg-sky-50 rounded transition-colors cursor-pointer"
                                title="Download document"
                              >
                                <Download size={13} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteDocument(doc.id, doc.fileName)}
                            disabled={deletingDocId === doc.id}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer disabled:opacity-50"
                            title="Delete document"
                          >
                            {deletingDocId === doc.id ? (
                              <Loader2 size={13} className="animate-spin text-rose-500" />
                            ) : (
                              <Trash2 size={13} />
                            )}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* F. Next Action (5 Cols) */}
            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Clock size={15} className="text-[#0481A2]" />
                  <h4 className="font-bold text-slate-900 text-xs">Next Action</h4>
                </div>

                <div className="pt-4 space-y-2.5">
                  <div className={cn("p-3.5 rounded-xl border flex items-start gap-2.5", service.nextAction.isCompleted ? "bg-emerald-50/60 border-emerald-200 text-emerald-800" : "bg-amber-50/60 border-amber-200 text-amber-900")}>
                    {service.nextAction.isCompleted ? (
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs leading-snug">
                      <p className="font-semibold">{service.nextAction.title}</p>
                      <p className="text-[10px] text-slate-500 mt-1">Due: {service.nextAction.dueDate}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-right">
                <span className="text-[10px] text-slate-400">Action tracked by CRM</span>
              </div>
            </div>
          </div>

          {/* G. Service Activity Timeline */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock size={15} className="text-[#0481A2]" />
                <h4 className="font-bold text-slate-900 text-xs">Service Activity</h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onViewFullActivity) {
                    onViewFullActivity(service);
                  } else {
                    setIsActivityModalOpen(true);
                  }
                }}
                className="text-[11px] text-[#0481A2] hover:underline font-semibold cursor-pointer flex items-center gap-0.5"
              >
                <span>View Full Activity</span>
                <ArrowRight size={11} />
              </button>
            </div>

            <div className="pt-2 space-y-3">
              {service.activities.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No activity recorded for this service yet.</p>
              ) : (
                <div>
                  {service.activities.map((act, idx) => {
                    const isLast = idx === service.activities.length - 1;
                    return (
                      <div key={act.id} className="flex items-stretch gap-3 text-xs">
                        {/* Centered Timeline Rail */}
                        <div className="flex flex-col items-center w-4 shrink-0">
                          <div className="mt-1 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-white shrink-0" />
                          {!isLast && <div className="w-[2px] flex-1 bg-slate-200 my-1" />}
                        </div>

                        <div className={`flex-1 flex items-start gap-4 ${!isLast ? "pb-4" : ""}`}>
                          <div className="min-w-[130px] text-[11px] text-slate-400 font-sans font-number">
                            {new Date(act.timestamp).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          <div className="flex-1">
                            <strong className="text-slate-900 font-semibold block">{act.title}</strong>
                            <p className="text-slate-500 text-[11px] leading-relaxed mt-0.5">{act.description}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* G2. Service Follow-ups */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <MessageSquare size={15} className="text-[#0481A2]" />
                <h4 className="font-bold text-slate-900 text-xs">
                  Service Follow-ups ({serviceFollowups.length})
                </h4>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFollowup(null);
                    setIsFollowupModalOpen(true);
                  }}
                  className="text-[11px] text-[#0481A2] hover:underline font-semibold cursor-pointer flex items-center gap-1"
                >
                  <Plus size={12} />
                  <span>Add Follow-up</span>
                </button>
              )}
            </div>

            {serviceFollowups.length === 0 ? (
              <p className="text-xs text-slate-400 py-2 text-center">
                No follow-ups recorded for this service yet.
              </p>
            ) : (
              <div className="space-y-2">
                {serviceFollowups.map((fu) => {
                  const isCompleted = fu.status === "Completed";
                  const isOverdue = !isCompleted && fu.isOverdue;
                  return (
                    <div
                      key={fu.id}
                      className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-xs text-slate-900 truncate">
                            {fu.title}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-semibold",
                              isCompleted
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : isOverdue
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            )}
                          >
                            {isOverdue ? "Overdue" : fu.status}
                          </span>
                          {fu.followupType && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                              {fu.followupType}
                            </span>
                          )}
                        </div>
                        {fu.notes && (
                          <p className="text-[11px] text-slate-600 line-clamp-2">{fu.notes}</p>
                        )}
                        <div className="flex items-center gap-3 text-[10px] text-slate-500">
                          {fu.dueDate && (
                            <span className="flex items-center gap-1">
                              <Calendar size={10} />
                              Due: {fu.dueDate}
                            </span>
                          )}
                          {fu.assignedToName && (
                            <span className="flex items-center gap-1">
                              <User size={10} />
                              {fu.assignedToName}
                            </span>
                          )}
                        </div>
                      </div>

                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          {!isCompleted && (
                            <button
                              type="button"
                              onClick={() => setCompletingFollowup(fu)}
                              title="Mark as Completed"
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <Check size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFollowup(fu);
                              setIsFollowupModalOpen(true);
                            }}
                            title="Edit Follow-up"
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 transition-colors cursor-pointer"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFollowup(fu.id)}
                            disabled={deletingFollowupId === fu.id}
                            title="Delete Follow-up"
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {deletingFollowupId === fu.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={13} />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (() => {
        const ext = previewDoc.fileName.split(".").pop()?.toLowerCase() || "";
        const isPdf = ext === "pdf";
        const isImage = ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext);
        return (
          <div
            className="fixed inset-0 z-[9999] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[92vw] max-w-5xl h-[86vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText size={16} className="text-[#0481A2] shrink-0" />
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {previewDoc.fileName}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isImage && (
                    <div className="flex items-center gap-1 mr-2 bg-white border border-slate-200 rounded-lg px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewZoom((z) => Math.max(0.5, z - 0.25))}
                        className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                        title="Zoom out"
                      >
                        <ZoomOut size={14} />
                      </button>
                      <span className="text-[11px] font-semibold text-slate-700 min-w-[40px] text-center">
                        {Math.round(previewZoom * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewZoom((z) => Math.min(3, z + 0.25))}
                        className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                        title="Zoom in"
                      >
                        <ZoomIn size={14} />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownloadDocument(previewDoc.fileUrl, previewDoc.fileName)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download size={13} />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(null)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                    title="Close"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="flex-1 bg-slate-100 overflow-auto flex items-center justify-center p-4">
                {isPdf ? (
                  <iframe
                    src={previewDoc.fileUrl}
                    title={previewDoc.fileName}
                    className="w-full h-full rounded-lg border border-slate-200 bg-white"
                  />
                ) : isImage ? (
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.fileName}
                    style={{ transform: `scale(${previewZoom})`, transformOrigin: "center center" }}
                    className="max-w-full max-h-full object-contain rounded-lg shadow-sm transition-transform duration-150"
                  />
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-md space-y-3 shadow-xs">
                    <FileText size={36} className="mx-auto text-slate-300" />
                    <p className="text-sm font-bold text-slate-900 truncate">{previewDoc.fileName}</p>
                    <p className="text-xs text-slate-500">
                      Preview is unavailable for <span className="uppercase font-semibold">.{ext || "file"}</span> files.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDownloadDocument(previewDoc.fileUrl, previewDoc.fileName)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0481A2] hover:bg-[#036c88] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Download size={14} />
                      <span>Download to View</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* In-Page Assign Vendor Modal */}
      {isAssignVendorModalOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isSavingVendorAssign && setIsAssignVendorModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingAssignment ? "Edit Vendor Assignment" : "Assign Vendor"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {clientName ? `${clientName} • ` : ""}{service.serviceName}
                </p>
              </div>
              <button
                type="button"
                disabled={isSavingVendorAssign}
                onClick={() => setIsAssignVendorModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveInPageVendorAssignment} className="p-6 space-y-4 text-xs">
              {assignVendorError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {assignVendorError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Select Vendor <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    disabled={loadingVendorsList}
                    value={assignVendorId}
                    onChange={(e) => setAssignVendorId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0481A2]"
                  >
                    <option value="">
                      {loadingVendorsList
                        ? "Loading active vendors..."
                        : activeVendorsList.length === 0
                          ? "No active vendors found"
                          : "Select vendor..."}
                    </option>
                    {activeVendorsList.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}{v.category ? ` (${v.category})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Agreed Vendor Cost (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={assignAgreedCost}
                    onChange={(e) => setAssignAgreedCost(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0481A2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Assignment Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={assignDate}
                    onChange={(e) => setAssignDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0481A2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Expected Completion Date
                  </label>
                  <input
                    type="date"
                    value={assignExpectedDate}
                    onChange={(e) => setAssignExpectedDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0481A2]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Vendor Notes / Scope of Work
                </label>
                <input
                  type="text"
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Scope of work or agreed terms..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0481A2]"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <p className="text-[11px] font-bold text-slate-700">
                  Initial Vendor Payment (Optional)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={assignInitPayAmt}
                      onChange={(e) => setAssignInitPayAmt(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={assignInitPayDate}
                      onChange={(e) => setAssignInitPayDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Method
                    </label>
                    <select
                      value={assignInitPayMethod}
                      onChange={(e) => setAssignInitPayMethod(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs"
                    >
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Card">Card</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Reference No.
                    </label>
                    <input
                      type="text"
                      value={assignInitPayRef}
                      onChange={(e) => setAssignInitPayRef(e.target.value)}
                      placeholder="UTR / Ref"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isSavingVendorAssign}
                  onClick={() => setIsAssignVendorModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingVendorAssign}
                  className="px-4 py-2 rounded-lg bg-[#0481A2] hover:bg-[#036c88] text-white font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {isSavingVendorAssign ? "Saving..." : editingAssignment ? "Save Changes" : "Save Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Embedded Fallback Financial History Modal */}
      {isHistoryModalOpen && (
        <ServiceFinancialHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          serviceName={service.serviceName}
          clientName={clientName || ""}
          invoices={service.invoices}
          payments={service.payments}
          onPreviewInvoice={onPreviewInvoice}
        />
      )}

      {/* Embedded Fallback Activity History Modal */}
      {isActivityModalOpen && (
        <ServiceActivityHistoryModal
          isOpen={isActivityModalOpen}
          onClose={() => setIsActivityModalOpen(false)}
          serviceName={service.serviceName}
          clientName={clientName || ""}
          activities={service.activities}
        />
      )}

      {/* Service Follow-up Create/Edit Modal */}
      {isFollowupModalOpen && (
        <CreateFollowupModal
          isOpen={isFollowupModalOpen}
          onClose={() => {
            setIsFollowupModalOpen(false);
            setEditingFollowup(null);
          }}
          onSuccess={() => {
            setIsFollowupModalOpen(false);
            setEditingFollowup(null);
            onFollowupUpdated?.();
          }}
          mode={editingFollowup ? "edit" : "create"}
          initialData={editingFollowup}
          defaultClientId={service.clientId}
          defaultClientName={clientName}
          defaultContactPerson={clientContactPerson}
          defaultPhone={clientPhone}
          defaultAssignedTo={clientAssignedSalespersonId || undefined}
          defaultTitle={`${service.serviceName}: `}
          isAdmin={isAdmin}
        />
      )}

      {/* Service Follow-up Complete Modal */}
      {completingFollowup && (
        <CompleteFollowupModal
          isOpen={!!completingFollowup}
          onClose={() => setCompletingFollowup(null)}
          onSuccess={() => {
            setCompletingFollowup(null);
            onFollowupUpdated?.();
          }}
          followup={completingFollowup}
        />
      )}
    </div>
  );
}
