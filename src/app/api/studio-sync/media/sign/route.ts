import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const BUCKET = "forcoffee-studio-media";
const WORKSPACE = "for-coffee";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const id = String(body?.id || "");
    const type = String(body?.type || "");
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id) || !/^image\/(png|jpeg|webp|svg\+xml)$/.test(type)) {
      return NextResponse.json({ error: "Geçersiz görsel bilgisi." }, { status: 400 });
    }
    const url = process.env.STUDIO_SYNC_SUPABASE_URL?.replace(/\/$/, "");
    const key = process.env.STUDIO_SYNC_SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return NextResponse.json({ error: "Ortak görsel deposu yapılandırılmamış." }, { status: 503 });
    const extension = type === "image/jpeg" ? "jpg" : type === "image/svg+xml" ? "svg" : type.split("/")[1];
    const storagePath = WORKSPACE + "/" + id + "." + extension;
    const path = storagePath.split("/").map(encodeURIComponent).join("/");
    const response = await fetch(url + "/storage/v1/object/upload/sign/" + BUCKET + "/" + path, {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", "x-upsert": "true" },
      body: JSON.stringify({ upsert: true }),
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok || typeof result?.token !== "string") {
      return NextResponse.json({ error: "Görsel için güvenli yükleme bağlantısı oluşturulamadı." }, { status: 502 });
    }
    const uploadUrl = url + "/storage/v1/object/upload/sign/" + BUCKET + "/" + path + "?token=" + encodeURIComponent(result.token);
    return NextResponse.json({ ok: true, uploadUrl, storagePath }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Güvenli görsel yükleme bağlantısı oluşturulamadı." }, { status: 503 });
  }
}
