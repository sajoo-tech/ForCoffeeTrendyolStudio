import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const body = await request.json();
    const title = String(body.title || "").trim();
    const videoUrl = String(body.videoUrl || "").trim();
    const contentId = Number(body.contentId);
    if (!Number.isFinite(contentId) || !title || title.length < 3 || title.length > 50 || !/^https?:\/\//i.test(videoUrl)) return NextResponse.json({ error: "Content ID, 3–50 karakter video başlığı ve geçerli video URL gerekli." }, { status: 400 });
    const payload = { title, videoUrl, productContentIds: String(contentId), ...(body.description ? { description: String(body.description).slice(0,500) } : {}), ...(body.videoContentType ? { videoContentType: body.videoContentType } : {}) };
    const result = await trendyolRequest(`/integration/video/sellers/${encodeURIComponent(supplierId)}/videos`, { method: "POST", body: JSON.stringify(payload) });
    return NextResponse.json({ ok: true, result });
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
