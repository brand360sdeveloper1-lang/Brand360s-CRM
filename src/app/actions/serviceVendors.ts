"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export interface VendorAssignmentActionState {
  error?: string | null;
  success?: boolean;
  assignment?: any;
}

/**
 * Fetch all vendor assignments for a specific client service,
 * including joined vendor contact and category information.
 */
export async function fetchServiceVendorsAction(clientServiceId: string) {
  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("service_vendors")
      .select(`
        id,
        client_service_id,
        vendor_id,
        agreed_cost,
        payment_status,
        notes,
        created_at,
        vendor:vendors!vendor_id (
          id,
          name,
          company,
          contact_person,
          phone,
          email,
          category,
          status
        )
      `)
      .eq("client_service_id", clientServiceId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching service vendors:", error);
      return { data: [], error: error.message };
    }

    const rows = data || [];
    const assignmentIds = rows.map((r: any) => r.id).filter(Boolean);
    const paidByAssignment: Record<string, number> = {};

    if (assignmentIds.length > 0) {
      const { data: vPayments } = await supabase
        .from("vendor_payments")
        .select("service_vendor_id, amount, payment_status")
        .in("service_vendor_id", assignmentIds);

      for (const p of vPayments || []) {
        if (p.payment_status === "Reversed") continue;
        paidByAssignment[p.service_vendor_id] =
          (paidByAssignment[p.service_vendor_id] || 0) + Number(p.amount || 0);
      }
    }

    return {
      data: rows.map((r: any) => ({
        ...r,
        paid_amount: paidByAssignment[r.id] || 0,
      })),
      error: null,
    };
  } catch (err: any) {
    return { data: [], error: err.message || "Failed to load vendor assignments." };
  }
}

/**
 * Assign a vendor to a client service.
 * Enforces role-based ownership: Admin has full access; Employee can only assign
 * if they are the assigned salesperson or creator of the client.
 * Also prevents duplicate assignment of the same vendor to the same service.
 */
export async function assignVendorToClientServiceAction(
  prevState: VendorAssignmentActionState | null,
  formData: FormData
): Promise<VendorAssignmentActionState> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required to assign vendors." };

  const clientServiceId = formData.get("client_service_id") as string;
  const vendorId = formData.get("vendor_id") as string;
  const agreedCostRaw = formData.get("agreed_cost") as string;
  const paymentStatus = (formData.get("payment_status") as string) || "Pending";
  const notes = (formData.get("notes") as string)?.trim() || null;

  if (!clientServiceId || !vendorId) {
    return { error: "Client service and vendor are required." };
  }

  const agreedCost = parseFloat(agreedCostRaw);
  if (isNaN(agreedCost) || agreedCost < 0) {
    return { error: "Please enter a valid non-negative agreed cost (₹)." };
  }

  // 1. Verify access permissions on client_service
  const { data: serviceRecord, error: srvErr } = await supabase
    .from("client_services")
    .select(`
      id,
      client_id,
      client:clients!client_id (
        id,
        assigned_salesperson,
        created_by
      )
    `)
    .eq("id", clientServiceId)
    .single();

  if (srvErr || !serviceRecord) {
    return { error: "Service record not found." };
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isAdmin = currentProfile?.role?.toLowerCase() === "admin";
  const client = Array.isArray(serviceRecord.client) ? serviceRecord.client[0] : serviceRecord.client;
  const isAuthorized = isAdmin || (client && (client.assigned_salesperson === user.id || client.created_by === user.id));

  if (!isAuthorized) {
    return { error: "Unauthorized: You can only assign vendors to services of your assigned clients." };
  }

  // 2. Prevent duplicate vendor assignment for the same service
  const { data: existingAssignment } = await supabase
    .from("service_vendors")
    .select("id")
    .eq("client_service_id", clientServiceId)
    .eq("vendor_id", vendorId)
    .limit(1);

  if (existingAssignment && existingAssignment.length > 0) {
    return { error: "This vendor is already assigned to this service." };
  }

  // 3. Insert assignment
  const { data, error } = await supabase
    .from("service_vendors")
    .insert({
      client_service_id: clientServiceId,
      vendor_id: vendorId,
      agreed_cost: agreedCost,
      payment_status: paymentStatus,
      notes,
    })
    .select(`
      id,
      client_service_id,
      vendor_id,
      agreed_cost,
      payment_status,
      notes,
      created_at,
      vendor:vendors!vendor_id (
        id,
        name,
        company,
        contact_person,
        phone,
        email,
        category,
        status
      )
    `)
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/clients/${serviceRecord.client_id}`);
  revalidatePath("/vendors");
  return { success: true, assignment: data };
}

/**
 * Update an existing vendor assignment (agreed cost, payment status, notes)
 */
export async function updateVendorAssignmentAction(
  prevState: VendorAssignmentActionState | null,
  formData: FormData
): Promise<VendorAssignmentActionState> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  const assignmentId = formData.get("assignment_id") as string;
  const newVendorId = (formData.get("vendor_id") as string)?.trim() || null;
  const agreedCostRaw = formData.get("agreed_cost") as string;
  const paymentStatus = (formData.get("payment_status") as string) || "Pending";
  const notes = (formData.get("notes") as string)?.trim() || null;

  if (!assignmentId) {
    return { error: "Assignment ID is required." };
  }

  const agreedCost = parseFloat(agreedCostRaw);
  if (isNaN(agreedCost) || agreedCost < 0) {
    return { error: "Please enter a valid non-negative agreed cost." };
  }

  // Authorization check
  const { data: existing, error: fetchErr } = await supabase
    .from("service_vendors")
    .select(`
      id,
      client_service:client_services!client_service_id (
        id,
        client_id,
        client:clients!client_id (
          id,
          assigned_salesperson,
          created_by
        )
      )
    `)
    .eq("id", assignmentId)
    .single();

  if (fetchErr || !existing) {
    return { error: "Assignment not found." };
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isAdmin = currentProfile?.role?.toLowerCase() === "admin";
  const clientService: any = existing.client_service;
  const client = Array.isArray(clientService?.client) ? clientService.client[0] : clientService?.client;
  const isAuthorized = isAdmin || (client && (client.assigned_salesperson === user.id || client.created_by === user.id));

  if (!isAuthorized) {
    return { error: "Unauthorized: You can only edit assignments for your assigned clients." };
  }

  const updatePayload: Record<string, any> = {
    agreed_cost: agreedCost,
    payment_status: paymentStatus,
    notes,
  };
  if (newVendorId) {
    updatePayload.vendor_id = newVendorId;
  }

  const { data, error } = await supabase
    .from("service_vendors")
    .update(updatePayload)
    .eq("id", assignmentId)
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  if (clientService?.client_id) {
    revalidatePath(`/clients/${clientService.client_id}`);
  }
  revalidatePath("/vendors");
  return { success: true, assignment: data };
}

/**
 * Delete a vendor assignment from a service without deleting the vendor or service.
 */
export async function removeVendorAssignmentAction(assignmentId: string): Promise<VendorAssignmentActionState> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  const { data: existing, error: fetchErr } = await supabase
    .from("service_vendors")
    .select(`
      id,
      client_service:client_services!client_service_id (
        id,
        client_id,
        client:clients!client_id (
          id,
          assigned_salesperson,
          created_by
        )
      )
    `)
    .eq("id", assignmentId)
    .single();

  if (fetchErr || !existing) {
    return { error: "Assignment not found." };
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const isAdmin = currentProfile?.role?.toLowerCase() === "admin";
  const clientService: any = existing.client_service;
  const client = Array.isArray(clientService?.client) ? clientService.client[0] : clientService?.client;
  const isAuthorized = isAdmin || (client && (client.assigned_salesperson === user.id || client.created_by === user.id));

  if (!isAuthorized) {
    return { error: "Unauthorized: You cannot remove vendor assignments from this client." };
  }

  const { error } = await supabase
    .from("service_vendors")
    .delete()
    .eq("id", assignmentId);

  if (error) {
    return { error: error.message };
  }

  if (clientService?.client_id) {
    revalidatePath(`/clients/${clientService.client_id}`);
  }
  revalidatePath("/vendors");
  return { success: true };
}

export interface VendorPaymentRecord {
  id: string;
  service_vendor_id: string;
  vendor_id: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  reference_number: string | null;
  receipt_url: string | null;
  notes: string | null;
  payment_status: "Recorded" | "Reversed";
  created_by: string | null;
  created_at: string;
}

export async function fetchVendorPaymentsAction(vendorId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendor_payments")
    .select("*")
    .eq("vendor_id", vendorId)
    .order("payment_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message, payments: [] as VendorPaymentRecord[] };
  }

  return { payments: (data || []) as VendorPaymentRecord[] };
}

export async function recordVendorPaymentAction(input: {
  serviceVendorId: string;
  vendorId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber?: string;
  receiptUrl?: string;
  notes?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Payment amount must be greater than zero." };
  }

  const { data: assignment, error: assignmentError } = await supabase
    .from("service_vendors")
    .select("id, vendor_id, client_service_id, agreed_cost")
    .eq("id", input.serviceVendorId)
    .single();

  if (assignmentError || !assignment) {
    return { error: "Vendor assignment not found." };
  }

  const agreedCost = Number(assignment.agreed_cost || 0);
  const { data: existingPayments } = await supabase
    .from("vendor_payments")
    .select("amount, payment_status")
    .eq("service_vendor_id", input.serviceVendorId);

  const validPaid = (existingPayments || [])
    .filter((p) => p.payment_status !== "Reversed")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  if (validPaid + amount > agreedCost + 0.01) {
    return {
      error: `Payment exceeds remaining payable (₹${Math.max(0, agreedCost - validPaid).toLocaleString("en-IN")}).`,
    };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("vendor_payments")
    .insert({
      service_vendor_id: input.serviceVendorId,
      vendor_id: input.vendorId,
      amount,
      payment_date: input.paymentDate,
      payment_method: input.paymentMethod,
      reference_number: input.referenceNumber?.trim() || null,
      receipt_url: input.receiptUrl?.trim() || null,
      notes: input.notes?.trim() || null,
      payment_status: "Recorded",
      created_by: user.id,
    })
    .select()
    .single();

  if (insertError) {
    return { error: insertError.message };
  }

  const newPaid = validPaid + amount;
  const newStatus =
    agreedCost > 0 && newPaid >= agreedCost - 0.01
      ? "Paid"
      : newPaid > 0
        ? "Partially Paid"
        : "Pending";

  await supabase
    .from("service_vendors")
    .update({
      payment_status: newStatus,
    })
    .eq("id", input.serviceVendorId);

  revalidatePath("/vendors");
  revalidatePath(`/vendors/${input.vendorId}`);
  return { success: true, payment: inserted };
}

export async function reverseVendorPaymentAction(
  paymentId: string,
  vendorId: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data: payment, error: fetchError } = await supabase
    .from("vendor_payments")
    .select("id, service_vendor_id, payment_status")
    .eq("id", paymentId)
    .single();

  if (fetchError || !payment) {
    return { error: "Payment record not found." };
  }

  if (payment.payment_status === "Reversed") {
    return { error: "Payment is already reversed." };
  }

  const { error: updateError } = await supabase
    .from("vendor_payments")
    .update({ payment_status: "Reversed" })
    .eq("id", paymentId);

  if (updateError) {
    return { error: updateError.message };
  }

  const { data: assignment } = await supabase
    .from("service_vendors")
    .select("agreed_cost")
    .eq("id", payment.service_vendor_id)
    .single();

  const { data: remainingPayments } = await supabase
    .from("vendor_payments")
    .select("amount, payment_status")
    .eq("service_vendor_id", payment.service_vendor_id);

  const newPaid = (remainingPayments || [])
    .filter((p) => p.payment_status !== "Reversed")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const agreedCost = Number(assignment?.agreed_cost || 0);
  const newStatus =
    agreedCost > 0 && newPaid >= agreedCost - 0.01
      ? "Paid"
      : newPaid > 0
        ? "Partially Paid"
        : "Pending";

  await supabase
    .from("service_vendors")
    .update({
      payment_status: newStatus,
    })
    .eq("id", payment.service_vendor_id);

  revalidatePath("/vendors");
  revalidatePath(`/vendors/${vendorId}`);
  return { success: true };
}


