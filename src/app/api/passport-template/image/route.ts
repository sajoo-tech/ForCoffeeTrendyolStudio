import { NextResponse } from "next/server";
import { GET as getPassportTemplate } from "../route";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Same-origin image proxy for the Label Studio canvas and print renderer. */
export async function GET() {
  const result = await getPassportTemplate();
  if (!result.ok) return result;
  const payload = await result.json() as { url?: string };
  if (!payload.url) return NextResponse.json({ error: "Sabit etiket görseli bulunamadı." }, { status: 503 });
  const image = await fetch(payload.url, { cache: "no-store" });
  if (!image.ok || !image.body) return NextResponse.json({ error: "Sabit etiket görseli alınamadı." }, { status: 503 });
  return new NextResponse(image.body, { headers: { "Content-Type": image.headers.get("content-type") || "image/png", "Cache-Control": "private, max-age=300" } });
}
