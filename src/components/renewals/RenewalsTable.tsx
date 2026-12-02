"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  RefreshCw,
  History,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  MoreVertical,
} from "lucide-react";
import { RenewalItem } from "@/app/actions/renewals";
import { formatINR } from "@/lib/utils";

interface RenewalsTableProps {
  renewals: RenewalItem[];
  onRenewClick: (renewal: RenewalItem) => void;
  onCreateFollowup?: (renewal: RenewalItem) => void;
  onViewHistory: (renewal: RenewalItem) => void;
  onCreateNextRenewal?: (renewal: RenewalItem) => void;
  onChangeBillingFrequency?: (renewal: RenewalItem) => void;
  onRecordPayment?: (renewal: RenewalItem) => void;
  onStopRenewal?: (renewal: RenewalItem) => void;
  onOpenDetails?: (renewal: RenewalItem) => void;
  onCompleteRenewal?: (renewal: RenewalItem) => void;
  onCancelRenewal?: (renewal: RenewalItem) => void;
  onCreateRenewalClick?: () => void;
  onGenerateInvoice?: (renewal: RenewalItem) => void;
  onPreviewInvoice?: (invoiceId: string) => void;
  isLoading?: boolean;
}

export function RenewalsTable({
  renewals,
  onRenewClick,
  onViewHistory,
  onCreateNextRenewal,
  onChangeBillingFrequency,
  onRecordPayment,
  onStopRenewal,
  onOpenDetails,
  onCompleteRenewal,
  onCancelRenewal,
  onCreateRenewalClick,
  onGenerateInvoice,
  onPreviewInvoice,
  isLoading,
}: RenewalsTableProps) {
  const [collapsedClients, setCollapsedClients] = useState<Record<string, boolean>>({});
  const [expandedHistoryKeys, setExpandedHistoryKeys] = useState<Record<string, boolean>>({});
  const [menuAnchor, setMenuAnchor] = useState<{
    id: string;
    top?: number;
    bottom?: number;
    right: number;
    renewal: RenewalItem;
    hasNextCycle: boolean;
  } | null>(null);

  useEffect(() => {
    if (!menuAnchor) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAnchor(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuAnchor]);

  const groupedClients = useMemo(() => {
    const clientMap = new Map<
      string,
      {
        clientId: string;
        clientName: string;
        clientCode: string;
        salesperson: string;
        servicesMap: Map<string, RenewalItem[]>;
      }
    >();

    for (const r of renewals) {
      const cKey = r.clientId || r.clientName;
      if (!clientMap.has(cKey)) {
        clientMap.set(cKey, {
          clientId: r.clientId,
          clientName: r.clientName,
          clientCode: r.clientCode,
          salesperson: r.salesperson,
          servicesMap: new Map(),
        });
      }
      const cGroup = clientMap.get(cKey)!;
      const sKey = r.clientServiceId || `${cKey}::${r.serviceName}`;
      if (!cGroup.servicesMap.has(sKey)) {
        cGroup.servicesMap.set(sKey, []);
      }
      cGroup.servicesMap.get(sKey)!.push(r);
    }

    const today = new Date().toISOString().split("T")[0];

    return Array.from(clientMap.values()).map((c) => {
      const services = Array.from(c.servicesMap.entries()).map(([serviceKey, items]) => {
        const asc = [...items].sort((a, b) => {
          const aDate = a.renewalStartDate || a.currentExpiryDate || "";
          const bDate = b.renewalStartDate || b.currentExpiryDate || "";
          return aDate.localeCompare(bDate);
        });
        const current =
          asc.find((r) => {
            const s = r.renewalStartDate || "";
            const e = r.renewalEndDate || r.currentExpiryDate || "";
            return Boolean(s && e && s <= today && e >= today);
          }) ||
          [...asc].reverse().find((r) => (r.renewalStartDate || "") <= today) ||
          asc[0];
        const nextCycle = asc.find(
          (r) => r.id !== current.id && (r.renewalStartDate || "") > today
        );
        const history = asc
          .filter((r) => r.id !== current.id && r.id !== nextCycle?.id)
          .reverse();
        const hasNextCycle =
          Boolean(nextCycle) ||
          Boolean(current.nextRenewalId) ||
          asc.some((item) => item.parentRenewalId === current.id && item.renewalStatus !== "Cancelled");
        return {
          serviceKey,
          current,
          nextCycle,
          history,
          hasNextCycle,
        };
      });
      return {
        ...c,
        services,
      };
    });
  }, [renewals]);

  const toggleClient = (clientId: string) => {
    setCollapsedClients((prev) => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleHistory = (serviceKey: string) => {
    setExpandedHistoryKeys((prev) => ({ ...prev, [serviceKey]: !prev[serviceKey] }));
  };

  const getStatusBadge = (r: RenewalItem) => {
    if (r.isNotRenewing) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          Not Renewing
        </span>
      );
    }
    switch (r.status) {
      case "Upcoming":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
            <Clock size={11} />
            Upcoming
          </span>
        );
      case "Due Soon":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle size={11} />
            Due Soon
          </span>
        );
      case "Overdue":
      case "Expired":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle size={11} />
            {r.status}
          </span>
        );
      case "Renewed":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={11} />
            Completed
          </span>
        );
      case "Cancelled":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {r.status || "Pending"}
          </span>
        );
    }
  };

  const getPaymentBadge = (paymentStatus: string) => {
    switch (paymentStatus) {
      case "Paid":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Paid
          </span>
        );
      case "Partially Paid":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Partially Paid
          </span>
        );
      case "Not Applicable":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
            Not Applicable
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            Unpaid
          </span>
        );
    }
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xs overflow-visible">
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#243E76] text-white font-semibold">
              <th className="py-2.5 px-3 font-semibold text-xs tracking-wider">Client / Service</th>
              <th className="py-2.5 px-2.5 font-semibold text-xs tracking-wider whitespace-nowrap">
                Current Renewal Period
              </th>
              <th className="py-2.5 px-2.5 text-right font-semibold text-xs tracking-wider whitespace-nowrap">
                Amount
              </th>
              <th className="py-2.5 px-2.5 text-center font-semibold text-xs tracking-wider whitespace-nowrap">
                Invoice &amp; Payment
              </th>
              <th className="py-2.5 px-2.5 text-center font-semibold text-xs tracking-wider whitespace-nowrap">
                Status
              </th>
              <th className="py-2.5 px-3 font-semibold text-xs tracking-wider text-right whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {renewals.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <RefreshCw size={28} className="mx-auto text-slate-300 mb-2 stroke-[1.5]" />
                  <p className="font-semibold text-slate-700 text-sm">No service renewals found</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    There are no renewal cycles scheduled yet. Service contracts must be explicitly created or renewed.
                  </p>
                  {onCreateRenewalClick && (
                    <button
                      onClick={onCreateRenewalClick}
                      className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#0481A2] text-white hover:bg-[#036c88] shadow-2xs transition-colors cursor-pointer"
                    >
                      + Create Renewal
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              groupedClients.map((client) => {
                const isCollapsed = Boolean(collapsedClients[client.clientId]);
                return (
                  <React.Fragment key={client.clientId}>
                    {/* Client Group Header Row */}
                    <tr className="bg-slate-50/90 border-t border-slate-200">
                      <td colSpan={6} className="py-2 px-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleClient(client.clientId)}
                              className="p-0.5 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                            >
                              {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                            </button>
                            <Link
                              href={`/clients/${client.clientId}`}
                              className="font-bold text-[#1B3260] hover:text-[#0481A2] hover:underline inline-flex items-center gap-1 text-xs"
                            >
                              <span>{client.clientName}</span>
                              <ArrowUpRight size={11} className="text-[#0481A2]" />
                            </Link>
                            <span className="text-[11px] font-mono text-slate-400">
                              ({client.clientCode})
                            </span>
                            <span className="text-[10px] text-slate-500">• {client.salesperson}</span>
                          </div>
                          <span className="text-[10px] font-semibold text-slate-500">
                            {client.services.length} {client.services.length === 1 ? "service" : "services"}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {!isCollapsed &&
                      client.services.map(({ serviceKey, current: r, nextCycle, history, hasNextCycle }) => {
                        const isHistoryExpanded = Boolean(expandedHistoryKeys[serviceKey]);
                        const renewalCycles = Array.from(
                          new Map(
                            [r, ...(nextCycle ? [nextCycle] : []), ...history].map((item) => [
                              item.id,
                              item,
                            ])
                          ).values()
                        ).sort((a, b) =>
                          (a.renewalStartDate || "").localeCompare(b.renewalStartDate || "")
                        );
                        const hasExpandableDetails = renewalCycles.length > 0;

                        return (
                          <React.Fragment key={serviceKey}>
                            <tr className="hover:bg-slate-50/70 transition-colors">
                              {/* Service Name & History Toggle */}
                              <td className="py-2.5 px-3 pl-8 align-middle">
                                <div className="font-semibold text-slate-900">{r.serviceName}</div>
                                <div className="text-[11px] text-slate-500">{r.serviceCategory}</div>
                                {hasExpandableDetails && (
                                  <button
                                    type="button"
                                    onClick={() => toggleHistory(serviceKey)}
                                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0481A2] hover:underline cursor-pointer"
                                  >
                                    {isHistoryExpanded ? (
                                      <ChevronDown size={12} />
                                    ) : (
                                      <ChevronRight size={12} />
                                    )}
                                    <span>
                                      {`Renewal Cycles (${renewalCycles.length})`}
                                    </span>
                                  </button>
                                )}
                              </td>

                              {/* Current Renewal Period */}
                              <td className="py-2.5 px-2.5 align-middle whitespace-nowrap">
                                <div className="font-medium text-slate-800">
                                  {r.renewalStartDate || "-"} – {r.renewalEndDate || r.currentExpiryDate || "-"}
                                </div>
                                {r.previousExpiryDate && (
                                  <div className="text-[10px] text-slate-400">
                                    Prev. Expiry: {r.previousExpiryDate}
                                  </div>
                                )}
                              </td>

                              {/* Amount */}
                              <td className="py-2.5 px-2.5 text-right align-middle whitespace-nowrap">
                                <div className="font-bold text-slate-900 font-mono">
                                  {formatINR(r.renewalAmount)}
                                </div>
                              </td>

                              {/* Invoice & Payment */}
                              <td className="py-2.5 px-2.5 text-center align-middle whitespace-nowrap">
                                <div className="flex flex-col items-center gap-1">
                                  {getPaymentBadge(r.paymentStatus)}
                                  {r.invoiceNumber && (
                                    r.invoiceId && onPreviewInvoice ? (
                                      <button
                                        type="button"
                                        onClick={() => onPreviewInvoice(r.invoiceId!)}
                                        className="text-[10px] font-mono text-[#0481A2] hover:underline flex items-center gap-0.5 cursor-pointer"
                                        title={`Preview ${r.invoiceNumber}`}
                                      >
                                        <ExternalLink size={9} />
                                        {r.invoiceNumber}
                                      </button>
                                    ) : (
                                      <span className="text-[10px] font-mono text-slate-500 flex items-center gap-0.5">
                                        <ExternalLink size={9} />
                                        {r.invoiceNumber}
                                      </span>
                                    )
                                  )}
                                </div>
                              </td>

                              {/* Status */}
                              <td className="py-2.5 px-2.5 text-center align-middle whitespace-nowrap">
                                {getStatusBadge(r)}
                              </td>

                              {/* Actions */}
                              <td className="py-2.5 px-3 text-right align-middle whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5 justify-end relative">
                                  {!r.invoiceId &&
                                    r.renewalStatus !== "Cancelled" &&
                                    onGenerateInvoice && (
                                      <button
                                        onClick={() => onGenerateInvoice(r)}
                                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#0481A2] text-white hover:bg-[#036c88] transition-colors cursor-pointer"
                                      >
                                        Generate Invoice
                                      </button>
                                    )}

                                  {onRecordPayment &&
                                    r.invoiceId &&
                                    r.invoiceStatus !== "Cancelled" &&
                                    r.paymentStatus !== "Paid" &&
                                    (r.invoiceDetails?.balanceDue ?? r.renewalAmount) > 0.009 && (
                                      <button
                                        onClick={() => onRecordPayment(r)}
                                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#243E76] text-white hover:bg-[#1b2f5b] transition-colors cursor-pointer"
                                      >
                                        Record Payment
                                      </button>
                                    )}

                                  {r.renewalStatus === "Pending" && onCompleteRenewal && (
                                    <button
                                      onClick={() => onCompleteRenewal(r)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                                    >
                                      <CheckCircle2 size={11} />
                                      <span>Complete</span>
                                    </button>
                                  )}

                                  {onOpenDetails && (
                                    <button
                                      onClick={() => onOpenDetails(r)}
                                      className="px-2 py-1 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                                    >
                                      View
                                    </button>
                                  )}

                                  {/* Three-dot menu for secondary actions */}
                                  <div className="relative">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        if (menuAnchor?.id === r.id) {
                                          setMenuAnchor(null);
                                          return;
                                        }
                                        const rect = e.currentTarget.getBoundingClientRect();
                                        const spaceBelow = window.innerHeight - rect.bottom;
                                        const flipUp = spaceBelow < 240 && rect.top > 240;
                                        setMenuAnchor({
                                          id: r.id,
                                          top: flipUp ? undefined : rect.bottom + 6,
                                          bottom: flipUp ? window.innerHeight - rect.top + 6 : undefined,
                                          right: Math.max(12, window.innerWidth - rect.right),
                                          renewal: r,
                                          hasNextCycle,
                                        });
                                      }}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                                      title="More actions"
                                    >
                                      <MoreVertical size={13} />
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>

                            {/* Expandable Unified Renewal Cycles Inner Table (Current/Next + History) */}
                            {isHistoryExpanded && hasExpandableDetails && (
                              <tr className="bg-slate-50/50">
                                <td colSpan={6} className="px-8 py-2.5">
                                  <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
                                    <table className="w-full text-left text-[11px] border-collapse">
                                      <thead>
                                        <tr className="bg-[#EAF3FF] text-[#243E76] font-semibold border-b border-slate-200">
                                          <th className="py-2 px-3 whitespace-nowrap">Renewal Period</th>
                                          <th className="py-2 px-3 text-right whitespace-nowrap">Amount (₹)</th>
                                          <th className="py-2 px-3 whitespace-nowrap">Invoice</th>
                                          <th className="py-2 px-3 text-center whitespace-nowrap">Payment Status</th>
                                          <th className="py-2 px-3 text-center whitespace-nowrap">Renewal Status</th>
                                          <th className="py-2 px-3 text-right whitespace-nowrap">Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {renewalCycles.map((h) => (
                                          <tr key={h.id} className="hover:bg-slate-50/60 transition-colors">
                                            <td className="py-2 px-3 font-medium text-slate-700 whitespace-nowrap">
                                              {h.renewalStartDate || "-"} – {h.renewalEndDate || h.currentExpiryDate || "-"}
                                            </td>
                                            <td className="py-2 px-3 text-right font-mono font-semibold text-slate-800 whitespace-nowrap">
                                              {formatINR(h.renewalAmount)}
                                            </td>
                                            <td className="py-2 px-3 font-mono text-slate-500 whitespace-nowrap">
                                              {h.invoiceNumber ? (
                                                h.invoiceId && onPreviewInvoice ? (
                                                  <button
                                                    type="button"
                                                    onClick={() => onPreviewInvoice(h.invoiceId!)}
                                                    className="text-[#0481A2] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                                    title={`Preview ${h.invoiceNumber}`}
                                                  >
                                                    <ExternalLink size={10} />
                                                    <span>{h.invoiceNumber}</span>
                                                  </button>
                                                ) : (
                                                  h.invoiceNumber
                                                )
                                              ) : (
                                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-sans font-semibold">
                                                  Not Generated
                                                </span>
                                              )}
                                            </td>
                                            <td className="py-2 px-3 text-center whitespace-nowrap">
                                              {getPaymentBadge(h.paymentStatus)}
                                            </td>
                                            <td className="py-2 px-3 text-center whitespace-nowrap">
                                              {getStatusBadge(h)}
                                            </td>
                                            <td className="py-2 px-3 text-right whitespace-nowrap">
                                              {onOpenDetails && (
                                                <button
                                                  type="button"
                                                  onClick={() => onOpenDetails(h)}
                                                  className="px-2 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                                >
                                                  View
                                                </button>
                                              )}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {menuAnchor &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999]"
            onClick={() => setMenuAnchor(null)}
          >
            <div
              className="fixed w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1 text-left"
              style={{
                top: menuAnchor.top,
                bottom: menuAnchor.bottom,
                right: menuAnchor.right,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {(() => {
                const r = menuAnchor.renewal;
                const hasNextCycle = menuAnchor.hasNextCycle;
                return (
                  <>
                    {r.renewalStatus !== "Cancelled" && onCreateNextRenewal && !r.isNotRenewing && (
                      hasNextCycle ? (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuAnchor(null);
                            const nextItem = renewals.find(
                              (item) =>
                                item.id === r.nextRenewalId ||
                                item.parentRenewalId === r.id
                            );
                            if (nextItem && onOpenDetails) {
                              onOpenDetails(nextItem);
                            } else {
                              onViewHistory(r);
                            }
                          }}
                          className="w-full px-3 py-1.5 text-xs text-[#243E76] font-semibold hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                        >
                          <RefreshCw size={12} />
                          <span>View Next Renewal</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuAnchor(null);
                            onCreateNextRenewal(r);
                          }}
                          className="w-full px-3 py-1.5 text-xs text-[#0481A2] font-semibold hover:bg-cyan-50 flex items-center gap-2 cursor-pointer"
                        >
                          <RefreshCw size={12} />
                          <span>Create Next Renewal</span>
                        </button>
                      )
                    )}

                    {r.renewalStatus !== "Cancelled" &&
                      !r.isNotRenewing &&
                      (onChangeBillingFrequency || onCreateNextRenewal) && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuAnchor(null);
                            if (onChangeBillingFrequency) {
                              onChangeBillingFrequency(r);
                            } else if (onCreateNextRenewal) {
                              onCreateNextRenewal(r);
                            }
                          }}
                          className="w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                        >
                          <ArrowUpRight size={12} className="text-[#0481A2]" />
                          <span>Change Billing Frequency</span>
                        </button>
                      )}

                    {r.renewalStatus !== "Cancelled" && !r.isNotRenewing && onStopRenewal && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuAnchor(null);
                          onStopRenewal(r);
                        }}
                        className="w-full px-3 py-1.5 text-xs text-rose-600 font-semibold hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                      >
                        <span>Stop Renewal (Do Not Renew)</span>
                      </button>
                    )}

                    {r.renewalStatus === "Pending" && onCancelRenewal && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuAnchor(null);
                          onCancelRenewal(r);
                        }}
                        className="w-full px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                      >
                        <span>Cancel Renewal</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMenuAnchor(null);
                        onViewHistory(r);
                      }}
                      className="w-full px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <History size={12} />
                      <span>Renewal History</span>
                    </button>

                    {onOpenDetails && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuAnchor(null);
                          onOpenDetails(r);
                        }}
                        className="w-full px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                      >
                        <ExternalLink size={12} />
                        <span>View Service Details</span>
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
