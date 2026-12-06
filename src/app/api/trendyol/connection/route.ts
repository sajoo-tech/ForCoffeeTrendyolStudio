import { NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const { supplierId } = credentials();
    const result = await trendyolRequest(`/integration/order/sellers/${encodeURIComponent(supplierId)}/v2/orders?status=Created&page=0&size=1&orderByField=PackageLastModifiedDate&orderByDirection=DESC`);
    return NextResponse.json({ ok: true, status: "connected", supplierId, checkedAt: new Date().toISOString(), sampleCount: Array.isArray(result?.content) ? result.content.length : 0 });
  } catch (error) {
    const e = safeError(error);
    return NextResponse.json({ ok: false, status: "error", message: e.message, checkedAt: new Date().toISOString() }, { status: e.status });
  }
}
