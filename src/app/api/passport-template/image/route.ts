import { NextResponse } from "next/server";
import { GET as getPassportTemplate } from "../route";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Image endpoint used by the Label Studio canvas and print renderer. */
export async function GET() {
  const result = await getPassportTemplate();
  if (!result.ok) return result;
  const payload = await result.json() as { url?: string };
  if (!payload.url) return NextResponse.json({ error: "Sabit etiket görseli bulunamadı." }, { status: 503 });
  return NextResponse.redirect(payload.url, { headers: { "Cache-Control": "private, max-age=300" } });
}
