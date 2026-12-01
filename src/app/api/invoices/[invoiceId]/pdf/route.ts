import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchInvoiceByIdAction } from "@/app/actions/invoices";
import { fetchCrmSettingsAction } from "@/app/actions/settings";
import { buildInvoicePdfDocumentHtml } from "@/lib/pdf/invoice-html-template";
import { generatePdfBufferFromHtml } from "@/lib/pdf/chromium-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { invoiceId } = await params;
    if (!invoiceId) {
      return NextResponse.json({ error: "Invoice ID is required." }, { status: 400 });
    }

    const [invRes, settings] = await Promise.all([
      fetchInvoiceByIdAction(invoiceId),
      fetchCrmSettingsAction(),
    ]);

    if (!invRes?.success || !invRes?.data) {
      return NextResponse.json(
        { error: invRes?.error || "Invoice not found." },
        { status: 404 }
      );
    }

    const invoice = invRes.data;
    const html = buildInvoicePdfDocumentHtml(invoice, settings);
    const pdfBuffer = await generatePdfBufferFromHtml(html);

    const invNum = String(invoice.invoiceNumber || invoice.invoice_number || "Tax-Invoice")
      .replace(/[^a-zA-Z0-9._-]/g, "_");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${invNum}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    console.error("[GET /api/invoices/[invoiceId]/pdf] Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to generate invoice PDF." },
      { status: 500 }
    );
  }
}
