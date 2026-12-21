import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BUCKET = "forcoffee-studio-media";
const OBJECT_PATH = "for-coffee/passport-fixed-template-v3.png";
const SOURCE_URL = "https://d2jqrm6oza8nb6.cloudfront.net/datasets/b5c0fe89-3d15-4f95-9089-dcd8cfc53a3b.png?_jwt=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJrZXlIYXNoIjoiMjk2NDAzOTk3OTRhZmM0NSIsImJ1Y2tldCI6InJ1bndheS1kYXRhc2V0cyIsInN0YWdlIjoicHJvZCIsImV4cCI6MTc5NzkyMTE3N30.4kolMYHc1t7nMijaLy9fDmS154ihAxW89RKSoIzOeM8";

const config = () => {
  const url = process.env.STUDIO_SYNC_SUPABASE_URL;
  const key = process.env.STUDIO_SYNC_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Sabit etiket şablonu depolama bağlantısı yapılandırılmamış.");
  return { url: url.replace(/\/$/, ""), key };
};
const authHeaders = (key: string, extra: Record<string, string> = {}) => ({
  apikey: key, Authorization: `Bearer ${key}`, ...extra,
});
const response = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store, max-age=0" } });

export async function GET() {
  try {
    const { url, key } = config();
    const objectUrl = `${url}/storage/v1/object/${BUCKET}/${OBJECT_PATH.split("/").map(encodeURIComponent).join("/")}`;
    const exists = await fetch(objectUrl, { method: "HEAD", headers: authHeaders(key), cache: "no-store" });

    if (!exists.ok && exists.status !== 404) {
      throw new Error(`Sabit şablon deposu kontrol edilemedi (${exists.status}).`);
    }
    if (!exists.ok) {
      const source = await fetch(SOURCE_URL, { cache: "no-store" });
      if (!source.ok) throw new Error("Sabit şablon ilk kurulum için alınamadı.");
      const bytes = await source.arrayBuffer();
      const upload = await fetch(objectUrl, {
        method: "POST",
        headers: authHeaders(key, { "Content-Type": "image/png", "x-upsert": "true" }),
        body: bytes,
        cache: "no-store",
      });
      if (!upload.ok) throw new Error("Sabit şablon kalıcı depoya kaydedilemedi.");
    }

    const signed = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${OBJECT_PATH.split("/").map(encodeURIComponent).join("/")}`, {
      method: "POST",
      headers: authHeaders(key, { "Content-Type": "application/json" }),
      body: JSON.stringify({ expiresIn: 3600 }),
      cache: "no-store",
    });
    if (!signed.ok) throw new Error("Sabit şablon görüntüleme bağlantısı oluşturulamadı.");
    const data = await signed.json();
    const path = data.signedURL || data.signedUrl;
    const imageUrl = path?.startsWith("http") ? path : `${url}/storage/v1${path}`;
    return response({ ok: true, url: imageUrl });
  } catch (error) {
    return response({ error: error instanceof Error ? error.message : "Sabit şablon yüklenemedi." }, 503);
  }
}
