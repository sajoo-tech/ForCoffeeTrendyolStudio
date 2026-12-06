import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const url = new URL(request.url);
    const barcodes = new Set((url.searchParams.get("barcodes") || "").split(",").map(v => v.trim()).filter(Boolean));
    if (!barcodes.size) return NextResponse.json({ error: "Barkod listesi gerekli." }, { status: 400 });
    const endDate = Date.now();
    const startDate = endDate - 30 * 24 * 60 * 60 * 1000;
    const totals = new Map<string, { quantity: number; revenue: number; orderCount: number }>();
    let scanned = 0;
    for (let page = 0; page < 5; page++) {
      const params = new URLSearchParams({ page: String(page), size: "200", status: "Delivered", startDate: String(startDate), endDate: String(endDate), orderByField: "PackageLastModifiedDate", orderByDirection: "DESC" });
      const data = await trendyolRequest(`/integration/order/sellers/${encodeURIComponent(supplierId)}/v2/orders?${params}`);
      const packages = Array.isArray(data?.content) ? data.content : [];
      scanned += packages.length;
      for (const pkg of packages) {
        for (const line of (pkg.lines || pkg.orderLines || [])) {
          const barcode = String(line.barcode || "");
          if (!barcodes.has(barcode)) continue;
          const current = totals.get(barcode) || { quantity: 0, revenue: 0, orderCount: 0 };
          const qty = Number(line.quantity || 0);
          current.quantity += qty;
          current.revenue += Number(line.amount ?? line.price ?? line.linePrice ?? 0) * qty;
          current.orderCount += 1;
          totals.set(barcode, current);
        }
      }
      if (packages.length < 200 || (data.totalPages && page + 1 >= data.totalPages)) break;
    }
    return NextResponse.json({ days: 30, status: "Delivered", scannedPackages: scanned, truncated: scanned === 1000, byBarcode: Object.fromEntries(totals), note: "Yalnızca Trendyol'dan Delivered durumunda dönen ve taranan sipariş paketleri dahil edilmiştir." });
  } catch (error) { const e = safeError(error); return NextResponse.json({ error: e.message }, { status: e.status }); }
}
