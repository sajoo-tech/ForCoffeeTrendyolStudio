import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
function valid(token: string) {
  const [encoded, signature] = token.split(".");
  const secret = process.env.TRENDYOL_API_SECRET;
  if (!encoded || !signature || !secret) return null;
  const expected = createHmac("sha256", secret).update(encoded).digest();
  let actual: Buffer; try { actual = Buffer.from(signature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try { const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")); return data.exp > Date.now() ? data : null; } catch { return null; }
}
export async function POST(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const body = await request.json();
    if (body.confirm !== true) return NextResponse.json({ error: "Açık kullanıcı onayı gerekli." }, { status: 400 });
    const preview = typeof body.token === "string" ? valid(body.token) : null;
    if (!preview || preview.supplierId !== supplierId) return NextResponse.json({ error: "Önizleme geçersiz veya süresi dolmuş. Yeniden hazırlayın." }, { status: 400 });
    const items = preview.changes.map((c: any) => ({ barcode: c.barcode, ...(c.quantity !== undefined ? { quantity: c.quantity } : {}), ...(c.salePrice !== undefined ? { salePrice: c.salePrice } : {}), ...(c.listPrice !== undefined ? { listPrice: c.listPrice } : {}) }));
    const result = await trendyolRequest(`/integration/inventory/sellers/${encodeURIComponent(supplierId)}/products/price-and-inventory`, { method: "POST", body: JSON.stringify({ items }) });
    return NextResponse.json({ ok: true, previewId: preview.id, result, message: "İşlem Trendyol'a gönderildi. Batch sonucunu takip edin." });
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
