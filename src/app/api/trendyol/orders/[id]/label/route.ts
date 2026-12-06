import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";

// Common label is supported for Trendyol-paid TEX and Aras shipments only.
// The returned label format is ZPL (not PDF).
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supplierId } = credentials();
    const { id } = await params;
    if (!/^\\d+$/.test(id)) return NextResponse.json({ error: "Geçersiz sipariş paket numarası." }, { status: 400 });
    const body = await req.json();
    if (body.confirm !== true) return NextResponse.json({ error: "Etiket talebi için açık onay gerekli." }, { status: 400 });
    const cargoTrackingNumber = String(body.cargoTrackingNumber || "").trim();
    const carrier = String(body.carrier || "").trim().toLowerCase();
    if (!cargoTrackingNumber || cargoTrackingNumber.length > 100) return NextResponse.json({ error: "Siparişin cargoTrackingNumber bilgisi gerekli." }, { status: 400 });
    if (!["tex", "aras", "aras kargo", "aras kargo (trendyol)"].some(x => carrier.includes(x))) {
      return NextResponse.json({ error: "Ortak etiket yalnızca TEX veya Aras Kargo taşıyıcısı için desteklenir." }, { status: 400 });
    }
    const path = "/integration/sellers/" + encodeURIComponent(supplierId) + "/common-label/" + encodeURIComponent(cargoTrackingNumber);
    const createResult = await trendyolRequest(path, {
      method: "POST",
      body: JSON.stringify({ format: "ZPL", ...(Number.isInteger(body.boxQuantity) && body.boxQuantity > 0 ? { boxQuantity: body.boxQuantity } : {}) })
    });
    // Trendyol may finish label generation asynchronously; an empty GET is reported as pending.
    try {
      const labelResult = await trendyolRequest(path, { method: "GET" });
      const labels = Array.isArray(labelResult?.data) ? labelResult.data.filter((x: any) => x?.format === "ZPL" && typeof x?.label === "string") : [];
      return NextResponse.json({ ok: true, created: true, labels, pending: labels.length === 0 });
    } catch {
      return NextResponse.json({ ok: true, created: true, labels: [], pending: true, createResult });
    }
  } catch (error) {
    const e = safeError(error);
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
}
