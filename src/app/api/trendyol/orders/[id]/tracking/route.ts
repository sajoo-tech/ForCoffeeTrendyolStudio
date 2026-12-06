import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";

// Official Trendyol Update Tracking Number endpoint.
// Requires Picking package status and storeFrontCode header.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supplierId } = credentials();
    const { id } = await params;
    if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Geçersiz sipariş paket numarası." }, { status: 400 });
    const body = await req.json();
    if (body.confirm !== true) return NextResponse.json({ error: "Takip bilgisini göndermek için açık onay gerekli." }, { status: 400 });
    const cargoSenderNumber = String(body.cargoSenderNumber || "").trim();
    const providerCode = String(body.providerCode || "").trim();
    const storeFrontCode = String(body.storeFrontCode || "").trim();
    if (!cargoSenderNumber || cargoSenderNumber.length > 100) return NextResponse.json({ error: "Geçerli kargo takip numarası gerekli." }, { status: 400 });
    if (!providerCode || providerCode.length > 40) return NextResponse.json({ error: "Kargo sağlayıcı kodu gerekli." }, { status: 400 });
    if (!storeFrontCode || storeFrontCode.length > 20) return NextResponse.json({ error: "Trendyol mağaza bölge kodu (storeFrontCode) gerekli." }, { status: 400 });
    const result = await trendyolRequest(
      "/integration/order/sellers/" + encodeURIComponent(supplierId) + "/shipment-packages/" + encodeURIComponent(id) + "/tracking-details",
      { method: "PUT", headers: { storeFrontCode }, body: JSON.stringify({ cargoSenderNumber, providerCode }) }
    );
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    const e = safeError(error);
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
}