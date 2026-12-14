import { NextRequest, NextResponse } from "next/server";
import {
  createAdminSession,
  getAdminCookieName,
  getAdminSessionMaxAge,
  verifyAdminPassword,
} from "@/lib/admin-session";

export const dynamic = "force-dynamic";

type Attempt = { count: number; resetAt: number };
const attempts = new Map<string, Attempt>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function noStore(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (process.env.NODE_ENV === "production" && (!origin || origin !== request.nextUrl.origin || (fetchSite && fetchSite !== "same-origin"))) {
    return noStore(NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 }));
  }

  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!password || password.length < 16 || !secret || secret.length < 32) {
    return noStore(NextResponse.json(
      { error: "Güvenlik ayarları eksik. ADMIN_PASSWORD ve en az 32 karakterli ADMIN_SESSION_SECRET tanımlanmalı." },
      { status: 503 },
    ));
  }

  const ip = request.headers.get("x-real-ip")
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
  const now = Date.now();
  if (attempts.size > 5000) {
    for (const [key, value] of attempts) if (value.resetAt <= now) attempts.delete(key);
  }
  const current = attempts.get(ip);
  if (current && current.resetAt > now && current.count >= MAX_ATTEMPTS) {
    const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    const response = noStore(NextResponse.json(
      { error: "Çok fazla başarısız deneme. Bir süre sonra tekrar deneyin." },
      { status: 429 },
    ));
    response.headers.set("Retry-After", String(retryAfter));
    return response;
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return noStore(NextResponse.json({ error: "Geçersiz istek." }, { status: 400 }));
  }
  const supplied = body && typeof body === "object" && "password" in body
    ? (body as { password?: unknown }).password
    : undefined;
  if (typeof supplied !== "string" || supplied.length < 1 || supplied.length > 512) {
    return noStore(NextResponse.json({ error: "Yönetici şifresi gerekli." }, { status: 400 }));
  }

  const valid = await verifyAdminPassword(supplied, password);
  if (!valid) {
    const next: Attempt = current && current.resetAt > now
      ? { count: current.count + 1, resetAt: current.resetAt }
      : { count: 1, resetAt: now + WINDOW_MS };
    attempts.set(ip, next);
    return noStore(NextResponse.json({ error: "Şifre hatalı." }, { status: 401 }));
  }

  attempts.delete(ip);
  const token = await createAdminSession(secret);
  const response = noStore(NextResponse.json({ ok: true }));
  response.cookies.set({
    name: getAdminCookieName(),
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: getAdminSessionMaxAge(),
  });
  return response;
}
