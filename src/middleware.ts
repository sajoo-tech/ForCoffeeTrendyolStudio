import { NextRequest, NextResponse } from "next/server";
import { getAdminCookieName, verifyAdminSession } from "@/lib/admin-session";

const PUBLIC_PATHS = new Set(["/login", "/api/auth/login", "/api/auth/logout", "/api/passport-template/image"]);

function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return withSecurityHeaders(NextResponse.next());

  const isApi = pathname.startsWith("/api/");
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 16 || !process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET.length < 32) {
    return withSecurityHeaders(isApi
      ? NextResponse.json({ error: "Yönetici güvenlik ayarları henüz yapılandırılmadı." }, { status: 503 })
      : NextResponse.redirect(new URL("/login?setup=required", request.url)));
  }

  if (isApi && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const fetchSite = request.headers.get("sec-fetch-site");
    if (!origin || origin !== request.nextUrl.origin || (fetchSite && fetchSite !== "same-origin")) {
      return withSecurityHeaders(NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 }));
    }
  }

  const token = request.cookies.get(getAdminCookieName())?.value;
  const authenticated = await verifyAdminSession(token, process.env.ADMIN_SESSION_SECRET);
  if (authenticated) return withSecurityHeaders(NextResponse.next());

  if (isApi) {
    return withSecurityHeaders(NextResponse.json({ error: "Oturum gerekli. Lütfen yönetici girişi yapın." }, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    }));
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return withSecurityHeaders(NextResponse.redirect(loginUrl));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
