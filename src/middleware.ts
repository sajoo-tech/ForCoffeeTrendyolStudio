import { NextRequest, NextResponse } from "next/server";
import { getAdminCookieName, verifyAdminSession } from "@/lib/admin-session";

const PUBLIC_PATHS = new Set(["/login", "/api/auth/login", "/api/auth/logout"]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const isApi = pathname.startsWith("/api/");
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 16 || !process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET.length < 32) {
    return isApi
      ? NextResponse.json({ error: "Yönetici güvenlik ayarları henüz yapılandırılmadı." }, { status: 503 })
      : NextResponse.redirect(new URL("/login?setup=required", request.url));
  }

  if (isApi && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
      return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
    }
    if (request.headers.get("sec-fetch-site") === "cross-site") {
      return NextResponse.json({ error: "Çapraz site isteğine izin verilmiyor." }, { status: 403 });
    }
  }

  const token = request.cookies.get(getAdminCookieName())?.value;
  const authenticated = await verifyAdminSession(token, process.env.ADMIN_SESSION_SECRET);
  if (authenticated) return NextResponse.next();

  if (isApi) {
    return NextResponse.json({ error: "Oturum gerekli. Lütfen yönetici girişi yapın." }, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
