import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";

export const dynamic = "force-dynamic";

// Trendyol allows seller-driven package status updates only for Picking and Invoiced.
// This first operational action intentionally exposes Picking only.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supplierId } = credentials();
    const { id } = await params;
    if (!/^\\d+$/.test(id)) {
      return NextResponse.json({ error: "Geçersiz sipariş paket numarası." }, { status: 400 });
    }
    const body = await req.json();
    if (body.confirm !== true || body.status !== "Picking") {
      return NextResponse.json({ error: "Paketin işleme alındığını bildirmek için açık onay gerekli." }, { status: 400 });
    }
    if (!Array.isArray(body.lines) || body.lines.length === 0) {
      return NextResponse.json({ error: "Sipariş kalemleri bulunamadı; paket güncellenmedi." }, { status: 400 });
    }
    const lines = body.lines.map((line: any) => ({
      lineId: Number(line.lineId),
      quantity: Number(line.quantity),
    }));
    if (lines.some((line: any) => !Number.isSafeInteger(line.lineId) || line.lineId <= 0 || !Number.isInteger(line.quantity) || line.quantity <= 0)) {
      return NextResponse.json({ error: "Sipariş kalem kimliği veya miktarı geçersiz." }, { status: 400 });
    }
    const result = await trendyolRequest(
      "/integration/order/sellers/" + encodeURIComponent(supplierId) + "/shipment-packages/" + encodeURIComponent(id),
      { method: "PUT", body: JSON.stringify({ lines, params: {}, status: "Picking" }) }
    );
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    const e = safeError(error);
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
}
