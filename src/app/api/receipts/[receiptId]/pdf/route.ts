import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchPaymentReceiptDetailsAction } from "@/app/actions/receipts";
import { fetchCrmSettingsAction } from "@/app/actions/settings";
import { buildReceiptPdfDocumentHtml } from "@/lib/pdf/receipt-html-template";
import { generatePdfBufferFromHtml } from "@/lib/pdf/chromium-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ receiptId: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { receiptId } = await params;
    if (!receiptId) {
      return NextResponse.json({ error: "Receipt ID is required." }, { status: 400 });
    }

    const [receiptRes, settings] = await Promise.all([
      fetchPaymentReceiptDetailsAction(receiptId),
      fetchCrmSettingsAction(),
    ]);

    if (!receiptRes?.success || !receiptRes?.receipt) {
      return NextResponse.json(
        { error: receiptRes?.error || "Payment receipt not found." },
        { status: 404 }
      );
    }

    const receipt = receiptRes.receipt;
    const html = buildReceiptPdfDocumentHtml(receipt, settings);
    const pdfBuffer = await generatePdfBufferFromHtml(html);

    const recNum = String(receipt.receiptNumber || "Payment-Receipt")
      .replace(/[^a-zA-Z0-9._-]/g, "_");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${recNum}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    console.error("[GET /api/receipts/[receiptId]/pdf] Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to generate payment receipt PDF." },
      { status: 500 }
    );
  }
}
