"use server";

import { createClient } from "@/lib/supabase/server";

export interface ReviewRequestSummary {
  status: "Not Sent" | "Sent" | "Failed" | "Resent";
  attempts: number;
  lastSentAt: string | null;
  recipientPhone: string | null;
  clientPhone: string | null;
  reviewUrl: string;
}

export async function fetchServiceReviewRequestAction(
  serviceId: string,
  clientId?: string
): Promise<ReviewRequestSummary> {
  const reviewUrl =
    process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
    "https://g.page/r/brand360s/review";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "Not Sent",
      attempts: 0,
      lastSentAt: null,
      recipientPhone: null,
      clientPhone: null,
      reviewUrl: "",
    };
  }

  let clientPhone: string | null = null;
  if (clientId) {
    const { data: client } = await supabase
      .from("clients")
      .select("phone")
      .eq("id", clientId)
      .maybeSingle();
    clientPhone = client?.phone || null;
  }

  const { data: rows, error } = await supabase
    .from("google_review_requests")
    .select("delivery_status, attempts, sent_at, recipient_phone")
    .eq("service_id", serviceId)
    .order("sent_at", { ascending: false })
    .limit(1);

  if (error || !rows || rows.length === 0) {
    return {
      status: "Not Sent",
      attempts: 0,
      lastSentAt: null,
      recipientPhone: clientPhone,
      clientPhone,
      reviewUrl,
    };
  }

  const latest = rows[0];
  return {
    status: (latest.delivery_status as ReviewRequestSummary["status"]) || "Sent",
    attempts: Number(latest.attempts || 1),
    lastSentAt: latest.sent_at || null,
    recipientPhone: latest.recipient_phone || clientPhone,
    clientPhone,
    reviewUrl,
  };
}

export async function logGoogleReviewRequestAction(input: {
  clientId: string;
  serviceId: string;
  recipientPhone: string;
  isResend?: boolean;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: existing } = await supabase
    .from("google_review_requests")
    .select("id, attempts")
    .eq("service_id", input.serviceId)
    .order("sent_at", { ascending: false })
    .limit(1);

  const prevAttempts = existing && existing.length > 0 ? Number(existing[0].attempts || 0) : 0;
  const status = input.isResend || prevAttempts > 0 ? "Resent" : "Sent";

  const { error } = await supabase.from("google_review_requests").insert({
    client_id: input.clientId,
    service_id: input.serviceId,
    sent_by: user.id,
    recipient_phone: input.recipientPhone,
    delivery_status: status,
    attempts: prevAttempts + 1,
  });

  if (error) {
    return { error: error.message, status, attempts: prevAttempts + 1 };
  }

  return { success: true, status, attempts: prevAttempts + 1 };
}

