import { NextRequest, NextResponse } from "next/server";
import { credentials, trendyolRequest, safeError } from "@/lib/trendyol";

export const dynamic = "force-dynamic";
type AnyRecord = Record<string, any>;

function normalizeApprovedProducts(payload: AnyRecord) {
  const contents: AnyRecord[] = Array.isArray(payload?.content) ? payload.content : [];
  return contents.flatMap((product) => {
    const variants: AnyRecord[] = Array.isArray(product?.variants) ? product.variants : [];
    return variants.map((variant) => ({
      contentId: product.contentId ?? product.productContentId ?? null,
      contentAttributes: Array.isArray(product.attributes) ? product.attributes : [],
      variantId: variant.variantId ?? null,
      productMainId: product.productMainId ?? null,
      title: product.title ?? product.name ?? "Ürün adı bulunamadı",
      brand: typeof product.brand === "string" ? product.brand : product.brand?.name ?? null,
      category: typeof product.category === "string" ? product.category : product.category?.name ?? null,
      barcode: variant.barcode ?? product.barcode ?? null,
      stockCode: variant.stockCode ?? product.stockCode ?? null,
      quantity: variant.stock?.quantity ?? variant.quantity ?? null,
      salePrice: variant.price?.salePrice ?? variant.salePrice ?? null,
      listPrice: variant.price?.listPrice ?? variant.listPrice ?? null,
      customerPrice: variant.price?.priceSeenByCustomer ?? null,
      currency: variant.price?.currency ?? "TRY",
      vatRate: variant.vatRate ?? product.vatRate ?? null,
      onSale: variant.onSale ?? false,
      archived: variant.archived ?? false,
      locked: variant.locked ?? false,
      description: product.description ?? null,
      images: Array.isArray(product.images) ? product.images : [],
      productUrl: variant.productUrl ?? null,
      attributes: [
        ...(Array.isArray(product.attributes) ? product.attributes : []),
        ...(Array.isArray(variant.attributes) ? variant.attributes : []),
      ],
      lastModifiedDate: variant.sellerModifiedDate ?? product.lastModifiedDate ?? null,
    }));
  });
}

function groupProducts(variants: AnyRecord[]) {
  const groups = new Map<string, AnyRecord>();
  for (const variant of variants) {
    const title = String(variant.title || "Ürün adı bulunamadı").trim();
    const key = String(variant.productMainId ?? variant.contentId ?? title.toLocaleLowerCase("tr-TR"));
    if (!groups.has(key)) {
      groups.set(key, {
        groupId: key,
        title,
        brand: variant.brand,
        category: variant.category,
        images: variant.images,
        description: variant.description,
        contentId: variant.contentId,
        contentAttributes: variant.contentAttributes,
        variants: [],
      });
    }
    groups.get(key)!.variants.push(variant);
  }
  return Array.from(groups.values()).map((group) => ({
    ...group,
    variantCount: group.variants.length,
    totalStock: group.variants.reduce((sum: number, v: AnyRecord) => sum + (Number(v.quantity) || 0), 0),
    minPrice: group.variants.reduce((min: number, v: AnyRecord) => Number.isFinite(Number(v.salePrice)) && Number(v.salePrice) > 0 ? Math.min(min, Number(v.salePrice)) : min, Infinity),
    maxPrice: group.variants.reduce((max: number, v: AnyRecord) => Number.isFinite(Number(v.salePrice)) ? Math.max(max, Number(v.salePrice)) : max, 0),
  })).map((group) => ({
    ...group,
    minPrice: Number.isFinite(group.minPrice) ? group.minPrice : null,
    maxPrice: group.maxPrice || null,
  }));
}

export async function GET(request: NextRequest) {
  try {
    const { supplierId } = credentials();
    const url = new URL(request.url);
    const page = Math.max(0, Math.min(99, Number(url.searchParams.get("page") || 0)));
    const size = Math.max(1, Math.min(100, Number(url.searchParams.get("size") || 50)));
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    const data = await trendyolRequest(
      `/integration/product/sellers/${encodeURIComponent(supplierId)}/products/approved?${params}`
    );
    const variants = normalizeApprovedProducts(data);
    const products = groupProducts(variants);
    return NextResponse.json({
      content: products,
      totalElements: Number(data?.totalElements ?? products.length),
      totalVariants: variants.length,
      totalPages: Number(data?.totalPages ?? 1),
      page,
      size,
      source: "approved-products-v2-grouped",
    });
  } catch (error) {
    const e = safeError(error);
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
}
