"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, CalendarDays, FileBadge, Package, Printer, Search } from "lucide-react";

type Product = { groupId: string; title: string; variants?: any[]; [key: string]: any };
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
["Colombia Supremo","FC-SO01","FC-LOT-001","FC-QC-001","Kolombiya","Huila","1.400–1.900 m","Arabica · Caturra / Castillo","Yıkanmış","Karamel, sütlü çikolata, fındık, tatlı bitiş","4/5 · Dolgun","3/5 · Dengeli","Orta"],
["Costa Rica Tarrazu","FC-SO00","FC-LOT-002","FC-QC-002","Kosta Rika","Tarrazu","1.200–1.900 m","Arabica · Caturra / Catuai","Yıkanmış","Karamel, kuru meyve, narenciye, badem","3/5 · Orta","4/5 · Canlı","Orta"],
["Kafeinsiz Turk Kahvesi","FC-KS13","FC-LOT-003","FC-QC-003","Harman","Türk kahvesi için seçilmiş kahveler","Değişken","Arabica ağırlıklı harman","Kafeinsizleştirilmiş","Kakao, karamel, fındık, kadifemsi tatlılık","4/5 · Dolgun","2/5 · Yumuşak","Orta-koyu"],
["Etiyopya Sidamo","FC-SO02","FC-LOT-004","FC-QC-004","Etiyopya","Sidama","1.500–2.200 m","Arabica · Yerel heirloom çeşitleri","Yıkanmış / doğal lota göre","Çiçeksi, mandalina, bal, şeftali","3/5 · İpeksi","5/5 · Canlı","Açık-orta"],
["Guatemala Antigua","FC-SO03","FC-LOT-005","FC-QC-005","Guatemala","Antigua","1.500–1.700 m","Arabica · Bourbon / Caturra / Catuai","Yıkanmış","Sütlü çikolata, karamel, portakal, kavrulmuş fındık","4/5 · Dolgun","3/5 · Dengeli","Orta"],
["Jamaika Mavi Dagi","FC-SO04","FC-LOT-006","FC-QC-006","Jamaika","Blue Mountains","900–1.700 m","Arabica · Typica","Yıkanmış","Çikolata, fındık, hafif çiçeksi, tatlı krema","3/5 · İpeksi","3/5 · Dengeli","Orta"],
["Kenya AA","FC-SO05","FC-LOT-007","FC-QC-007","Kenya","AA sınıfı lot · bölge lota göre değişir","1.500–2.100 m","Arabica · SL28 / SL34 / Ruiru 11","Yıkanmış","Siyah frenk üzümü, kırmızı meyve, greyfurt, şekerli tatlılık","3/5 · Orta","5/5 · Belirgin","Açık-orta"],
["Moka Pot Karisimi","FC-HR10","FC-LOT-008","FC-QC-008","Çoklu menşei harmanı","For Coffee Moka Pot harmanı","Değişken","Arabica harmanı","Harman","Acı kakao, karamel, kavrulmuş fındık, hafif odunsu","5/5 · Yoğun","2/5 · Düşük","Orta-koyu"],
["Nikaragua Altini","FC-SO06","FC-LOT-009","FC-QC-009","Nikaragua","Bölge lota göre değişir","1.000–1.700 m","Arabica · Caturra / Bourbon","Yıkanmış","Yasemin, narenciye, karamel, fındık","3/5 · Orta","4/5 · Dengeli-canlı","Açık-orta"],
["Peru Eko Ormani","FC-SO00","FC-LOT-010","FC-QC-010","Peru","Üretici lotuna göre","1.200–2.000 m","Arabica · Typica / Caturra / Bourbon","Yıkanmış","Portakal, ceviz, kakao, yumuşak tatlılık","3/5 · Orta","3/5 · Dengeli","Orta"],
["Peru Organik Kafeinsiz Kahve","FC-KS14","FC-LOT-011","FC-QC-011","Peru","Üretici lotuna göre","Üretici lotuna göre","Arabica","Kafeinsizleştirilmiş","Kakao, hafif karamel, yumuşak kuruyemiş, temiz bitiş","3/5 · Orta","2/5 · Yumuşak","Orta"],
["Peru Papagayo 1. Sinif","FC-SO07","FC-LOT-012","FC-QC-012","Peru","Papagayo · tedarikçi lot adı","Üretici lotuna göre","Arabica · lot bilgisine göre","Yıkanmış · lot bilgisine göre","Tatlılık, odunsu, fındık, vanilya","4/5 · Orta-dolgun","3/5 · Dengeli","Orta"],
["Ozel Espresso Karisimi","FC-HR11","FC-LOT-013","FC-QC-013","Çoklu menşei harmanı","For Coffee espresso harmanı","Değişken","Arabica harmanı","Harman","Çikolata, karamel, hafif fındık, tatlı bitiş","5/5 · Dolgun","2/5 · Dengeli-düşük","Orta-koyu"],
["Ozel Filtre Karisimi","FC-HR12","FC-LOT-014","FC-QC-014","Çoklu menşei harmanı","For Coffee filtre harmanı","Değişken","Arabica harmanı","Harman","Kırmızı meyve, çikolata, karamel, yumuşak içim","3/5 · Orta","4/5 · Canlı","Açık-orta"],
["Sumatra Mavisi Batak","FC-SO08","FC-LOT-015","FC-QC-015","Endonezya","Sumatra · Batak","1.000–1.600 m","Arabica · Typica / Catimor","Giling Basah · Islak kabuk","Acı çikolata, toprak, sedir, baharat","5/5 · Çok dolgun","2/5 · Düşük","Orta-koyu"],
["Uganda Bigusi","FC-SO09","FC-LOT-016","FC-QC-016","Uganda","Bugisu · Mount Elgon","1.200–2.200 m","Arabica · Typica / SL14 / SL28","Yıkanmış","Kakao, bitter çikolata, hafif narenciye, kavrulmuş fındık","4/5 · Dolgun","3/5 · Dengeli","Orta"],
["Honduras","FC-SO00","FC-LOT-017","FC-QC-017","Honduras","Üretici lotuna göre","1.000–1.700 m","Arabica · Catuai / Bourbon / Caturra","Yıkanmış","Sütlü çikolata, bal, karamel, ceviz","4/5 · Orta-dolgun","3/5 · Dengeli","Orta"],
["Colombia Huila","FC-SO00","FC-LOT-018","FC-QC-018","Kolombiya","Huila","1.400–2.000 m","Arabica · Caturra / Castillo","Yıkanmış","Çikolata, karamel, kırmızı elma, fındık","4/5 · Orta-dolgun","3/5 · Dengeli","Orta"],
["Espresso African Gold","FC-SO00","FC-LOT-019","FC-QC-019","Çoklu Afrika menşei","Afrika kökenli kahveler harmanı","Değişken","Arabica harmanı","Harman","Çikolata, karamel, fındık, canlı parlak asidite","4/5 · Orta-dolgun","4/5 · Canlı","Orta"]
];
const normalizeName = (v:string) => v.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g," ").trim();
function getPassportData(p:Product):PassportData {
  const title=normalizeName(p.title);
  const row=PASSPORT_ROWS.find(r=>title.includes(normalizeName(r[0])) || normalizeName(r[0]).includes(title));
  if (!row) return {code:"FC-SO00",lot:"FC-LOT-000",certificate:"FC-QC-000",origin:"Menşei düzenlenmeli",region:"Bölge düzenlenmeli",altitude:"—",variety:"Arabica · kontrol edilmeli",process:"—",tasting:"Tadım notu eklenmeli",body:"—",acidity:"—",roast:"Orta",grind:"Çekirdek · Espresso · Moka Pot · Filtre · French Press"};
  return {code:row[1],lot:row[2],certificate:row[3],origin:row[4],region:row[5],altitude:row[6],variety:row[7],process:row[8],tasting:row[9],body:row[10],acidity:row[11],roast:row[12],grind:"Çekirdek · Espresso · Moka Pot · Filtre · French Press"};
}


export default function ProductPassportCenter({ products, onLoadProducts, busy = false }: Props) {
  const [search,setSearch] = useState("");
  const [selected,setSelected] = useState("");
  const [roastDates,setRoastDates] = useState<Record<string,string>>({});
  const product = products.find(p=>p.groupId===selected) || products[0];
  const selectedId = product?.groupId || "";
  const [loaded,setLoaded] = useState(false);
  useEffect(()=>{
    try {
      const saved = localStorage.getItem("forcoffee-product-passport-roast-dates");
      if (saved) setRoastDates(JSON.parse(saved));
    } catch {}
    setLoaded(true);
  },[]);
  useEffect(()=>{
    if (loaded) try { localStorage.setItem("forcoffee-product-passport-roast-dates",JSON.stringify(roastDates)); } catch {}
  },[roastDates,loaded]);
  const filtered = useMemo(()=>products.filter(p=>p.title.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))),[products,search]);
  const roastDate = roastDates[selectedId] || "";
  const bestBefore = addOneYear(roastDate);
  const profile = product ? {
    origin:pick(product,["origin","country","menşei","ulke","countryOfOrigin"]),
    region:pick(product,["region","bolge","bölge"]),
    altitude:pick(product,["altitude","rakim","rakım"]),
    variety:pick(product,["variety","variete","çeşit","cesit"]),
    process:pick(product,["process","processingMethod","yontem","yöntem"]),
    tasting:pick(product,["tastingNotes","flavorNotes","tadimNotlari","tadım notları"]),
    body:pick(product,["body","govde","gövde"]),
    acidity:pick(product,["acidity","asidite"]),
    roast:pick(product,["roastLevel","roast","kavrum"]),
    lot:pick(product,["lot","batch","lotNumber"]),
    certificate:pick(product,["certificate","certificateNumber","sertifika"]),
    grind:pick(product,["grindOptions","grind","ogutum","öğütüm"]),
    weight:pick(product,["weight","gramaj","netWeight"]) || "Ürün varyantından seçilir",
  } : null;
  function updateDate(value:string) {
    if (!selectedId) return;
    setRoastDates(s=>({...s,[selectedId]:value}));
  }
  function printPassports(all=false) {
    const list = all ? products : product ? [product] : [];
    if (!list.length) return;
    const popup=window.open("","_blank");
    if(!popup){alert("Yazdırma penceresi açılamadı. Açılır pencerelere izin verin.");return;}
    const docs=list.map(p=>{
      const date=roastDates[p.groupId]||"";
      const expiry=addOneYear(date);
      const rows=[
        ["Ülke",pick(p,["origin","country","menşei","ulke","countryOfOrigin"])],
        ["Bölge",pick(p,["region","bolge","bölge"])],
        ["Rakım",pick(p,["altitude","rakim","rakım"])],
        ["Çeşit",pick(p,["variety","variete","çeşit","cesit"])],
        ["Yöntem",pick(p,["process","processingMethod","yontem","yöntem"])]
      ];
      const flavor=pick(p,["tastingNotes","flavorNotes","tadimNotlari","tadım notları"]);
      const ratings=[["GÖVDE",pick(p,["body","govde","gövde"])],["ASİDİTE",pick(p,["acidity","asidite"])],["KAVRUM",pick(p,["roastLevel","roast","kavrum"])]];
      const grind=pick(p,["grindOptions","grind","ogutum","öğütüm"]);
      const lot=pick(p,["lot","batch","lotNumber"]);
      const cert=pick(p,["certificate","certificateNumber","sertifika"]);
      return `<article class="passport">
        <header><div class="brand"><div class="mark">FC</div><div><b>FOR COFFEE</b><small>COFFEE ROASTING ACADEMY</small></div></div><div class="seal">✦<small>FOR COFFEE<br/>QUALITY</small></div></header>
        <h1>${safe(p.title)}</h1><div class="subtitle">SPECIALTY COFFEE · GRADE ONE QUALITY</div>
        <div class="two"><section class="taste"><h2>TAT PROFİLİ</h2><div class="tasteBody">${safe(flavor||"Tadım notu eklenmemiş")}</div></section><section class="origin"><h2>MENŞEİ BİLGİLERİ</h2>${rows.map(([k,v])=>`<p><b>${k}</b><span>:</span><strong>${safe(v||"Bilgi eklenmemiş")}</strong></p>`).join("")}</section></div>
        <section class="ratings">${ratings.map(([k,v])=>`<div><b>${k}</b><strong>${safe(v||"—")}</strong></div>`).join("")}</section>
        <section class="grind"><h2>ÖĞÜTÜLME SEÇİMİ</h2><p>${safe(grind||"Çekirdek / Espresso / Moka Pot / Filtre / French Press")}</p></section>
        <div class="dates"><section><small>ROAST DATE</small><b>${safe(date?fmt(date):"TARİH SEÇİLMEDİ")}</b><small>BEST BEFORE · T.E.T.T.</small><b>${safe(expiry?fmt(expiry):"ROAST DATE + 1 YIL")}</b></section><section><small>LOT / BATCH</small><b>${safe(lot||"—")}</b><small>CERTIFICATE</small><b>${safe(cert||"—")}</b></section></div>
        <section class="storage"><h2>SAKLAMA KOŞULLARI VE ÜRÜN KALİTESİ</h2><p>Serin, kuru ve güneş ışığından uzak bir ortamda saklayınız. Nem, sıcak ve hava temasından koruyunuz; buzdolabında saklamayınız. Kullanım sonrası ambalajı sıkıca kapatınız.</p></section>
        <footer>www.forcoffeetr.com　 |　 @forcoffeetr　 |　 GRADE ONE QUALITY</footer>
      </article>`;
    }).join("");
    popup.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>For Coffee · Ürün Pasaportu</title><style>
      @page{size:A4;margin:8mm}*{box-sizing:border-box}body{margin:0;font-family:Georgia,serif;color:#17191d}.passport{width:194mm;min-height:280mm;border:1.2px solid #1c2228;border-radius:5mm;padding:7mm;margin:0 auto 8mm;display:flex;flex-direction:column;gap:4mm;break-after:page}.passport:last-child{break-after:auto}
      header{display:flex;justify-content:space-between;align-items:center}.brand{display:flex;align-items:center;gap:4mm}.mark{width:17mm;height:17mm;border:1px solid #b49a62;border-radius:3mm;display:grid;place-items:center;font:bold 18pt Arial;color:#a4874f}.brand b{font:900 22pt Arial;letter-spacing:1px;display:block}.brand small{font:700 7pt Arial;letter-spacing:2px;display:block;border-top:1px solid #aaa;padding-top:1mm}.seal{width:23mm;height:23mm;border:2px double #b49a62;border-radius:50%;display:grid;place-content:center;text-align:center;color:#9c7d42;font-size:17pt}.seal small{font:bold 5pt Arial;line-height:1.3}h1{text-align:center;font:bold 25pt Georgia;margin:0;text-transform:uppercase}.subtitle{text-align:center;color:#997c45;font:bold 8pt Arial;letter-spacing:2px;margin-top:-3mm}
      .two{display:grid;grid-template-columns:.8fr 1.2fr;gap:4mm}.two section{border:1.5px solid #b49a62;border-radius:5mm;overflow:hidden;min-height:49mm}.two h2,.grind h2,.storage h2{margin:0;background:#26343c;color:#fff;text-align:center;padding:2.5mm;font:bold 11pt Arial;letter-spacing:.5px}.tasteBody{padding:7mm;font-size:13pt;line-height:1.5;min-height:35mm}.origin p{display:grid;grid-template-columns:29mm 5mm 1fr;gap:2mm;margin:0;padding:2mm 4mm;border-bottom:1px solid #ddd;font-size:11pt}.origin p:last-child{border:0}.origin strong{font-weight:600}
      .ratings{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid #20252a;border-radius:4mm;padding:4mm}.ratings div{text-align:center;border-right:1px solid #bbb;display:grid;gap:2mm}.ratings div:last-child{border:0}.ratings b{font-size:11pt}.ratings strong{font:700 10pt Arial;color:#997c45}
      .grind{border:1px solid #222;border-radius:4mm;overflow:hidden}.grind p{text-align:center;padding:3mm;margin:0;font-size:11pt}
      .dates{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.dates section{border:1px solid #222;border-radius:4mm;padding:4mm;display:grid;grid-template-columns:1fr;gap:1.5mm}.dates small{font:bold 9pt Arial;letter-spacing:.5px}.dates b{font:bold 14pt Arial;border-bottom:1px solid #bbb;padding-bottom:2mm}.storage{border:1px solid #222;border-radius:4mm;overflow:hidden}.storage p{font-size:10pt;line-height:1.45;text-align:center;padding:3mm 5mm;margin:0}.passport footer{margin-top:auto;border-top:1px solid #b49a62;padding-top:3mm;text-align:center;font:bold 8pt Arial;letter-spacing:1px}
      @media screen{body{background:#e8e9eb;padding:12px}.passport{background:white;box-shadow:0 2px 15px #0002}}@media print{body{background:white}.passport{margin:0}}
    </style></head><body>${docs}<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`);
    popup.document.close();
  }
  return <section className="passportCenter">
    <div className="passportIntro"><div><small>FOR COFFEE · PRODUCT IDENTITY</small><h2>Ürün Pasaportları</h2><p>Ürün bilgileri sabit kalır. Her kavrumda yalnızca Roast Date güncellenir.</p></div><button onClick={onLoadProducts} disabled={busy}><Package size={16}/>{busy?"Yükleniyor…":"Trendyol ürünlerini getir"}</button></div>
    <div className="passportLayout">
      <aside className="passportList"><h3>Ürün kataloğu</h3><label><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Kahve ara…"/></label>{filtered.map(p=><button key={p.groupId} className={(selectedId===p.groupId)?"active":""} onClick={()=>setSelected(p.groupId)}>{p.title}<small>{p.variants?.length||0} varyant</small></button>)}{!filtered.length&&<p>Ürün bulunamadı.</p>}</aside>
      {product&&profile?<div className="passportEditor">
        <div className="passportEditorHead"><div><small>SEÇİLİ ÜRÜN</small><h3>{product.title}</h3></div><span><BadgeCheck size={15}/> Ürün bilgileri sabit</span></div>
        <div className="roastControl"><label><CalendarDays size={17}/> Roast Date <input type="date" value={roastDate} onChange={e=>updateDate(e.target.value)}/></label><div><small>BEST BEFORE · T.E.T.T.</small><b>{bestBefore?fmt(bestBefore):"Roast Date seçildiğinde hesaplanır"}</b><span>Roast Date + 1 takvim yılı</span></div></div>
        <div className="passportPreview"><div className="passportLogo"><b>FOR COFFEE</b><small>COFFEE ROASTING ACADEMY</small></div><div className="passportBadge">✦<small>QUALITY<br/>CERTIFICATE</small></div><h2>{product.title}</h2><p className="passportSub">SPECIALTY COFFEE · GRADE ONE QUALITY</p>
          <div className="passportInfo"><section><h4>TAT PROFİLİ</h4><p>{profile.tasting||"Tadım bilgisi eklenmemiş"}</p></section><section><h4>MENŞEİ BİLGİLERİ</h4>{[["Ülke",profile.origin],["Bölge",profile.region],["Rakım",profile.altitude],["Çeşit",profile.variety],["Yöntem",profile.process]].map(([k,v])=><p key={k}><b>{k}</b><span>:</span>{v||"—"}</p>)}</section></div>
          <div className="passportRatings">{[["GÖVDE",profile.body],["ASİDİTE",profile.acidity],["KAVRUM",profile.roast]].map(([k,v])=><div key={k}><b>{k}</b><strong>{v||"—"}</strong></div>)}</div>
          <div className="passportGrind"><b>ÖĞÜTÜLME SEÇİMİ</b><span>{profile.grind||"Çekirdek · Espresso · Moka Pot · Filtre · French Press"}</span></div>
          <div className="passportDates"><div><small>ROAST DATE</small><b>{roastDate?fmt(roastDate):"—"}</b><small>BEST BEFORE</small><b>{bestBefore?fmt(bestBefore):"—"}</b></div><div><small>LOT / BATCH</small><b>{profile.lot||"—"}</b><small>CERTIFICATE</small><b>{profile.certificate||"—"}</b></div></div>
          <div className="passportStorage"><b>SAKLAMA KOŞULLARI VE ÜRÜN KALİTESİ</b><p>Serin, kuru ve güneş ışığından uzak bir ortamda saklayınız. Nem, sıcak ve hava temasından koruyunuz; buzdolabında saklamayınız. Kullanım sonrası ambalajı sıkıca kapatınız.</p></div>
          <footer>www.forcoffeetr.com　 |　 @forcoffeetr　 |　 GRADE ONE QUALITY</footer>
        </div>
        <div className="passportActions"><button onClick={()=>printPassports(false)} disabled={!roastDate}><Printer size={16}/> Bu pasaportu yazdır</button><button onClick={()=>printPassports(true)} disabled={!products.length}>Tüm ürün pasaportlarını yazdır</button></div>
      </div>:<div className="passportEmpty">Ürün pasaportunu görüntülemek için ürün kataloğunu yükleyin.</div>}
    </div>
  </section>;
}
