import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WORKSPACE = "for-coffee";
const BUCKET = "forcoffee-studio-media";
const MAX_MEDIA_BYTES = 20 * 1024 * 1024;

function config() {
  const url = process.env.STUDIO_SYNC_SUPABASE_URL;
  const key = process.env.STUDIO_SYNC_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Studio sync storage is not configured.");
  return { url: url.replace(/\/$/, ""), key };
}

function headers(key: string, extra: Record<string, string> = {}) {
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

async function api(path: string, init: RequestInit = {}) {
  const { url, key } = config();
  const response = await fetch(url + path, {
    ...init,
    headers: headers(key, { "Content-Type": "application/json", ...(init.headers as Record<string, string> || {}) }),
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Shared storage request failed (${response.status}): ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

function noStore(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function GET() {
  try {
    const stateRows = await api(`/rest/v1/studio_sync_state?workspace_id=eq.${WORKSPACE}&select=workspace_id,schema_version,state,revision,updated_at`);
    const mediaRows = await api(`/rest/v1/studio_sync_media?workspace_id=eq.${WORKSPACE}&select=media_id,file_name,mime_type,file_size,width,height,storage_path,updated_at&order=file_name.asc`);
    const { url, key } = config();
    const media = await Promise.all((mediaRows || []).map(async (item: any) => {
      const path = String(item.storage_path).split("/").map(encodeURIComponent).join("/");
      const response = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${path}`, {
        method: "POST",
        headers: headers(key, { "Content-Type": "application/json" }),
        body: JSON.stringify({ expiresIn: 3600 }),
        cache: "no-store",
      });
      if (!response.ok) throw new Error("A studio media file could not be signed.");
      const signed = await response.json();
      const signedPath = signed.signedURL || signed.signedUrl;
      return { id: item.media_id, name: item.file_name, type: item.mime_type, size: item.file_size, width: item.width, height: item.height, url: signedPath?.startsWith("http") ? signedPath : `${url}/storage/v1${signedPath}` };
    }));
    return noStore({ ok: true, state: stateRows?.[0] || null, media });
  } catch (error) {
    return noStore({ error: error instanceof Error ? error.message : "Studio sync could not be loaded." }, 503);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return noStore({ error: "Invalid sync payload." }, 400);
    const { url, key } = config();

    let revision: number | undefined;
    if (body.state !== undefined) {
      if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) return noStore({ error: "Invalid studio state." }, 400);
      const current = await api(`/rest/v1/studio_sync_state?workspace_id=eq.${WORKSPACE}&select=revision`);
      revision = Number(current?.[0]?.revision || 0) + 1;
      await api("/rest/v1/studio_sync_state?on_conflict=workspace_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify([{ workspace_id: WORKSPACE, schema_version: 1, state: body.state, revision, updated_at: new Date().toISOString(), updated_by: "trendyol-studio-admin" }]),
      });
    }

    if (Array.isArray(body.media)) {
      const media = body.media;
      if (media.length > 250) return noStore({ error: "Too many media items in one sync." }, 413);
      const ids: string[] = [];
      let totalBytes = 0;
      for (const item of media) {
        if (!item || typeof item.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(item.id)) continue;
        if (typeof item.base64 !== "string" || !/^image\/(png|jpeg|webp|svg\+xml)$/.test(String(item.type))) continue;
        const bytes = Buffer.from(item.base64.replace(/^data:[^,]+,/, ""), "base64");
        if (!bytes.length || bytes.length > MAX_MEDIA_BYTES) continue;
        totalBytes += bytes.length;
        if (totalBytes > 100 * 1024 * 1024) return noStore({ error: "Media sync exceeds the 100 MB request limit." }, 413);
        const extension = item.type === "image/jpeg" ? "jpg" : item.type === "image/svg+xml" ? "svg" : item.type.split("/")[1];
        const storagePath = `${WORKSPACE}/${item.id}.${extension}`;
        const upload = await fetch(`${url}/storage/v1/object/${BUCKET}/${storagePath.split("/").map(encodeURIComponent).join("/")}`, {
          method: "POST",
          headers: headers(key, { "Content-Type": item.type, "x-upsert": "true" }),
          body: bytes,
          cache: "no-store",
        });
        if (!upload.ok) throw new Error("A studio media file could not be uploaded.");
        ids.push(item.id);
        await api("/rest/v1/studio_sync_media?on_conflict=workspace_id,media_id", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify([{
            workspace_id: WORKSPACE, media_id: item.id, file_name: String(item.name || "gorsel").slice(0, 240),
            mime_type: item.type, file_size: bytes.length, width: Number(item.width) || 0,
            height: Number(item.height) || 0, storage_path: storagePath, updated_at: new Date().toISOString(),
          }]),
        });
      }
      const existing = await api(`/rest/v1/studio_sync_media?workspace_id=eq.${WORKSPACE}&select=media_id,storage_path`);
      const removed = (existing || []).filter((x: any) => !ids.includes(x.media_id));
      if (removed.length) {
        const paths = removed.map((x: any) => x.storage_path);
        await fetch(`${url}/storage/v1/object/${BUCKET}`, {
          method: "DELETE", headers: headers(key, { "Content-Type": "application/json" }),
          body: JSON.stringify({ prefixes: paths }), cache: "no-store",
        });
        const filter = removed.map((x: any) => x.media_id).filter((x: string) => /^[a-zA-Z0-9_-]{1,100}$/.test(x));
        if (filter.length) await api(`/rest/v1/studio_sync_media?workspace_id=eq.${WORKSPACE}&media_id=in.(${filter.join(",")})`, { method: "DELETE" });
      }
    }
    return noStore({ ok: true, revision: revision ?? null, savedAt: new Date().toISOString() });
  } catch (error) {
    return noStore({ error: error instanceof Error ? error.message : "Studio sync could not be saved." }, 503);
  }
}
