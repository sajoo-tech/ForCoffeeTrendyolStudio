import { NextRequest, NextResponse } from "next/server";
import { getAdminCookieName } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (process.env.NODE_ENV === "production" && (!origin || origin !== request.nextUrl.origin || (fetchSite && fetchSite !== "same-origin"))) {
    const denied = NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
    denied.headers.set("Cache-Control", "no-store, max-age=0");
    return denied;
  }

  const response = NextResponse.json({ ok: true });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.cookies.set({
    name: getAdminCookieName(),
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}
