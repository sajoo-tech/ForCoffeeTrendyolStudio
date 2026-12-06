import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const url = new URL(request.url);
    const page = Math.max(0, Math.min(49, Number(url.searchParams.get("page") || 0)));
    const size = Math.max(1, Math.min(200, Number(url.searchParams.get("size") || 50)));
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const data = await trendyolRequest(`/integration/product/sellers/${encodeURIComponent(supplierId)}/products/approved/inventory-and-price?${params}`);
    return NextResponse.json(data);
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
