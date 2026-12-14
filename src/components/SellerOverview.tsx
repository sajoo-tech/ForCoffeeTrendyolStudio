import {
  BarChart3, Boxes, ChevronRight, CircleAlert, ClipboardList, Coffee, FileBadge,
  Gauge, Hourglass, Loader2, MessageCircle, Package, Printer, RefreshCw,
  Search, ShoppingBag, Truck, Wallet,
} from "lucide-react";

const number = new Intl.NumberFormat("tr-TR");
const currency = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
const waitingStatuses = new Set(["Created", "Picking", "Invoiced"]);
const shortcuts = [
  { label: "Ürünler", icon: Package, tone: "mint" },
  { label: "Siparişler", icon: ShoppingBag, tone: "violet" },
  { label: "Müşteri Soruları", icon: MessageCircle, tone: "orange" },
  { label: "Etiket & Tasarım", tab: "Etiket & Tasarım Stüdyosu", icon: Printer, tone: "violet" },
  { label: "Fatura", icon: FileBadge, tone: "orange" },
  { label: "Hazırla", icon: ClipboardList, tone: "mint" },
];

type OnNavigate = (tab: string) => void;

type HeaderProps = {
  connected: boolean;
  connection: string;
  busy: string;
  onNavigate: OnNavigate;
  onRefresh: () => void;
};

export function SellerOverviewHeader({ connected, connection, busy, onNavigate, onRefresh }: HeaderProps) {
  const checking = busy === "connection";
  const refreshing = busy === "overview-refresh";

  return (
    <header className="sellerHeader">
      <div className="sellerHeaderInner">
        <div className="sellerHeaderTop">
          <div className="sellerIdentity">
            <span className="sellerMark"><Coffee size={22} aria-hidden="true" /></span>
            <div><strong>For Coffee</strong><span>Trendyol · Türkiye</span></div>
          </div>
          <div className="sellerHeaderTools">
            <button type="button" aria-label="Müşteri Soruları" onClick={() => onNavigate("Müşteri Soruları")}><MessageCircle size={20} aria-hidden="true" /></button>
            <button type="button" className="sellerRefreshButton" aria-label="Sayfayı güncelle" onClick={onRefresh} disabled={Boolean(busy)}>
              <RefreshCw className={refreshing ? "spin" : undefined} size={19} aria-hidden="true" />
              <span>{refreshing ? "Güncelleniyor" : "Sayfayı güncelle"}</span>
            </button>
          </div>
        </div>
        <div className="sellerHeaderIntro">
          <div>
            <p>Satıcı paneli</p>
            <h1 id="studio-tab-heading" tabIndex={-1}>Genel Bakış</h1>
          </div>
          <div className="sellerIndicators">
            <span className="sellerIndicator sellerConnection" data-state={connected ? "online" : "offline"} role="status" title={connection}>
              {checking ? <Loader2 size={16} className="spin" aria-hidden="true" /> : connected ? <i aria-hidden="true" /> : <CircleAlert size={16} aria-hidden="true" />}
              {checking ? "Kontrol ediliyor" : connected ? "Trendyol bağlı" : "Bağlantı gerekli"}
              <span className="sellerSrOnly">{`. ${connection}`}</span>
            </span>
            <button type="button" className="sellerIndicator sellerBusiness" onClick={() => onNavigate("İşletme Merkezi")}>
              <Gauge size={17} aria-hidden="true" /> İşletme Merkezi <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

type OverviewProps = {
  products: readonly { variants: readonly { quantity?: number }[] }[] | null;
  orders: readonly { status?: string; packageTotalPrice?: number }[] | null;
  claimCount: number | null;
  questionCount: number | null;
  newOrderCount: number;
  newQuestionCount: number;
  latestOrderAt: number | null;
  latestQuestionAt: number | null;
  onNavigate: OnNavigate;
};

function totalAmount(orders: NonNullable<OverviewProps["orders"]> | null) {
  if (!orders) return "—";

  let sum = 0;
  for (const { packageTotalPrice } of orders) {
    if (typeof packageTotalPrice !== "number" || !Number.isFinite(packageTotalPrice)) return "—";
    sum += packageTotalPrice;
  }
  return currency.format(sum);
}

export default function SellerOverview({ products, orders, claimCount, questionCount, newOrderCount, newQuestionCount, latestOrderAt, latestQuestionAt, onNavigate }: OverviewProps) {
  const delivered = orders?.filter(({ status }) => status === "Delivered") ?? null;
  const actions = [
    { label: "Bekleyen siparişler", count: orders?.filter(({ status }) => waitingStatuses.has(status ?? "")).length, tab: "Siparişler", icon: Hourglass },
    { label: "Bekleyen iadeler", count: claimCount, tab: "İadeler", icon: RefreshCw },
    { label: "Tükenen varyantlar", count: products?.reduce((total, { variants }) => total + variants.filter(({ quantity }) => quantity === 0).length, 0), tab: "Ürünler", icon: Boxes },
    { label: "Bekleyen sorular", count: questionCount, tab: "Müşteri Soruları", icon: MessageCircle },
    { label: "Yüklenen ürünler", count: products?.length, tab: "Ürünler", icon: Package },
    { label: "Yüklenen siparişler", count: orders?.length, tab: "Siparişler", icon: ShoppingBag },
  ];
  const sales = [
    { label: "Sipariş tutarı", value: totalAmount(orders), icon: Wallet },
    { label: "Sipariş paketi", value: orders ? number.format(orders.length) : "—", icon: ShoppingBag },
    { label: "Teslim edilen tutar", value: totalAmount(delivered), icon: BarChart3 },
    { label: "Teslim edilen paket", value: delivered ? number.format(delivered.length) : "—", icon: Truck },
  ];

  return (
    <div className="sellerBoard">
      <div className="sellerBoardColumns">
        <section className="sellerSection sellerActions" aria-labelledby="seller-actions-title">
          <div className="sellerSectionHeading">
            <h2 id="seller-actions-title">Aksiyonlar</h2>
            <button type="button" className="sellerTextButton" onClick={() => onNavigate("Sorgula")}>
              <Search size={16} aria-hidden="true" /> Veri sorgula
            </button>
          </div>
          <div className="sellerTileGrid">
            {actions.map(({ label, count, tab, icon: Icon }) => (
              <button key={label} type="button" className="sellerTile sellerActionTile" onClick={() => onNavigate(tab)}>
                <span className="sellerTileTop"><Icon size={17} aria-hidden="true" /><ChevronRight size={16} aria-hidden="true" /></span>
                <span className="sellerTileLabel">{label}</span>
                <strong>{count == null ? <><span aria-hidden="true">—</span><span className="sellerSrOnly">Veri yüklenmedi</span></> : number.format(count)}</strong>
              </button>
            ))}
          </div>
        </section>
        <section className="sellerSection sellerSales" aria-labelledby="seller-sales-title">
          <div className="sellerSectionHeading">
            <h2 id="seller-sales-title">Satış Özeti</h2>
            <button type="button" className="sellerTextButton" onClick={() => onNavigate("Siparişler")}>
              Siparişleri aç <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
          <dl className="sellerTileGrid">
            {sales.map(({ label, value, icon: Icon }) => (
              <div key={label} className="sellerTile sellerSaleTile">
                <Icon size={18} aria-hidden="true" />
                <dt className="sellerTileLabel">{label}</dt>
                <dd>{value === "—" ? <><span aria-hidden="true">—</span><span className="sellerSrOnly">Veri yok</span></> : value}</dd>
              </div>
            ))}
          </dl>
          <p className="sellerDataNote"><CircleAlert size={17} aria-hidden="true" />{orders ? "Yalnızca son sorguda getirilen siparişler özetlenir." : "Özeti görmek için Siparişler bölümünden siparişleri getir."}</p>
        </section>
      </div>
      <section className="sellerSection sellerShortcuts" aria-labelledby="seller-shortcuts-title">
        <div className="sellerSectionHeading"><h2 id="seller-shortcuts-title">Hızlı Erişim</h2></div>
        <div className="sellerShortcutGrid">
          {shortcuts.map(({ label, tab, icon: Icon, tone }) => {
            const isOrders = label === "Siparişler";
            const isQuestions = label === "Müşteri Soruları";
            const count = isOrders ? newOrderCount : isQuestions ? newQuestionCount : 0;
            const latestAt = isOrders ? latestOrderAt : isQuestions ? latestQuestionAt : null;
            return (
              <button type="button" key={label} className="sellerShortcut" onClick={() => onNavigate(tab ?? label)}>
                <span className="sellerShortcutIcon" data-tone={tone}>
                  <Icon size={22} aria-hidden="true" />
                  {count > 0 && <span className="sellerShortcutBadge" aria-label={count + " görülmemiş yeni kayıt"}>+{count}</span>}
                </span>
                <span>{label}</span>
                {count > 0 && <small className="sellerShortcutMeta">Yeni · {latestAt ? new Date(latestAt).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}) : "az önce"}</small>}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
