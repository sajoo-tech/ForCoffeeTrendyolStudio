"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, CalendarDays, FileBadge, FileDown, Printer, Search } from "lucide-react";

type Product = { groupId: string; title: string; variants?: any[]; images?: any[]; [key: string]: any };
const productImageUrl = (p: Product) => { const candidates=[...(Array.isArray(p.images)?p.images:[]),...(Array.isArray(p.variants)?p.variants.flatMap((v:any)=>Array.isArray(v.images)?v.images:[]):[])]; const first=candidates.map((x:any)=>typeof x==="string"?x:x?.url??x?.imageUrl??x?.src??x?.image?.url).find((x:any)=>typeof x==="string"&&/^https?:\/\//i.test(x)); return first||""; };
type Props = { products: Product[]; onLoadProducts: () => void; busy?: boolean };

const fmt = (iso: string) => {
  if (!iso) return "—";
  const [y,m,d] = iso.split("-").map(Number);
  return new Date(y,m-1,d).toLocaleDateString("tr-TR");
};
function addOneYear(iso: string) {
  if (!iso) return "";
  const [y,m,d] = iso.split("-").map(Number);
  const target = new Date(y+1,m-1,d);
  if (target.getMonth() !== m-1) target.setDate(0);
  return [target.getFullYear(),String(target.getMonth()+1).padStart(2,"0"),String(target.getDate()).padStart(2,"0")].join("-");
}
const pick = (p: Product, keys: string[]) => {
  for (const key of keys) {
    const value = p[key] ?? p.productAttributes?.[key] ?? p.attributes?.[key] ?? p.meta_data?.find?.((x:any)=>x.key===key)?.value;
    if (value !== undefined && value !== null && String(value).trim()) return String(value);
  }
  return "";
};
const safe = (v: any) => String(v ?? "—").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] || c));

type PassportData = { code:string; lot:string; certificate:string; origin:string; region:string; altitude:string; variety:string; process:string; tasting:string; body:string; acidity:string; roast:string; grind:string };
const PASSPORT_ROWS: Array<[string,string,string,string,string,string,string,string,string,string,string,string,string]> = [
  [
    "Colombia Supremo",
    "FC-SO01",
    "FC-LT-K7Q4M9",
    "FC-CR-8M2QX7",
    "Kolombiya",
    "Huila",
    "1.400–1.900 m",
    "Caturra, Castillo, Colombia",
    "Yıkanmış (Washed)",
    "Karamel, Sütlü çikolata, Fındık, Hafif meyvemsi asidite",
    "3/5",
    "3/5",
    "Orta"
  ],
  [
    "Costa Rica Tarrazú",
    "",
    "FC-LT-P2X8R5",
    "FC-CR-4V9KJ3",
    "Kosta Rika",
    "Tarrazú",
    "1.200–1.800 m",
    "Caturra, Catuai",
    "Yıkanmış (Washed)",
    "Karamel, Kuru meyve, Narenciye, Badem",
    "4/5",
    "4/5",
    "Orta"
  ],
  [
    "Decaf Kafeinsiz Türk Kahvesi",
    "FC-KS13",
    "FC-LT-V9D3H6",
    "FC-CR-P6T1N8",
    "Çoklu menşe",
    "Farklı üretim bölgeleri",
    "Bileşenlere göre değişir",
    "Specialty Arabica",
    "Swiss Water Process (kafeinsizleştirme)",
    "Yoğun aromatik, Kadifemsi köpük, Dolgun içim, Dengeli tatlılık",
    "4/5",
    "2/5",
    "Orta"
  ],
  [
    "Ethiopian Sidamo",
    "FC-SO02",
    "FC-LT-B4N7Q2",
    "FC-CR-Y3H7B5",
    "Etiyopya",
    "Sidamo (Sidama)",
    "1.800–2.200 m",
    "Heirloom (yerel çeşitler)",
    "Yıkanmış (Washed)",
    "Çiçeksi, Mandalina / narenciye, Bal, Şeftali",
    "2/5",
    "4/5",
    "Orta"
  ],
  [
    "Guatemala Antigua",
    "FC-SO03",
    "FC-LT-Z8F5W1",
    "FC-CR-D9W4R2",
    "Guatemala",
    "Antigua Vadisi",
    "1.350–1.800 m",
    "Bourbon, Caturra, Catuai",
    "Yıkanmış (Washed)",
    "Sütlü çikolata, Karamel, Portakal kabuğu, Kavrulmuş fındık",
    "4/5",
    "3/5",
    "Orta"
  ],
  [
    "Jamaica Blue Mountain – %100 Arabica",
    "FC-SO04",
    "FC-LT-M3J9C7",
    "FC-CR-K5C8M1",
    "Jamaika",
    "Blue Mountain (St. Andrew)",
    "1.000–1.700 m",
    "Typica",
    "Yıkanmış (Washed)",
    "Çikolata, Fındık / kuruyemiş, Hafif çiçeksi, Tatlı, krema hissi",
    "3/5",
    "2/5",
    "Orta"
  ],
  [
    "Kenya AA",
    "FC-SO05",
    "FC-LT-R6Y2K8",
    "FC-CR-2Z7FQ9",
    "Kenya",
    "Kirinyaga / Nyeri / Embu",
    "1.700–1.900 m",
    "SL28, SL34 (Ruiru 11, Batian)",
    "Yıkanmış (Washed)",
    "Siyah frenk üzümü, Kırmızı meyve, Greyfurt, Şekerli tatlılık",
    "3/5",
    "5/5",
    "Orta"
  ],
  [
    "Moka Pot Blend – Italian Style Espresso Harmanı",
    "FC-HR10",
    "FC-LT-H5P1T9",
    "FC-CR-N4X6P3",
    "Kolombiya, Guatemala, Kenya",
    "Huila / Antigua / Kirinyaga",
    "1.400–1.900 m (bileşenlere göre)",
    "%100 Arabica harman",
    "Yıkanmış (Washed)",
    "Bitter kakao, Karamel, Kavrulmuş fındık, Hafif meyvemsi",
    "4/5",
    "2/5",
    "Orta-koyu"
  ],
  [
    "Nicaragua Gold",
    "FC-SO06",
    "FC-LT-C8W4L2",
    "FC-CR-H8B1V5",
    "Nikaragua",
    "Jinotega / Matagalpa",
    "1.100–1.600 m",
    "Caturra, Catuai",
    "Yıkanmış (Washed)",
    "Yasemin, Narenciye, Karamel, Fındık",
    "3/5",
    "3/5",
    "Orta"
  ],
  [
    "Peru Ecoforest",
    "",
    "FC-LT-Q3G7V5",
    "FC-CR-R2J9D6",
    "Peru",
    "Jaén, Cajamarca (Ecoforest Kooperatifi)",
    "1.400–1.800 m",
    "Catimor, Catuai",
    "Yıkanmış (Washed)",
    "Portakal, Ceviz, Kakao, Kadifemsi gövde",
    "3/5",
    "3/5",
    "Orta"
  ],
  [
    "Peru Organic Decaf",
    "FC-KS14",
    "FC-LT-N9R2B6",
    "FC-CR-W7M3K4",
    "Peru",
    "Peru Andları (yüksek rakımlı bölgeler)",
    "1.200–1.800 m (Peru geneli)",
    "Caturra, Catimor, Typica",
    "Yıkanmış + Swiss Water Process",
    "Kakao, Hafif karamel, Yumuşak kuruyemiş, Temiz, yumuşak içim",
    "3/5",
    "2/5",
    "Orta"
  ],
  [
    "Peru Papagayo Grade 1",
    "FC-SO07",
    "FC-LT-X4K8D1",
    "FC-CR-5Q8T1Y",
    "Peru",
    "Peru Andları (Sandia / Chanchamayo)",
    "800–2.000 m",
    "Typica, Caturra, Catimor",
    "Yıkanmış (Washed)",
    "Tatlılık, Meyvemsi notalar, Fındık, Vanilya",
    "3/5",
    "3/5",
    "Orta"
  ],
  [
    "Special Espresso Blend",
    "FC-HR11",
    "FC-LT-F7M3P9",
    "FC-CR-C3P6Z9",
    "Guatemala, Kolombiya, Kosta Rika",
    "Antigua / Huila / Tarrazú",
    "1.200–1.900 m (bileşenlere göre)",
    "%100 Arabica harman",
    "Yıkanmış (Washed)",
    "Çikolata, Karamel, Hafif fındık, Orta asidite dengesi",
    "4/5",
    "3/5",
    "Orta-koyu"
  ],
  [
    "Special Filter Blend",
    "FC-HR12",
    "FC-LT-T2V6H4",
    "FC-CR-V1N7H2",
    "Çoklu menşe (harman)",
    "Farklı üretim bölgeleri",
    "Bileşenlere göre değişir",
    "%100 Arabica harman",
    "Bileşenlere göre değişir",
    "Kırmızı meyve, Çikolata, Karamel, Yumuşak içim",
    "3/5",
    "3/5",
    "Orta"
  ],
  [
    "Sumatra Blue Batak",
    "FC-SO08",
    "FC-LT-J8Q5Z3",
    "FC-CR-9D4LQ8",
    "Endonezya",
    "Kuzey Sumatra (Lintong)",
    "1.100–1.700 m",
    "Ateng, Typica, Jember, Tim Tim",
    "Wet-hulled (Giling Basah)",
    "Bitter çikolata, Toprak / sedir, Baharat, Yoğun, tatlı bitiş",
    "5/5",
    "2/5",
    "Orta"
  ],
  [
    "Uganda Bigusi",
    "FC-SO09",
    "FC-LT-W1C9R7",
    "FC-CR-G6X2B5",
    "Uganda",
    "Bugisu (Mt. Elgon)",
    "1.400–1.900 m",
    "SL14, SL28, Nyasaland",
    "Yıkanmış (Washed)",
    "Kakao, Bitter çikolata, Hafif narenciye, Kavrulmuş fındık",
    "4/5",
    "3/5",
    "Orta"
  ],
  [
    "Honduras",
    "",
    "",
    "",
    "Honduras",
    "Marcala (La Paz)",
    "1.300–1.700 m",
    "Bourbon, Catuai, Caturra, Typica",
    "Yıkanmış (Washed)",
    "Sütlü çikolata, Bal, Karamel, Ceviz",
    "3/5",
    "3/5",
    "Orta"
  ],
  [
    "Espresso African Gold",
    "",
    "AFG-12603",
    "FC-AF-55721",
    "Afrika",
    "Kenya / Ethiopia / Tanzania",
    "Çoklu",
    "Kenya AA / Ethiopia Sidamo / Tanzania Peaberry",
    "Çoklu",
    "Çikolata, Karamel, Fındıksı, Canlı ve parlak asidite",
    "5/5",
    "4/5",
    "Orta-koyu"
  ],
  [
    "Kolombiya Huila",
    "",
    "",
    "",
    "Kolombiya",
    "Huila (Pitalito / Acevedo)",
    "1.400–1.900 m",
    "Caturra, Castillo",
    "Yıkanmış (Washed)",
    "Çikolata, Karamel, Kırmızı elma, Fındık",
    "4/5",
    "3/5",
    "Orta"
  ]
];

const splitFlavorNotes = (value:string) => value.split(/[,;•]/).map(v=>v.trim()).filter(Boolean);
const flavorKind = (value:string) => {
  const s=value.toLocaleLowerCase("tr-TR");
  if (/çikolata|kakao|bitter/.test(s)) return "chocolate";
  if (/karamel|bal|tatlı/.test(s)) return "honey";
  if (/fındık|ceviz|badem|kuruyemiş/.test(s)) return "nut";
  if (/portakal|mandalina|narenciye|greyfurt|limon/.test(s)) return "citrus";
  if (/çiçek|yasemin/.test(s)) return "flower";
  if (/şeftali|elma|meyve|üzüm|frenk/.test(s)) return "fruit";
  if (/baharat|odunsu|sedir|toprak/.test(s)) return "leaf";
  if (/vanilya/.test(s)) return "vanilla";
  return "bean";
};
const flavorIcon = (value:string) => {
  const shape:Record<string,string> = {
    chocolate:'<path d="M8 8 24 4l12 5-16 5z"/><path d="m8 8 12 6v20L8 28z"/><path d="m20 14 16-5v20l-16 5z"/><path d="M14 9v20M27 12v19"/>',
    honey:'<path d="M22 3C18 10 10 18 10 25a12 12 0 0 0 24 0C34 18 26 10 22 3Z"/><path d="M16 26c1 4 4 6 8 6"/>',
    nut:'<path d="M22 5C11 5 7 14 9 24c2 9 9 13 15 9 7 4 14-2 14-11C38 12 31 5 22 5Z"/><path d="M22 7c-4 7-4 17 2 25"/>',
    citrus:'<circle cx="22" cy="22" r="17"/><circle cx="22" cy="22" r="4"/><path d="M22 5v13m0 8v13M5 22h13m8 0h13M10 10l9 9m6 6 9 9m0-24-9 9m-6 6-9 9"/>',
    flower:'<circle cx="22" cy="22" r="5"/><circle cx="22" cy="9" r="6"/><circle cx="35" cy="22" r="6"/><circle cx="22" cy="35" r="6"/><circle cx="9" cy="22" r="6"/>',
    fruit:'<path d="M22 14c-9-9-19-1-16 11 2 9 9 15 16 10 7 5 14-1 16-10 3-12-7-20-16-11Z"/><path d="M22 14c-1-7 3-11 9-12"/><path d="M24 8c5-4 10-3 12 1-5 3-9 3-12-1Z"/>',
    leaf:'<path d="M7 36C8 15 19 5 39 6c0 20-10 31-32 30Z"/><path d="M8 36 31 13M17 27l-1-9m10 1 9 1"/>',
    vanilla:'<path d="M22 22 11 7m11 15L33 7M22 22l15 10M22 22 7 32"/><circle cx="22" cy="22" r="5"/><path d="M11 7c-4-1-6 1-6 4 4 1 6-1 6-4Zm22 0c4-1 6 1 6 4-4 1-6-1-6-4Z"/>',
    bean:'<path d="M22 5C9 5 5 16 9 28c4 12 18 14 26 4 8-11 1-27-13-27Z"/><path d="M29 7c-8 7-12 16-11 29"/>'
  };
  return '<svg viewBox="0 0 44 44" aria-hidden="true" class="flavorGlyph"><g fill="#efe6d2" stroke="#9d804c" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+shape[flavorKind(value)]+'</g></svg>';
};
const ratingDots = (value:string) => {
  const s=value.toLocaleLowerCase("tr-TR");
  const parsed=Number(value.match(/([1-5])\s*\/\s*5/)?.[1]||0);
  const n=parsed || (/çok koyu|fransız|dark/.test(s)?5:/koyu|orta-koyu/.test(s)?4:/açık-orta|orta|medium/.test(s)?3:/açık|light/.test(s)?2:0);
  return n ? "●".repeat(n)+"○".repeat(5-n) : "—";
};
const normalizeName = (v:string) => v.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g," ").trim();
const shortName = (title:string) => { const n=normalizeName(title); const names:[string,string][]=[["guatemala antigua","Guatemala Antigua"],["colombia supremo","Colombia Supremo"],["colombia huila","Colombia Huila"],["peru papagayo","Peru Papagayo"],["peru ecoforest","Peru Ecoforest"],["sumatra blue batak","Sumatra Blue Batak"],["uganda bigusi","Uganda Bigusi"],["kenya aa","Kenya AA"],["nicaragua gold","Nicaragua Gold"],["special filter blend","Special Filter Blend"],["special espresso blend","Special Espresso Blend"],["moka pot","Moka Pot Blend"],["ethiopian sidamo","Ethiopian Sidamo"],["jamaica blue mountain","Jamaica Blue Mountain"],["costa rica tarrazu","Costa Rica Tarrazú"],["honduras","Honduras"],["decaf","Decaf"]]; return names.find(([key])=>n.includes(normalizeName(key)))?.[1] || title.split(/[|–—]/)[0].trim().slice(0,38); };
const LOT_CERT_BY_CODE:Record<string,{lot:string;certificate:string}>={"FC-SO01":{lot:"FC-LT-K7Q4M9",certificate:"FC-CR-8M2QX7"},"FC-SO02":{lot:"FC-LT-B4N7Q2",certificate:"FC-CR-Y3H7B5"},"FC-SO03":{lot:"FC-LT-Z8F5W1",certificate:"FC-CR-D9W4R2"},"FC-SO04":{lot:"FC-LT-M3J9C7",certificate:"FC-CR-K5C8M1"},"FC-SO05":{lot:"FC-LT-R6Y2K8",certificate:"FC-CR-2Z7FQ9"},"FC-SO06":{lot:"FC-LT-C8W4L2",certificate:"FC-CR-H8B1V5"},"FC-SO07":{lot:"FC-LT-X4K8D1",certificate:"FC-CR-5Q8T1Y"},"FC-SO08":{lot:"FC-LT-J8Q5Z3",certificate:"FC-CR-9D4LQ8"},"FC-SO09":{lot:"FC-LT-W1C9R7",certificate:"FC-CR-G6X2B5"},"FC-SO10":{lot:"FC-LT-P2X8R5",certificate:"FC-CR-4V9KJ3"},"FC-HR10":{lot:"FC-LT-H5P1T9",certificate:"FC-CR-N4X6P3"},"FC-HR11":{lot:"FC-LT-F7M3P9",certificate:"FC-CR-C3P6Z9"},"FC-HR12":{lot:"FC-LT-T2V6H4",certificate:"FC-CR-V1N7H2"},"FC-SO14":{lot:"AFG-12603",certificate:"FC-AF-55721"}};

function getPassportData(p:Product):PassportData {
  const title=normalizeName(p.title);
  const row=PASSPORT_ROWS.find(r=>title.includes(normalizeName(r[0])) || normalizeName(r[0]).includes(title));
  if (!row) return {code:"FC-SO00",lot:"FC-LOT-000",certificate:"FC-QC-000",origin:"Menşei düzenlenmeli",region:"Bölge düzenlenmeli",altitude:"—",variety:"Arabica · kontrol edilmeli",process:"—",tasting:"Tadım notu eklenmeli",body:"—",acidity:"—",roast:"Orta",grind:"Çekirdek · Espresso · Moka Pot · Filtre · French Press"};
  const ids=LOT_CERT_BY_CODE[row[1]] || {lot:row[2],certificate:row[3]}; return {code:row[1],lot:ids.lot,certificate:ids.certificate,origin:row[4],region:row[5],altitude:row[6],variety:row[7],process:row[8],tasting:row[9],body:row[10],acidity:row[11],roast:row[12],grind:"Çekirdek · Espresso · Moka Pot · Filtre · French Press"};
}


export default function ProductPassportCenter({ products, onLoadProducts, busy = false }: Props) {
  const [search,setSearch] = useState("");
  const [selected,setSelected] = useState("");
  const [showFullStudio,setShowFullStudio] = useState(false);
  const studioFrameRef = useRef<HTMLIFrameElement|null>(null);
  const [studioSyncStatus,setStudioSyncStatus] = useState("Stüdyo bağlantısı bekleniyor");
  const [studioReady,setStudioReady] = useState(false);
  const [studioSynced,setStudioSynced] = useState(false);
  const [roastDates,setRoastDates] = useState<Record<string,string>>({});
  const [passportCodes,setPassportCodes] = useState<Record<string,{lot:string;certificate:string}>>({});
  const product = products.find(p=>p.groupId===selected) || products[0];
  const selectedImage = product ? productImageUrl(product) : "";
  const selectedId = product?.groupId || "";
  const [loaded,setLoaded] = useState(false);
  useEffect(()=>{
    try {
      const saved = localStorage.getItem("forcoffee-product-passport-roast-dates");
      if (saved) setRoastDates(JSON.parse(saved));
      const savedCodes = localStorage.getItem("forcoffee-product-passport-codes");
      if (savedCodes) setPassportCodes(JSON.parse(savedCodes));
    } catch {}
    setLoaded(true);
  },[]);
  useEffect(()=>{
    if (loaded) try { localStorage.setItem("forcoffee-product-passport-roast-dates",JSON.stringify(roastDates)); localStorage.setItem("forcoffee-product-passport-codes",JSON.stringify(passportCodes)); } catch {}
  },[roastDates,passportCodes,loaded]);
  const filtered = useMemo(()=>products.filter(p=>p.title.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))),[products,search]);
  const roastDate = roastDates[selectedId] || "";
  const bestBefore = addOneYear(roastDate);
  const profile = product ? getPassportData(product) : null;
  const lotValue = passportCodes[selectedId]?.lot ?? profile?.lot ?? "";
  const certificateValue = passportCodes[selectedId]?.certificate ?? profile?.certificate ?? "";
  const studioSyncPayload = {
    schemaVersion: 1,
    selectedProduct: product ? {
      groupId: product.groupId, title: product.title, code: profile?.code,
      origin: profile?.origin, region: profile?.region, altitude: profile?.altitude,
      variety: profile?.variety, process: profile?.process, tasting: profile?.tasting,
      body: profile?.body, acidity: profile?.acidity, roast: profile?.roast,
      grind: profile?.grind, roastDate, bestBefore, lot: lotValue, certificate: certificateValue,
      variants: product.variants || []
    } : null,
    products: products.map(p => ({groupId:p.groupId,title:p.title,variantCount:p.variantCount,totalStock:p.totalStock,minPrice:p.minPrice??null,maxPrice:p.maxPrice??null,variants:p.variants||[]})),
    updatedAt: new Date().toISOString()
  };
  async function sendStudioSync() {
    const target = studioFrameRef.current?.contentWindow;
    if (!target) { setStudioSyncStatus("Stüdyo henüz yüklenmedi"); return; }
    try {
      const response = await fetch("/api/studio-sync", { credentials:"same-origin", cache:"no-store" });
      const cloud = await response.json();
      if (!response.ok) throw new Error(cloud.error || "Ortak kayıt alanına erişilemedi.");
      target.postMessage({
        channel:"FORCOFFEE_LABEL_STUDIO", type:"SYNC_INIT",
        payload:{...studioSyncPayload, cloudState:cloud.state, media:cloud.media || []}
      },"https://project-setup-finch.lovable.app");
      setStudioSyncStatus(cloud.state ? "Bulut verileri ve ürün bilgileri gönderildi" : "İlk bulut eşitlemesi başlatıldı");
    } catch (error) {
      setStudioSyncStatus(error instanceof Error ? error.message : "Ortak kayıt alanına bağlanılamadı");
    }
  }
  useEffect(() => { if (!showFullStudio) { setStudioReady(false); setStudioSynced(false); } }, [showFullStudio]);
  useEffect(() => {
    if (!showFullStudio || !studioSynced) return;
    studioFrameRef.current?.contentWindow?.postMessage(
      {channel:"FORCOFFEE_LABEL_STUDIO",type:"PRODUCT_CONTEXT_UPDATED",payload:studioSyncPayload},
      "https://project-setup-finch.lovable.app"
    );
  }, [showFullStudio, studioSynced, selectedId, roastDate, bestBefore, lotValue, certificateValue]);
  useEffect(() => {
    const onStudioMessage = (event: MessageEvent) => {
      if (event.origin !== "https://project-setup-finch.lovable.app" || event.source !== studioFrameRef.current?.contentWindow) return;
      const message = event.data;
      if (!message || message.channel !== "FORCOFFEE_LABEL_STUDIO" || typeof message.type !== "string") return;
      if (message.type === "STUDIO_READY") { setStudioReady(true); setStudioSynced(false); setStudioSyncStatus("Stüdyo bağlı · bulut verileri yükleniyor"); sendStudioSync(); return; }
      if (message.type === "SYNC_ACK") { setStudioSynced(true); setStudioSyncStatus("Ürün, tasarım ve görsel verileri eşitlendi"); return; }
      if (message.type === "SYNC_ERROR") { setStudioSyncStatus(message.payload?.message || "Stüdyo senkronizasyon hatası"); return; }
      if (message.type === "STUDIO_STATE_UPDATED" && message.payload?.state) {
        fetch("/api/studio-sync", { method:"PUT", credentials:"same-origin", headers:{"Content-Type":"application/json"}, body:JSON.stringify({state:message.payload.state}) })
          .then(async r => { const d=await r.json(); if(!r.ok) throw new Error(d.error || "Tasarım kaydedilemedi"); setStudioSyncStatus("Tasarım ve şablonlar ortak veritabanına kaydedildi"); })
          .catch(e => setStudioSyncStatus(e instanceof Error ? e.message : "Tasarım kaydedilemedi"));
        return;
      }
      if (message.type === "MEDIA_FILE_UPSERT" && message.payload?.item && message.payload?.blob instanceof Blob) {
        const {item,blob}=message.payload;
        (async()=>{
          const signResponse=await fetch("/api/studio-sync/media/sign",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,type:item.type})});
          const signed=await signResponse.json();
          if(!signResponse.ok) throw new Error(signed.error||"Güvenli görsel bağlantısı oluşturulamadı");
          const upload=await fetch(signed.uploadUrl,{method:"PUT",headers:{"Content-Type":item.type,"x-upsert":"true"},body:blob});
          if(!upload.ok) throw new Error("Görsel ortak depoya yüklenemedi");
          const meta=await fetch("/api/studio-sync/media",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,name:item.name,type:item.type,size:item.size,width:item.width,height:item.height})});
          if(!meta.ok) throw new Error("Görsel bilgileri kaydedilemedi");
          setStudioSyncStatus("Görsel kütüphanesi güvenli depoya senkronize edildi");
        })().catch(e=>setStudioSyncStatus(e instanceof Error?e.message:"Görsel senkronize edilemedi"));
        return;
      }
      if (message.type === "MEDIA_FILE_DELETE" && message.payload?.id) {
        fetch("/api/studio-sync/media",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:message.payload.id})})
          .then(async r=>{if(!r.ok)throw new Error("Görsel silinemedi");setStudioSyncStatus("Silinen görsel ortak kütüphaneden kaldırıldı")})
          .catch(e=>setStudioSyncStatus(e instanceof Error?e.message:"Görsel silinemedi"));
        return;
      }
      if (message.type === "MEDIA_META_UPDATE" && message.payload?.id) {
        fetch("/api/studio-sync/media",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(message.payload)})
          .catch(()=>setStudioSyncStatus("Görsel adı senkronize edilemedi"));
        return;
      }
      if (message.type === "DOCUMENT_SAVED" && message.payload && typeof message.payload === "object") {
        try {
          const current = JSON.parse(localStorage.getItem("forcoffee-label-studio-documents-v1") || "[]");
          const docs = Array.isArray(current) ? current : [];
          const doc = message.payload;
          const next = [...docs.filter((x:any) => x.id !== doc.id), doc];
          localStorage.setItem("forcoffee-label-studio-documents-v1", JSON.stringify(next));
          setStudioSyncStatus("Tasarım Trendyol Studio'ya kaydedildi");
        } catch { setStudioSyncStatus("Tasarım kaydedilemedi"); }
      }
      if (message.type === "PRODUCT_META_UPDATED" && message.payload?.groupId) {
        const {groupId,roastDate,lot,certificate} = message.payload;
        if (typeof roastDate === "string") setRoastDates(old => ({...old,[groupId]:roastDate}));
        setPassportCodes(old => ({...old,[groupId]:{lot:String(lot ?? old[groupId]?.lot ?? ""),certificate:String(certificate ?? old[groupId]?.certificate ?? "")}}));
        setStudioSyncStatus("Ürün bilgileri karşılıklı senkronize edildi");
      }
      if (message.type === "TEMPLATE_LIBRARY_UPDATED" && Array.isArray(message.payload)) {
        localStorage.setItem("forcoffee-label-studio-templates-v1", JSON.stringify(message.payload));
        setStudioSyncStatus("Şablon kütüphanesi senkronize edildi");
      }
    };
    window.addEventListener("message", onStudioMessage);
    return () => window.removeEventListener("message", onStudioMessage);
  }, [selectedId, roastDate, bestBefore, lotValue, certificateValue, products]);
  function updateDate(value:string) {
    if (!selectedId) return;
    setRoastDates(s=>({...s,[selectedId]:value}));
  }

  function downloadPassportPng(p:Product) {
    const data=getPassportData(p);
    const lot=passportCodes[p.groupId]?.lot ?? data.lot;
    const cert=passportCodes[p.groupId]?.certificate ?? data.certificate;
      const imageUrl=productImageUrl(p);
    const date=roastDates[p.groupId]||"";
    const expiry=addOneYear(date);
    const w=2126,h=3307,canvas=document.createElement("canvas");
    canvas.width=w; canvas.height=h;
    const ctx=canvas.getContext("2d");
    if(!ctx) return;
    ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
    const gold="#b49a62",navy="#182b3c",ink="#17191d",muted="#6d737b";
    const box=(x:number,y:number,bw:number,bh:number,title:string)=>{ctx.strokeStyle=gold;ctx.lineWidth=5;ctx.strokeRect(x,y,bw,bh);ctx.fillStyle=navy;ctx.fillRect(x,y,bw,82);ctx.fillStyle="#fff";ctx.font="bold 42px Arial";ctx.textAlign="center";ctx.fillText(title,x+bw/2,y+56);};
    const txt=(s:string,x:number,y:number,size=38,bold=false,color=ink,align:CanvasTextAlign="left")=>{ctx.fillStyle=color;ctx.font=(bold?"700 ":"400 ")+size+"px Arial";ctx.textAlign=align;ctx.fillText(s,x,y);};
    const wrap=(s:string,x:number,y:number,max:number,size=36,line=48)=>{ctx.font="400 "+size+"px Arial";let row="",yy=y;s.split(/\s+/).forEach(word=>{const next=row?row+" "+word:word;if(ctx.measureText(next).width>max&&row){txt(row,x,yy,size,false);row=word;yy+=line;}else row=next;});if(row)txt(row,x,yy,size,false);return yy+line;};
    ctx.strokeStyle=ink;ctx.lineWidth=8;ctx.strokeRect(55,55,w-110,h-110);
    txt("FOR COFFEE",130,190,92,true);txt("COFFEE ROASTING ACADEMY",135,250,31,true,gold);
    ctx.strokeStyle=gold;ctx.lineWidth=4;ctx.beginPath();ctx.arc(1880,175,90,0,Math.PI*2);ctx.stroke();txt("FC",1880,195,62,true,gold,"center");txt("QUALITY",1880,235,20,true,gold,"center");
    txt(shortName(p.title).toLocaleUpperCase("tr-TR"),w/2,430,86,true,ink,"center");
    txt("SPECIALTY COFFEE  ·  GRADE ONE QUALITY  ·  "+data.code,w/2,500,28,true,gold,"center");
    box(105,590,850,690,"TAT PROFİLİ");box(1000,590,1020,690,"MENŞEİ BİLGİLERİ");
    const flavors=splitFlavorNotes(data.tasting);
    flavors.slice(0,4).forEach((v,i)=>{const xx=300+(i%2)*420,yy=790+Math.floor(i/2)*210;ctx.fillStyle="#f5f2eb";ctx.beginPath();ctx.arc(xx,yy-25,48,0,Math.PI*2);ctx.fill();txt(v,xx,yy+60,32,true,ink,"center");});
    [["Ülke",data.origin],["Bölge",data.region],["Rakım",data.altitude],["Çeşit",data.variety],["Yöntem",data.process]].forEach(([k,v],i)=>{const yy=735+i*100;txt(k,1050,yy,34,true);txt(":",1245,yy,34,true,gold);wrap(v,1290,yy,650,32,42);ctx.strokeStyle="#d9dce0";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(1030,yy+35);ctx.lineTo(1985,yy+35);ctx.stroke();});
    box(105,1340,1915,330,"TAT DENGESİ");
    [["GÖVDE",data.body],["ASİDİTE",data.acidity],["KAVRUM",data.roast]].forEach(([k,v],i)=>{const xx=420+i*640;txt(k,xx,1450,38,true,ink,"center");const n=Number(String(v).match(/[1-5]/)?.[0]||3);for(let j=0;j<5;j++){ctx.beginPath();ctx.arc(xx-110+j*55,1535,18,0,Math.PI*2);ctx.fillStyle=j<n?gold:"#fff";ctx.fill();ctx.strokeStyle=gold;ctx.lineWidth=4;ctx.stroke();}txt(v,xx,1615,28,false,muted,"center");});
    box(105,1730,1915,300,"ÖĞÜTÜLME SEÇİMİ");
    txt("ÇEKİRDEK     ·     ESPRESSO     ·     MOKA POT     ·     FİLTRE     ·     FRENCH PRESS",w/2,1910,34,true,ink,"center");
    box(105,2090,930,420,"ROAST DATE / BEST BEFORE");
    txt(date?fmt(date):"Tarih girilmedi",160,2290,48,true);txt("BEST BEFORE",160,2390,30,true,gold);txt(expiry?fmt(expiry):"—",160,2470,42,true);
    box(1090,2090,930,420,"LOT / BATCH & CERTIFICATE");
    txt("LOT / BATCH",1150,2290,30,true,gold);txt(lot||"—",1150,2360,42,true);txt("CERTIFICATE NO.",1150,2440,30,true,gold);txt(cert||"—",1150,2505,42,true);
    box(105,2580,1915,430,"SAKLAMA KOŞULLARI");
    wrap("Serin, kuru ve güneş ışığından uzak bir ortamda saklayınız. Nem, sıcak ve hava temasından koruyunuz; buzdolabında saklamayınız. Kullanım sonrası ambalajı sıkıca kapatınız.",160,2730,1800,34,50);
    txt("www.forcoffeetr.com   |   @forcoffeetr   |   GRADE ONE QUALITY",w/2,2960,32,true,gold,"center");
    const exportPng=()=>canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="for-coffee-"+normalizeName(shortName(p.title)).replace(/ /g,"-")+"-passport-600dpi.png";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);},"image/png");
    if(imageUrl){const photo=new Image();photo.crossOrigin="anonymous";photo.onload=()=>{try{ctx.drawImage(photo,1580,80,360,360);}catch{}exportPng();};photo.onerror=exportPng;photo.src=imageUrl;}else exportPng();
  }
  function printPassports(all=false) {
    const list = all ? products : product ? [product] : [];
    if (!list.length) return;
    const popup=window.open("","_blank");
    if(!popup){alert("Yazdırma penceresi açılamadı. Açılır pencerelere izin verin.");return;}
    const docs=list.map(p=>{
      const date=roastDates[p.groupId]||"";
      const expiry=addOneYear(date);
      const data=getPassportData(p);
      const rows=[["Ülke",data.origin],["Bölge",data.region],["Rakım",data.altitude],["Çeşit",data.variety],["Yöntem",data.process]];
      const flavor=data.tasting;
      const ratings=[["GÖVDE",data.body],["ASİDİTE",data.acidity],["KAVRUM",data.roast]];
      const grind=data.grind;
      const lot=passportCodes[p.groupId]?.lot ?? data.lot;
      const cert=passportCodes[p.groupId]?.certificate ?? data.certificate;
      return `<article class="passport">
        <header><div class="seal seal-left">✦<small>ULUSLARARASI<br/>KALİTE BELGESİ</small></div><div class="brand"><b>FOR COFFEE</b><small>COFFEE ROASTING ACADEMY</small></div><div class="seal seal-right">♧<small>%100 DOĞAL<br/>İÇERİK</small></div></header>
        <div class="productHeading">${imageUrl?`<img class="productPhoto" src="${safe(imageUrl)}" alt="${safe(p.title)}"/>`:""}<h1>${safe(shortName(p.title))}</h1></div><div class="subtitle">SPECIALTY COFFEE · GRADE ONE QUALITY · PRODUCT CODE ${safe(data.code)}</div>
        <div class="two"><section class="taste"><h2>TAT PROFİLİ</h2><div class="tasteBody flavorGrid">${splitFlavorNotes(flavor).map(note=>`<div class="flavorItem"><span>${flavorIcon(note)}</span><b>${safe(note)}</b></div>`).join("")}</div></section><section class="origin"><h2>MENŞEİ BİLGİLERİ</h2>${rows.map(([k,v])=>`<p><b>${k}</b><span>:</span><strong>${safe(v||"Bilgi eklenmemiş")}</strong></p>`).join("")}</section></div>
        <section class="ratings">${ratings.map(([k,v])=>`<div><b>${k}</b><strong class="ratingDots">${ratingDots(v)}</strong><small>${safe(v||"—")}</small></div>`).join("")}</section>
        <section class="grind"><h2>ÖĞÜTÜLME SEÇİMİ</h2><p>${safe(grind||"Çekirdek / Espresso / Moka Pot / Filtre / French Press")}</p></section>
        <div class="dates"><section><small>ROAST DATE</small><b>${safe(date?fmt(date):"TARİH SEÇİLMEDİ")}</b><small>BEST BEFORE · T.E.T.T.</small><b>${safe(expiry?fmt(expiry):"ROAST DATE + 1 YIL")}</b></section><section><small>LOT / BATCH</small><b>${safe(lot||"—")}</b><small>FOR COFFEE QC · PASSPORT ID</small><b>${safe(cert||"—")}</b></section></div>
        <section class="storage"><h2>SAKLAMA KOŞULLARI VE ÜRÜN KALİTESİ</h2><p>Serin, kuru ve güneş ışığından uzak bir ortamda saklayınız. Nem, sıcak ve hava temasından koruyunuz; buzdolabında saklamayınız. Kullanım sonrası ambalajı sıkıca kapatınız.</p></section>
        <footer>www.forcoffeetr.com　 |　 @forcoffeetr　 |　 GRADE ONE QUALITY</footer>
      </article>`;
    }).join("");
    popup.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>For Coffee · Ürün Pasaportu</title><style>
      @page{size:A4;margin:8mm}*{box-sizing:border-box}body{margin:0;font-family:Georgia,serif;color:#17191d}.passport{width:194mm;min-height:280mm;border:1.2px solid #1c2228;border-radius:5mm;padding:7mm;margin:0 auto 8mm;display:flex;flex-direction:column;gap:4mm;break-after:page}.passport:last-child{break-after:auto}
      header{display:grid;grid-template-columns:30mm 1fr 30mm;align-items:start;gap:4mm;min-height:32mm}.brand{display:grid;justify-items:center;align-content:center;gap:1mm;padding-top:4mm}.brand b{font:900 26pt Arial;letter-spacing:1px;display:block;color:#080808}.brand small{font:700 7pt Arial;letter-spacing:2px;display:block;border-top:1px solid #aaa;padding-top:1mm}.seal{width:27mm;height:32mm;border:2px double #b49a62;clip-path:polygon(0 0,100% 0,100% 78%,50% 100%,0 78%);display:grid;place-content:center;text-align:center;color:#9c7d42;font-size:17pt}.seal-left{border-radius:2mm 2mm 8mm 8mm}.seal-right{justify-self:end;border-radius:2mm 2mm 8mm 8mm}.seal small{font:bold 5pt Arial;line-height:1.3}h1{text-align:center;font:bold 23pt Georgia;margin:0;text-transform:uppercase}.productHeading{display:flex;align-items:center;justify-content:center;gap:5mm;min-height:24mm}.productPhoto{width:22mm;height:25mm;object-fit:contain;border-radius:2mm}.subtitle{text-align:center;color:#997c45;font:bold 8pt Arial;letter-spacing:2px;margin-top:-3mm}
      .flavorGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3mm;padding:4mm!important;align-content:center}.flavorItem{display:grid;justify-items:center;align-content:center;gap:1mm;text-align:center;min-width:0}.flavorGlyph{width:10mm;height:10mm}.flavorItem b{font-size:8pt;line-height:1.2}.ratingDots{font:700 12pt Arial;letter-spacing:2px;color:#b18d4e}.ratings small{font:8pt Arial;color:#666}
      .two{display:grid;grid-template-columns:.8fr 1.2fr;gap:4mm}.two section{border:1.5px solid #b49a62;border-radius:5mm;overflow:hidden;min-height:49mm}.two h2,.grind h2,.storage h2{margin:0;background:#26343c;color:#fff;text-align:center;padding:2.5mm;font:bold 11pt Arial;letter-spacing:.5px}.tasteBody{padding:7mm;font-size:13pt;line-height:1.5;min-height:35mm}.origin p{display:grid;grid-template-columns:29mm 5mm 1fr;gap:2mm;margin:0;padding:2mm 4mm;border-bottom:1px solid #ddd;font-size:11pt}.origin p:last-child{border:0}.origin strong{font-weight:600}
      .ratings{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid #20252a;border-radius:4mm;padding:4mm}.ratings div{text-align:center;border-right:1px solid #bbb;display:grid;gap:2mm}.ratings div:last-child{border:0}.ratings b{font-size:11pt}.ratings strong{font:700 10pt Arial;color:#997c45}
      .grind{border:1px solid #222;border-radius:4mm;overflow:hidden}.grind p{text-align:center;padding:3mm;margin:0;font-size:11pt}
      .dates{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.dates section{border:1px solid #222;border-radius:4mm;padding:4mm;display:grid;grid-template-columns:1fr;gap:1.5mm}.dates small{font:bold 9pt Arial;letter-spacing:.5px}.dates b{font:bold 14pt Arial;border-bottom:1px solid #bbb;padding-bottom:2mm}.storage{border:1px solid #222;border-radius:4mm;overflow:hidden}.storage p{font-size:10pt;line-height:1.45;text-align:center;padding:3mm 5mm;margin:0}.passport footer{margin-top:auto;border-top:1px solid #b49a62;padding-top:3mm;text-align:center;font:bold 8pt Arial;letter-spacing:1px}
      @media screen{body{background:#e8e9eb;padding:12px}.passport{background:white;box-shadow:0 2px 15px #0002}}@media print{body{background:white}.passport{margin:0}}
     .passportCodeFields{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}.passportCodeFields label{display:grid;gap:6px;font-size:12px;color:#707782}.passportCodeFields input{width:100%;border:1px solid #dfe2e6;border-radius:9px;padding:11px 12px;color:#17191d;background:#fff;font:inherit}@media(max-width:700px){.passportCodeFields{grid-template-columns:1fr}} </style></head><body>${docs}<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`);
    popup.document.close();
  }
  return <section className="passportCenter">
    <div className="passportLayout">
      <aside className="passportList"><h3>Ürün kataloğu</h3><label><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Kahve ara…"/></label>{filtered.map(p=><button key={p.groupId} className={(selectedId===p.groupId)?"active":""} onClick={()=>setSelected(p.groupId)}>{productImageUrl(p)?<img className="passportProductThumb" src={productImageUrl(p)} alt="" loading="lazy"/>:<span className="passportProductThumb passportProductThumbEmpty">FC</span>}<span>{shortName(p.title)}</span></button>)}{!filtered.length&&<p>Ürün bulunamadı.</p>}</aside>
      {product&&profile?<div className="passportEditor">
        <div className="passportEditorHead"><div><small>SEÇİLİ ÜRÜN · {profile.code}</small><h3>{shortName(product.title)}</h3></div><span><BadgeCheck size={15}/> Ürüne özel kodlar atandı</span></div>
        <div className="roastControl"><label><CalendarDays size={17}/> Roast Date <input type="date" value={roastDate} onChange={e=>updateDate(e.target.value)}/></label><div><small>BEST BEFORE · T.E.T.T.</small><b>{bestBefore?fmt(bestBefore):"Roast Date seçildiğinde hesaplanır"}</b><span>Roast Date + 1 takvim yılı</span></div></div>
        <div className="passportCodeFields"><label>Lot / Batch numarası<input value={lotValue} onChange={e=>setPassportCodes(s=>({...s,[selectedId]:{lot:e.target.value,certificate:certificateValue}}))} placeholder="Lot numarası"/></label><label>Sertifika numarası<input value={certificateValue} onChange={e=>setPassportCodes(s=>({...s,[selectedId]:{lot:lotValue,certificate:e.target.value}}))} placeholder="Sertifika numarası"/></label></div>
        <div className="passportPreview"><div className="passportTop"><div className="passportCertificate">✦<small>ULUSLARARASI<br/>KALİTE BELGESİ</small></div><div className="passportLogo"><b>FOR COFFEE</b><small>COFFEE ROASTING ACADEMY</small></div><div className="passportNatural">♧<small>%100<br/>DOĞAL İÇERİK</small></div></div><div className="passportProductHeading">{selectedImage&&<img src={selectedImage} alt={product.title}/>}<h2>{shortName(product.title)}</h2></div><p className="passportSub">SPECIALTY COFFEE · GRADE ONE QUALITY · PRODUCT CODE {profile.code}</p>
          <div className="passportInfo"><section><h4>TAT PROFİLİ</h4><div className="passportFlavorGrid">{splitFlavorNotes(profile.tasting).map((note,i)=><div className="passportFlavorItem" key={i}><span dangerouslySetInnerHTML={{__html:flavorIcon(note)}}/><b>{note}</b></div>)}</div></section><section><h4>MENŞEİ BİLGİLERİ</h4>{[["Ülke",profile.origin],["Bölge",profile.region],["Rakım",profile.altitude],["Çeşit",profile.variety],["Yöntem",profile.process]].map(([k,v])=><p key={k}><b>{k}</b><span>:</span>{v||"—"}</p>)}</section></div>
          <div className="passportRatings">{[["GÖVDE",profile.body],["ASİDİTE",profile.acidity],["KAVRUM",profile.roast]].map(([k,v])=><div key={k}><b>{k}</b><strong className="ratingDots">{ratingDots(v)}</strong><small>{v||"—"}</small></div>)}</div>
          <div className="passportGrind"><b>ÖĞÜTÜLME SEÇİMİ</b><span>{profile.grind||"Çekirdek · Espresso · Moka Pot · Filtre · French Press"}</span></div>
          <div className="passportDates"><div><small>ROAST DATE</small><b>{roastDate?fmt(roastDate):"—"}</b><small>BEST BEFORE</small><b>{bestBefore?fmt(bestBefore):"—"}</b></div><div><small>LOT / BATCH</small><b>{lotValue||"—"}</b><small>CERTIFICATE NO.</small><b>{certificateValue||"—"}</b></div></div>
          <div className="passportStorage"><b>SAKLAMA KOŞULLARI VE ÜRÜN KALİTESİ</b><p>Serin, kuru ve güneş ışığından uzak bir ortamda saklayınız. Nem, sıcak ve hava temasından koruyunuz; buzdolabında saklamayınız. Kullanım sonrası ambalajı sıkıca kapatınız.</p></div>
          <footer>www.forcoffeetr.com　 |　 @forcoffeetr　 |　 GRADE ONE QUALITY</footer>
        </div>
        <div className="passportActions"><button onClick={()=>printPassports(false)}><Printer size={16}/> PDF / Yazdır</button><button onClick={()=>product&&downloadPassportPng(product)}><FileDown size={16}/> PNG · 600 DPI indir</button><button onClick={()=>printPassports(true)} disabled={!products.length}>Tüm ürün pasaportlarını yazdır</button></div>
        <div className="fullStudioLaunch"><div><b>Gelişmiş Etiket Tasarım Stüdyosu</b><small>Katmanlar, sürükle-bırak, görsel kütüphanesi, şablonlar ve çok sayfalı A4 baskı.</small><small className="studioSyncStatus">Senkronizasyon: {studioSyncStatus}</small></div><button onClick={()=>setShowFullStudio(v=>!v)}>{showFullStudio?"Stüdyoyu kapat":"Stüdyoyu bu panelde aç"}</button><a href="https://project-setup-finch.lovable.app/" target="_blank" rel="noreferrer">Ayrı pencerede aç ↗</a></div>
        {showFullStudio&&<div className="fullStudioFrame"><iframe ref={studioFrameRef} title="For Coffee gelişmiş etiket tasarım stüdyosu" src="https://project-setup-finch.lovable.app/" allow="clipboard-read; clipboard-write; fullscreen" loading="lazy"/><p>Gömülü ekran açılmazsa <a href="https://project-setup-finch.lovable.app/" target="_blank" rel="noreferrer">gelişmiş stüdyoyu ayrı pencerede açın.</a></p></div>}
      </div>:<div className="passportEmpty">Ürün pasaportunu görüntülemek için ürün kataloğunu yükleyin.</div>}
    </div>
  </section>;
}
