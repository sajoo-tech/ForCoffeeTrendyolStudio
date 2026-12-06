import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID } from "node:crypto";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
type Change = { barcode: string; quantity?: number; salePrice?: number; listPrice?: number };
function sign(payload: string) { const secret = process.env.TRENDYOL_API_SECRET; if (!secret) throw new Error("İmza anahtarı eksik."); return createHmac("sha256", secret).update(payload).digest("base64url"); }
export async function POST(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const body = await request.json();
    const changes: Change[] = Array.isArray(body.changes) ? body.changes : [];
    if (!changes.length || changes.length > 1000) return NextResponse.json({ error: "1–1000 arası değişiklik gerekli." }, { status: 400 });
    for (const item of changes) {
      if (!item.barcode || (!Number.isFinite(item.quantity) && !Number.isFinite(item.salePrice) && !Number.isFinite(item.listPrice))) return NextResponse.json({ error: "Her satırda barkod ve stok veya satış fiyatı bulunmalı." }, { status: 400 });
      if (item.quantity !== undefined && (!Number.isInteger(item.quantity) || item.quantity < 0)) return NextResponse.json({ error: "Stok tam sayı ve sıfır veya üzeri olmalı." }, { status: 400 });
      if (item.salePrice !== undefined && (!Number.isFinite(item.salePrice) || item.salePrice <= 0)) return NextResponse.json({ error: "Satış fiyatı sıfırdan büyük olmalı." }, { status: 400 });
      if (item.listPrice !== undefined && (!Number.isFinite(item.listPrice) || item.listPrice <= 0)) return NextResponse.json({ error: "Liste fiyatı sıfırdan büyük olmalı." }, { status: 400 });
      if (item.salePrice !== undefined && item.listPrice !== undefined && item.listPrice < item.salePrice) return NextResponse.json({ error: "Liste fiyatı satış fiyatından düşük olamaz." }, { status: 400 });
    }
    const payload = { id: randomUUID(), supplierId, changes, exp: Date.now() + 10 * 60 * 1000 };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const token = `${encoded}.${sign(encoded)}`;
    return NextResponse.json({ previewId: payload.id, token, expiresAt: new Date(payload.exp).toISOString(), count: changes.length, changes, warning: "Bu aşamada Trendyol üzerinde değişiklik yapılmadı." });
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
