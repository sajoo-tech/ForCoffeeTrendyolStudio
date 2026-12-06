import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID } from "node:crypto";
import { credentials, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
function sign(value: string) {
  const secret = process.env.TRENDYOL_API_SECRET;
  if (!secret) throw new Error("İmza anahtarı eksik.");
  return createHmac("sha256", secret).update(value).digest("base64url");
}
export async function POST(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const body = await request.json();
    const item = body.item;
    if (!item || !Number.isFinite(Number(item.contentId))) return NextResponse.json({ error: "Geçerli Trendyol contentId gerekli." }, { status: 400 });
    const allowed = ["title", "description", "images", "attributes"];
    const clean: Record<string, any> = { contentId: Number(item.contentId) };
    for (const key of allowed) if (Object.prototype.hasOwnProperty.call(item, key)) clean[key] = item[key];
    if (Object.keys(clean).length === 1) return NextResponse.json({ error: "İçerik değişikliği bulunamadı." }, { status: 400 });
    if (clean.title !== undefined && (typeof clean.title !== "string" || !clean.title.trim() || clean.title.length > 100)) return NextResponse.json({ error: "Ürün başlığı 1–100 karakter olmalı." }, { status: 400 });
    if (clean.description !== undefined && typeof clean.description !== "string") return NextResponse.json({ error: "Açıklama metin olmalı." }, { status: 400 });
    if (clean.images !== undefined) {
      if (!Array.isArray(clean.images) || clean.images.length > 8 || clean.images.some((x: any) => typeof x?.url !== "string" || !/^https:\/\//i.test(x.url))) return NextResponse.json({ error: "Görseller en fazla 8 adet, HTTPS URL olmalı." }, { status: 400 });
    }
    if (clean.attributes !== undefined && (!Array.isArray(clean.attributes) || clean.attributes.some((x: any) => !Number.isInteger(Number(x.attributeId)) || (x.attributeValueId == null && typeof x.customAttributeValue !== "string")))) return NextResponse.json({ error: "Özellikler geçerli attributeId ve attributeValueId/customAttributeValue içermeli." }, { status: 400 });
    const payload = { id: randomUUID(), supplierId, item: clean, exp: Date.now() + 10 * 60 * 1000 };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    return NextResponse.json({ previewId: payload.id, token: encoded + "." + sign(encoded), expiresAt: new Date(payload.exp).toISOString(), item: clean, warning: "Henüz Trendyol'a veri gönderilmedi. Onayınız bekleniyor." });
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
