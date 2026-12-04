"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface IncentiveRatesConfig {
  byServiceId: Record<string, number>;
  byEmployeeId: Record<string, number>;
}

const INCENTIVES_SETTINGS_ID = "sales_incentives_config";

function getServiceRoleClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (supabaseUrl && serviceKey && !serviceKey.includes("placeholder")) {
    return createSupabaseClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return null;
}

export async function fetchIncentiveRatesMapAction(): Promise<IncentiveRatesConfig> {
  if (!isSupabaseConfigured()) {
    return { byServiceId: {}, byEmployeeId: {} };
  }

  try {
    const db = getServiceRoleClient() || (await createClient());
    const { data, error } = await db
      .from("crm_settings")
      .select("terms_conditions")
      .eq("id", INCENTIVES_SETTINGS_ID)
      .maybeSingle();

    if (error || !data?.terms_conditions) {
      return { byServiceId: {}, byEmployeeId: {} };
    }

    const parsed = JSON.parse(data.terms_conditions);
    return {
      byServiceId: parsed?.byServiceId && typeof parsed.byServiceId === "object" ? parsed.byServiceId : {},
      byEmployeeId: parsed?.byEmployeeId && typeof parsed.byEmployeeId === "object" ? parsed.byEmployeeId : {},
    };
  } catch {
    return { byServiceId: {}, byEmployeeId: {} };
  }
}

export async function updateSalespersonIncentiveAction(input: {
  employeeId: string;
  serviceId?: string;
  incentivePct: number;
}): Promise<{ success?: boolean; error?: string; incentivePct?: number }> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured." };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Authentication required." };
    }

    const { data: userProfile } = await supabase
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", user.id)
      .single();

    const isAdmin =
      userProfile?.role === "admin" ||
      userProfile?.role === "administrator" ||
      userProfile?.email?.toLowerCase().includes("admin") ||
      userProfile?.email?.toLowerCase() === "brand360s.developer2@gmail.com" ||
      userProfile?.full_name?.toLowerCase() === "ceo";

    if (!isAdmin) {
      return { error: "Only the CEO can edit sales incentive percentages." };
    }

    const cleanPct = Math.max(0, Math.min(100, Number(input.incentivePct) || 0));
    const roundedPct = Math.round(cleanPct * 100) / 100;

    const current = await fetchIncentiveRatesMapAction();
    if (input.serviceId) {
      current.byServiceId[input.serviceId] = roundedPct;
    } else if (input.employeeId) {
      current.byEmployeeId[input.employeeId] = roundedPct;
    }

    const db = getServiceRoleClient() || supabase;
    const { error: upsertError } = await db.from("crm_settings").upsert(
      {
        id: INCENTIVES_SETTINGS_ID,
        company_name: "BRAND 360s Incentives",
        terms_conditions: JSON.stringify(current),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (upsertError) {
      return { error: upsertError.message || "Failed to save incentive rate." };
    }

    revalidatePath("/dashboard");
    revalidatePath("/sales-incentives");
    revalidatePath("/employees");
    if (input.employeeId) {
      revalidatePath(`/employees/${input.employeeId}`);
    }

    return { success: true, incentivePct: roundedPct };
  } catch (err: any) {
    return { error: err?.message || "Failed to update incentive." };
  }
}
