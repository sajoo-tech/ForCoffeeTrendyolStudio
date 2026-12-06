import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
function verify(token: string) {
  const [encoded, signature] = token.split(".");
  const secret = process.env.TRENDYOL_API_SECRET;
  if (!encoded || !signature || !secret) return null;
  const expected = createHmac("sha256", secret).update(encoded).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try { const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")); return data.exp > Date.now() ? data : null; } catch { return null; }
}
export async function POST(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const body = await request.json();
    if (body.confirm !== true) return NextResponse.json({ error: "Açık kullanıcı onayı gerekli." }, { status: 400 });
    const payload = typeof body.token === "string" ? verify(body.token) : null;
    if (!payload || payload.supplierId !== supplierId) return NextResponse.json({ error: "Önizleme geçersiz veya süresi dolmuş. Yeniden hazırlayın." }, { status: 400 });
    const result = await trendyolRequest(`/integration/product/sellers/${encodeURIComponent(supplierId)}/products/content-bulk-update`, { method: "POST", body: JSON.stringify({ items: [payload.item] }) });
    return NextResponse.json({ ok: true, previewId: payload.id, batchRequestId: result?.batchRequestId ?? null, result, message: "İçerik güncelleme isteği Trendyol'a iletildi. Batch sonucu ayrıca takip edilmeli." });
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
