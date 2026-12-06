import "server-only";

const base = "https://apigw.trendyol.com";
export function credentials() {
  const supplierId = process.env.TRENDYOL_SUPPLIER_ID?.trim();
  const apiKey = process.env.TRENDYOL_API_KEY?.trim();
  const apiSecret = process.env.TRENDYOL_API_SECRET?.trim();
  if (!supplierId || !apiKey || !apiSecret) throw new Error("Trendyol kimlik bilgileri eksik. Vercel ortam değişkenlerini kontrol edin.");
  return { supplierId, apiKey, apiSecret };
}
export async function trendyolRequest(path: string, init: RequestInit = {}) {
  const { supplierId, apiKey, apiSecret } = credentials();
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const response = await fetch(`${base}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
      "User-Agent": `${supplierId} - SelfIntegration`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  const text = await response.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: text.slice(0, 500) }; }
  if (!response.ok) {
    const error = new Error(response.status === 401 ? "Trendyol kimlik doğrulaması başarısız (401)." : response.status === 403 ? "Trendyol isteği engelledi (403). User-Agent veya erişim yetkisini kontrol edin." : response.status === 429 ? "Trendyol istek limiti aşıldı (429). Biraz sonra tekrar deneyin." : `Trendyol API hatası: ${response.status}`);
    (error as any).status = response.status;
    (error as any).detail = data;
    throw error;
  }
  return data;
}
export function safeError(error: unknown) {
  const e = error as any;
  return { message: e?.message || "Beklenmeyen bağlantı hatası.", status: e?.status || 500 };
}
