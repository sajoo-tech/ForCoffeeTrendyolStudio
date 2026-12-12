"use client";

import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, Boxes, CircleHelp, ClipboardCheck, Package, RefreshCw, ShoppingBag, Truck } from "lucide-react";

type Variant = { barcode?: string; quantity?: number; salePrice?: number };
type Product = { groupId?: string; title?: string; variants?: Variant[]; totalStock?: number };
type Order = { orderNumber?: string; shipmentPackageId?: number; status?: string; packageTotalPrice?: number; orderDate?: number };
type Props = {
  connection: string;
  connected: boolean;
  products: Product[];
  orders: Order[];
  claims: any[];
  questions: any[];
  onNavigate: (tab: string) => void;
};

const money = (value: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(value);
const statusLabels: Record<string, string> = {
  Created: "Yeni", Picking: "Hazırlanıyor", Invoiced: "Faturalandı", Shipped: "Kargoda",
  Delivered: "Teslim edildi", Cancelled: "İptal", UnDelivered: "Teslim edilemedi",
};
const statusLabel = (status: string) => statusLabels[status] || status || "Durum bilinmiyor";

export default function BusinessControlCenter({ connection, connected, products, orders, claims, questions, onNavigate }: Props) {
  const variants = products.flatMap((product) => (product.variants || []).map((variant) => ({ ...variant, productTitle: product.title || "Ürün" })));
  const totalStock = variants.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
  const outOfStock = variants.filter((item) => Number(item.quantity) <= 0).length;
  const lowStock = variants.filter((item) => Number(item.quantity) > 0 && Number(item.quantity) <= 5);
  const revenue = orders.reduce((sum, order) => sum + (Number(order.packageTotalPrice) || 0), 0);
  const waitingOrders = orders.filter((order) => ["Created", "Picking", "Invoiced"].includes(String(order.status))).length;
  const statusCounts = orders.reduce<Record<string, number>>((acc, order) => {
    const key = String(order.status || "Unknown");
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const hasAnyData = products.length > 0 || orders.length > 0 || claims.length > 0 || questions.length > 0;
  const attention = [
    { label: "Yanıt bekleyen müşteri soruları", count: questions.length, tab: "Müşteri Soruları", icon: CircleHelp, hint: "Müşteri memnuniyeti" },
    { label: "İşlem bekleyen iadeler", count: claims.length, tab: "İadeler", icon: ClipboardCheck, hint: "İade operasyonu" },
    { label: "Stokta tükenen varyantlar", count: outOfStock, tab: "Ürünler", icon: Boxes, hint: "Stok riski" },
    { label: "Düşük stoklu varyantlar", count: lowStock.length, tab: "Ürünler", icon: AlertTriangle, hint: "5 adet ve altı" },
  ].filter((item) => item.count > 0);

  return (
    <div className="businessCenter">
      <section className="bcWelcome">
        <div>
          <span className="bcEyebrow">FOR COFFEE · BUSINESS INTELLIGENCE</span>
          <h2>İşletmenin nabzı,<br /><em>tek merkezde.</em></h2>
          <p>Trendyol mağazanızın sipariş, stok ve müşteri operasyonlarını tek ekrandan takip edin.</p>
        </div>
        <div className={connected ? "bcConnection isOnline" : "bcConnection"}>
          <span className="bcPulse" />
          <div><b>{connected ? "Mağaza bağlantısı aktif" : "Bağlantı kontrol edilmeli"}</b><small>{connection}</small></div>
        </div>
      </section>

      <div className="bcSectionHead">
        <div><span>01 / PERFORMANS</span><h3>İşletme özeti</h3></div>
        <small>{hasAnyData ? "Bu oturumda getirilen veriler" : "Henüz veri alınmadı"}</small>
      </div>
      <div className="bcKpis">
        <article className="bcKpi"><span><ShoppingBag size={18} /> Sipariş</span><b>{orders.length}</b><small>Getirilen sipariş paketi</small></article>
        <article className="bcKpi"><span><BarChart3 size={18} /> Sipariş tutarı</span><b>{money(revenue)}</b><small>Getirilen siparişlerin toplamı</small></article>
        <article className="bcKpi"><span><Package size={18} /> Toplam stok</span><b>{products.length ? totalStock.toLocaleString("tr-TR") : "—"}</b><small>{variants.length} varyant üzerinden</small></article>
        <article className="bcKpi"><span><Truck size={18} /> Operasyon bekleyen</span><b>{orders.length ? waitingOrders : "—"}</b><small>Yeni / hazırlanıyor / faturalandı</small></article>
      </div>

      <div className="bcColumns">
        <section className="bcPanel">
          <div className="bcPanelHead"><div><span>02 / ÖNCELİKLİ İŞLER</span><h3>Dikkat gerektirenler</h3></div><AlertTriangle size={19} /></div>
          {attention.length ? <div className="bcAttentionList">{attention.map((item) => {
            const Icon = item.icon;
            return <button key={item.label} onClick={() => onNavigate(item.tab)} className="bcAttention">
              <span className="bcAttentionIcon"><Icon size={18} /></span>
              <span className="bcAttentionText"><b>{item.label}</b><small>{item.hint}</small></span>
              <strong>{item.count}</strong><ArrowUpRight size={15} />
            </button>;
          })}</div> : <div className="bcEmpty"><Activity size={20} /><b>Şu an açık bir uyarı görünmüyor</b><span>Güncel verileri getirerek kontrol merkezini yenileyin.</span></div>}
        </section>

        <section className="bcPanel">
          <div className="bcPanelHead"><div><span>03 / SİPARİŞ AKIŞI</span><h3>Durum dağılımı</h3></div><ShoppingBag size={19} /></div>
          {orders.length ? <div className="bcStatusList">{Object.entries(statusCounts).sort((a, b) => b[1] - a[1]).map(([status, count]) => (
            <div className="bcStatusRow" key={status}><span>{statusLabel(status)}</span><div><i style={{ width: `${Math.max(8, (count / orders.length) * 100)}%` }} /></div><b>{count}</b></div>
          ))}</div> : <div className="bcEmpty"><ShoppingBag size={20} /><b>Sipariş verisi bekleniyor</b><span>Siparişleri getirerek akışı görüntüleyin.</span></div>}
          <button className="bcTextAction" onClick={() => onNavigate("Siparişler")}>Sipariş yönetimine git <ArrowDownRight size={15} /></button>
        </section>
      </div>

      <section className="bcPanel bcStockPanel">
        <div className="bcPanelHead"><div><span>04 / STOK SAĞLIĞI</span><h3>Kontrol edilmesi gereken varyantlar</h3></div><Boxes size={19} /></div>
        {lowStock.length ? <div className="bcLowStockList">{lowStock.slice(0, 5).map((item, index) => <div key={item.barcode || index}><span><b>{item.productTitle}</b><small>{item.barcode || "Barkod bilgisi yok"}</small></span><strong>{item.quantity} adet</strong></div>)}</div> : <p className="bcStockNote">{products.length ? "5 adet ve altında stok görünen varyant yok." : "Stok analizi için önce Ürünleri getir işlemini çalıştırın."}</p>}
        <button className="bcTextAction" onClick={() => onNavigate("Ürünler")}>Ürün ve stok yönetimine git <ArrowDownRight size={15} /></button>
      </section>

      <div className="bcQuickActions">
        <button onClick={() => onNavigate("Sorgula")}><RefreshCw size={17} /><span><b>Verileri yenile</b><small>Ürün ve sipariş sorguları</small></span></button>
        <button onClick={() => onNavigate("Müşteri Soruları")}><CircleHelp size={17} /><span><b>Müşteri soruları</b><small>Yanıt bekleyenleri incele</small></span></button>
        <button onClick={() => onNavigate("İadeler")}><ClipboardCheck size={17} /><span><b>İade merkezi</b><small>İşlem bekleyen kayıtlar</small></span></button>
      </div>
      <p className="bcFootnote">Not: Bu ekran yalnızca panelde bu oturumda sorgulanmış Trendyol verilerini özetler. Henüz getirilmeyen veriler sıfır olarak yorumlanmamalıdır; finansal raporlama veya kalıcı veri deposu değildir.</p>

      <style jsx>{`
        .businessCenter{display:grid;gap:20px;color:var(--text,#17191d)}
        .bcWelcome{display:flex;justify-content:space-between;align-items:center;gap:24px;padding:28px;border:1px solid var(--line,#e5e7eb);border-radius:20px;background:linear-gradient(115deg,#fff 0%,#f6f7f5 100%)}
        .bcEyebrow,.bcSectionHead span,.bcPanelHead span{font-size:10px;letter-spacing:1.6px;font-weight:800;color:#a18a5d}
        .bcWelcome h2{font-size:clamp(26px,4vw,40px);line-height:1.08;letter-spacing:-1.8px;margin:12px 0}
        .bcWelcome h2 em{font-style:normal;color:#a18a5d}
        .bcWelcome p{margin:0;color:#73777e;font-size:13px;max-width:480px;line-height:1.7}
        .bcConnection{display:flex;align-items:center;gap:10px;padding:12px 15px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;min-width:210px}
        .bcConnection b,.bcConnection small{display:block}.bcConnection b{font-size:11px}.bcConnection small{font-size:10px;color:#858990;margin-top:4px}
        .bcPulse{width:8px;height:8px;border-radius:50%;background:#d39b46;box-shadow:0 0 0 4px #d39b4620}.isOnline .bcPulse{background:#2d9a6c;box-shadow:0 0 0 4px #2d9a6c20}
        .bcSectionHead,.bcPanelHead{display:flex;justify-content:space-between;align-items:center;gap:12px}
        .bcSectionHead h3,.bcPanelHead h3{font-size:17px;margin:5px 0 0;letter-spacing:-.4px}.bcSectionHead>small{font-size:10px;color:#888}
        .bcKpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
        .bcKpi,.bcPanel{background:#fff;border:1px solid var(--line,#e7e8e9);border-radius:16px;padding:17px}
        .bcKpi>span{display:flex;align-items:center;gap:8px;color:#777;font-size:11px}.bcKpi>span :global(svg){color:#a18a5d}
        .bcKpi>b{display:block;font-size:27px;letter-spacing:-1px;margin:14px 0 5px}.bcKpi>small{font-size:10px;color:#96999e}
        .bcColumns{display:grid;grid-template-columns:1fr 1fr;gap:14px}.bcPanelHead{margin-bottom:15px}.bcPanelHead> :global(svg){color:#a18a5d}
        .bcAttentionList{display:grid}.bcAttention{display:flex;align-items:center;gap:10px;width:100%;padding:12px 0;border:0;border-top:1px solid #f0f0f0;background:transparent;text-align:left;cursor:pointer;color:inherit}
        .bcAttentionIcon{width:34px;height:34px;display:grid;place-items:center;border-radius:10px;background:#f5f3ed;color:#9b8457}.bcAttentionText{flex:1;min-width:0}.bcAttentionText b,.bcAttentionText small{display:block}.bcAttentionText b{font-size:11px}.bcAttentionText small{font-size:10px;color:#96999e;margin-top:4px}.bcAttention>strong{font-size:15px}.bcAttention> :global(svg:last-child){color:#aaa}
        .bcEmpty{display:grid;justify-items:center;text-align:center;gap:7px;padding:24px 10px;color:#96999e}.bcEmpty :global(svg){color:#b29a67}.bcEmpty b{font-size:12px;color:#555}.bcEmpty span{font-size:10px}
        .bcStatusList{display:grid;gap:13px;padding:4px 0 12px}.bcStatusRow{display:grid;grid-template-columns:105px 1fr 24px;gap:10px;align-items:center;font-size:10px}.bcStatusRow>span{color:#666}.bcStatusRow>div{height:6px;background:#f0f1f1;border-radius:9px;overflow:hidden}.bcStatusRow i{display:block;height:100%;background:#b49a62;border-radius:9px}.bcStatusRow>b{text-align:right}
        .bcTextAction{display:flex;align-items:center;gap:7px;border:0;background:transparent;padding:10px 0 0;color:#9a8151;font-size:11px;font-weight:700;cursor:pointer}
        .bcStockPanel{display:grid;gap:12px}.bcLowStockList{display:grid}.bcLowStockList>div{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid #f0f0f0}.bcLowStockList b,.bcLowStockList small{display:block}.bcLowStockList b{font-size:11px}.bcLowStockList small{font-size:10px;color:#999;margin-top:4px}.bcLowStockList strong{font-size:11px;color:#b2763a;white-space:nowrap}.bcStockNote{font-size:11px;color:#888;margin:0}
        .bcQuickActions{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.bcQuickActions button{display:flex;align-items:center;gap:12px;text-align:left;padding:14px;border:1px solid #e7e8e9;border-radius:13px;background:#fff;cursor:pointer;color:#9a8151}.bcQuickActions button span{display:grid;gap:4px}.bcQuickActions b{font-size:11px;color:#303238}.bcQuickActions small{font-size:10px;color:#999}
        .bcFootnote{font-size:10px;line-height:1.6;color:#999;margin:0}
        @media(max-width:850px){.bcKpis{grid-template-columns:repeat(2,minmax(0,1fr))}.bcWelcome{align-items:flex-start;flex-direction:column}.bcColumns{grid-template-columns:1fr}}
        @media(max-width:520px){.bcKpis{gap:8px}.bcKpi{padding:13px}.bcKpi>b{font-size:22px}.bcQuickActions{grid-template-columns:1fr}.bcWelcome{padding:20px}.bcStatusRow{grid-template-columns:90px 1fr 20px}}
      `}</style>
    </div>
  );
}
