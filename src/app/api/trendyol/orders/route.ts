import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const url = new URL(request.url);
    const page = Math.max(0, Math.min(49, Number(url.searchParams.get("page") || 0)));
    const size = Math.max(1, Math.min(200, Number(url.searchParams.get("size") || 50)));
    const status = url.searchParams.get("status") || "Created";
    const allowed = ["Created","Picking","Invoiced","Shipped","Cancelled","Delivered","UnDelivered","Returned","AtCollectionPoint","UnPacked","UnSupplied","Awaiting","Verified"];
    if (!allowed.includes(status)) return NextResponse.json({ error: "Geçersiz sipariş durumu." }, { status: 400 });
    const params = new URLSearchParams({ page: String(page), size: String(size), status, orderByField: "PackageLastModifiedDate", orderByDirection: "DESC" });
    const data = await trendyolRequest(`/integration/order/sellers/${encodeURIComponent(supplierId)}/v2/orders?${params}`);
    return NextResponse.json(data);
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
