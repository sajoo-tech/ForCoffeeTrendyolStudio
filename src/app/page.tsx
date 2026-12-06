"use client";
import { useEffect, useState } from "react";
import { Activity, ArrowDownToLine, CheckCircle2, ChevronRight, CircleAlert, ClipboardList, Command, Database, Eye, Loader2, Package, RefreshCw, Search, ShieldCheck, ShoppingBag, Sparkles, Upload, X } from "lucide-react";

type Variant = { barcode?:string; title?:string; stockCode?:string; quantity?:number; salePrice?:number; listPrice?:number; attributes?:any[]; [key:string]:any };\ntype Product = { groupId:string; title:string; variantCount:number; totalStock:number; minPrice?:number|null; maxPrice?:number|null; variants:Variant[]; [key:string]:any };
type Order = { orderNumber?:string; shipmentPackageId?:number; status?:string; customerFirstName?:string; customerLastName?:string; packageTotalPrice?:number; orderDate?:number; lines?:any[]; [key:string]:any };
const money=(n:any)=>Number.isFinite(Number(n))?new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY"}).format(Number(n)):"—";
export default function Home(){
 const [tab,setTab]=useState("Genel Bakış");
 const [connection,setConnection]=useState("Kontrol ediliyor");
 const [connected,setConnected]=useState(false);
 const [products,setProducts]=useState<Product[]>([]);\n const [groupStock,setGroupStock]=useState<Record<string,string>>({});\n const [groupSearch,setGroupSearch]=useState("");
 const [orders,setOrders]=useState<Order[]>([]);
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [command,setCommand]=useState("");
 const [barcode,setBarcode]=useState("");
 const [quantity,setQuantity]=useState("");
 const [salePrice,setSalePrice]=useState("");
 const [listPrice,setListPrice]=useState("");
 const [preview,setPreview]=useState<any>(null);
 const [confirmText,setConfirmText]=useState("");
 useEffect(()=>{testConnection()},[]);
 async function testConnection(){setBusy("connection");setError("");try{const r=await fetch("/api/trendyol/connection");const d=await r.json();setConnected(Boolean(d.ok));setConnection(d.ok?"Bağlandı":d.message||"Bağlantı kurulamadı");}catch{setConnected(false);setConnection("Bağlantı kontrol edilemedi");}finally{setBusy("");}}
 async function queryProducts(){setBusy("products");setError("");setMessage("");try{const r=await fetch("/api/trendyol/products?page=0&size=100");const d=await r.json();if(!r.ok)throw new Error(d.error||"Ürünler alınamadı");const list=Array.isArray(d)?d:(d.content||d.products||d.items||[]);setProducts(list);setTab("Ürünler");setMessage(`${list.length} ana ürün ve ${Number(d.totalVariants||list.reduce((n:number,p:Product)=>n+p.variants.length,0))} varyant getirildi.`);}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function prepareGroupStock(product:Product){
  const raw=groupStock[product.groupId]??"";
  if(!raw.trim()) { setError("Bu ana ürün için uygulanacak stok adedini gir."); return; }
  const qty=Number(raw);
  if(!Number.isInteger(qty)||qty<0){setError("Stok adedi sıfır veya üzeri tam sayı olmalı.");return;}
  const unique=[...new Set(product.variants.map(v=>String(v.barcode||"").trim()).filter(Boolean))];
  if(!unique.length){setError("Bu ana ürünün güncellenebilir barkodlu varyantı bulunamadı.");return;}
  setBusy("prepare");setError("");setMessage("");setPreview(null);
  try{
   const changes=unique.map(barcode=>({barcode,quantity:qty}));
   const r=await fetch("/api/operations/prepare",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({changes})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Toplu stok önizlemesi hazırlanamadı.");
   setPreview({...d,groupTitle:product.title,groupVariantCount:unique.length,groupStock:qty});setConfirmText("");
  }catch(e:any){setError(e.message);}finally{setBusy("");}
 }
 async function queryOrders(){setBusy("orders");setError("");setMessage("");try{const r=await fetch("/api/trendyol/orders?page=0&size=50&status=Created");const d=await r.json();if(!r.ok)throw new Error(d.error||"Siparişler alınamadı");const list=d.content||[];setOrders(list);setTab("Siparişler");setMessage(`${list.length} sipariş paketi getirildi.`);}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function prepare(){setBusy("prepare");setError("");setMessage("");setPreview(null);try{if(!barcode.trim())throw new Error("Ürün barkodu gerekli.");const change:any={barcode:barcode.trim()};if(quantity.trim()!=="")change.quantity=Number(quantity);if(salePrice.trim()!=="")change.salePrice=Number(salePrice);if(listPrice.trim()!=="")change.listPrice=Number(listPrice);const r=await fetch("/api/operations/prepare",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({changes:[change]})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Önizleme hazırlanamadı");setPreview(d);setConfirmText("");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function apply(){if(!preview)return;setBusy("apply");setError("");setMessage("");try{const r=await fetch("/api/operations/apply",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:preview.token,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"İşlem uygulanamadı");setMessage("İşlem Trendyol'a gönderildi. Batch işlem sonucunu takip etmelisin.");setPreview(null);setConfirmText("");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 const nav=[["Genel Bakış",Activity],["Sorgula",Search],["Hazırla",ClipboardList],["Ürünler",Package],["Siparişler",ShoppingBag]];
 return <main className="studio">
 <aside className="studioSide"><div className="studioBrand"><b>FOR COFFEE</b><small>STORE STUDIO</small></div><div className="studioAccount"><i className={connected?"dot on":"dot"}/><div><b>Trendyol mağazası</b><small>{connection}</small></div></div><nav>{nav.map(([n,I]:any)=><button key={n} onClick={()=>setTab(n)} className={tab===n?"active":""}><I size={19}/>{n}<ChevronRight size={16}/></button>)}</nav><div className="studioSafety"><ShieldCheck/><b>Güvenli işlem</b><span>Onaysız değişiklik gönderilmez.</span></div></aside>
 <section className="studioMain"><header className="studioHeader"><div><small>FOR COFFEE / TRENDYOL OPERATIONS</small><h1>{tab}</h1></div><button className="refresh" onClick={testConnection}><RefreshCw size={17}/> Bağlantıyı test et</button></header>
 <div className="studioContent">
 <section className="studioHero"><div><small>GRADE ONE QUALITY · STORE CONTROL</small><h2>Mağaza operasyonları.<br/><em>Üç adımda, kontrol sende.</em></h2><p>Önce veriyi sorgula. Değişikliği hazırla. Son kararı sen ver.</p></div><div className="heroSeal">FC<span>STORE STUDIO</span></div></section>
 <div className="steps"><div className="step active"><b>01</b><strong>Sorgula</strong><span>Oku ve analiz et</span></div><div className="step"><b>02</b><strong>Hazırla</strong><span>Önizleme oluştur</span></div><div className="step"><b>03</b><strong>Uygula</strong><span>Açık onayla gönder</span></div></div>
 {error&&<div className="notice error"><CircleAlert/>{error}<button onClick={()=>setError("")}><X size={16}/></button></div>}
 {message&&<div className="notice success"><CheckCircle2/>{message}<button onClick={()=>setMessage("")}><X size={16}/></button></div>}
 <section className="connectionPanel"><div><small>API BAĞLANTISI</small><h3>{connected?"Trendyol bağlantısı aktif":"Trendyol bağlantısı bekleniyor"}</h3><p>{connection}</p></div><span className={connected?"connectionBadge good":"connectionBadge"}>{busy==="connection"?<Loader2 className="spin"/>:connected?<CheckCircle2/>:<CircleAlert/>}{busy==="connection"?"Kontrol":connected?"Bağlandı":"Kontrol gerekli"}</span></section>
 {tab==="Genel Bakış"||tab==="Sorgula"? <section className="stagePanel"><div className="stageTitle"><span>01 / SORGULA</span><h3>Veriyi oku, raporla, analiz et.</h3><p>Bu işlemler Trendyol mağazasında değişiklik yapmaz.</p></div><div className="queryActions"><button onClick={queryProducts} disabled={!!busy}><Package/>{busy==="products"?"Ürünler alınıyor":"Ürünleri getir"}</button><button onClick={queryOrders} disabled={!!busy}><ShoppingBag/>{busy==="orders"?"Siparişler alınıyor":"Son siparişleri getir"}</button><button onClick={testConnection} disabled={!!busy}><Activity/>Bağlantıyı doğrula</button></div></section>:null}
 {tab==="Genel Bakış"||tab==="Hazırla"? <section className="stagePanel"><div className="stageTitle"><span>02 / HAZIRLA</span><h3>Değişikliği önizle.</h3><p>Barkod ile ürün seç; yeni stok ve fiyat değerlerini gir. Henüz hiçbir veri gönderilmez.</p></div><div className="prepareGrid"><label className="wide">Ürün barkodu<input value={barcode} onChange={e=>setBarcode(e.target.value)} placeholder="Trendyol ürün barkodu"/></label><label>Yeni stok<input inputMode="numeric" value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Örn. 35"/></label><label>Yeni satış fiyatı (₺)<input inputMode="decimal" value={salePrice} onChange={e=>setSalePrice(e.target.value)} placeholder="Örn. 549"/></label><label>Yeni liste fiyatı (₺)<input inputMode="decimal" value={listPrice} onChange={e=>setListPrice(e.target.value)} placeholder="İsteğe bağlı"/></label><button className="primaryAction wide" onClick={prepare} disabled={!!busy}>{busy==="prepare"?<Loader2 className="spin"/>:<Eye/>}Önizlemeyi hazırla</button></div></section>:null}
 {preview&&<section className="previewPanel"><div className="stageTitle"><span>ÖNİZLEME · {preview.previewId.slice(0,8)}</span><h3>{preview.groupTitle?`${preview.groupTitle} — tüm varyantlar`:"Gönderilecek değişiklikler"}</h3><p>{preview.groupVariantCount?`${preview.groupVariantCount} barkodun her birine ${preview.groupStock} adet stok atanacak.`:""}</p><p>{preview.warning}</p></div><div className="previewRows">{preview.changes.map((c:any)=><div key={c.barcode}><b>{c.barcode}</b>{c.quantity!==undefined&&<span>Stok: <strong>{c.quantity}</strong></span>}{c.salePrice!==undefined&&<span>Satış fiyatı: <strong>{money(c.salePrice)}</strong></span>}{c.listPrice!==undefined&&<span>Liste fiyatı: <strong>{money(c.listPrice)}</strong></span>}</div>)}</div><p className="expiry">Önizleme {new Date(preview.expiresAt).toLocaleTimeString("tr-TR")} saatine kadar geçerli.</p><label className="confirmLine"><input type="checkbox" checked={confirmText==="ONAYLIYORUM"} onChange={e=>setConfirmText(e.target.checked?"ONAYLIYORUM":"")}/> Bu değişiklikleri Trendyol'a göndermek istediğimi onaylıyorum.</label><button className="applyAction" disabled={confirmText!=="ONAYLIYORUM"||!!busy} onClick={apply}>{busy==="apply"?<Loader2 className="spin"/>:<Upload/>}Onayla ve uygula</button><button className="cancelAction" onClick={()=>setPreview(null)}>Vazgeç</button></section>}
 {tab==="Genel Bakış"||tab==="Ürünler"?<section className="dataPanel"><div className="dataHead"><div><small>SORGULAMA SONUCU</small><h3>Ürünler <span>{products.length}</span></h3></div><button onClick={queryProducts}><RefreshCw/>Yenile</button></div>{products.length? <div className="productGroups">
 <div className="groupToolbar"><input value={groupSearch} onChange={e=>setGroupSearch(e.target.value)} placeholder="Ana ürün adına göre ara..."/><span>{products.filter(p=>p.title.toLocaleLowerCase("tr-TR").includes(groupSearch.toLocaleLowerCase("tr-TR"))).length} ana ürün</span></div>
 {products.filter(p=>p.title.toLocaleLowerCase("tr-TR").includes(groupSearch.toLocaleLowerCase("tr-TR"))).map((p)=><details className="productGroup" key={p.groupId}>
  <summary><div className="groupName"><b>{p.title}</b><small>{p.variantCount} varyant · Toplam stok {p.totalStock}</small></div><div className="groupPrice">{p.minPrice&&p.maxPrice&&p.minPrice!==p.maxPrice?money(p.minPrice)+" – "+money(p.maxPrice):money(p.minPrice||p.maxPrice)}</div><span className="groupChevron">⌄</span></summary>
  <div className="variantList"><div className="variantHead"><span>Varyant / öğütüm</span><span>Barkod</span><span>Stok</span><span>Fiyat</span></div>
  {p.variants.map((v,i)=><div className="variantRow" key={v.barcode||i}><span>{(v.attributes||[]).map((a:any)=>a.value||a.attributeValue||a.name).filter(Boolean).join(" · ")||v.stockCode||"Varyant"}</span><code>{v.barcode||"Barkod yok"}</code><b>{v.quantity??"—"}</b><b>{money(v.salePrice)}</b></div>)}</div>
  <div className="groupBulk"><div><b>Bu ana ürünün tüm varyantlarına aynı stoğu ata</b><small>Girilen sayı her barkoda ayrı ayrı uygulanır. Örn. 10 → her varyantın stoğu 10 olur.</small></div><div className="bulkControls"><input inputMode="numeric" value={groupStock[p.groupId]??""} onChange={e=>setGroupStock(s=>({...s,[p.groupId]:e.target.value}))} placeholder="Yeni stok"/><button onClick={()=>prepareGroupStock(p)} disabled={!!busy}>{busy==="prepare"?"Hazırlanıyor…":"Tüm varyantlara uygula"}</button></div></div>
 </details>)}
 </div>:<p className="empty">Henüz ürün sorgulanmadı. Sorgula bölümünden ürünleri getir.</p>}</section>:null}
 {tab==="Genel Bakış"||tab==="Siparişler"?<section className="dataPanel"><div className="dataHead"><div><small>SORGULAMA SONUCU</small><h3>Yeni siparişler <span>{orders.length}</span></h3></div><button onClick={queryOrders}><RefreshCw/>Yenile</button></div>{orders.length?<div className="tableWrap"><table><thead><tr><th>Sipariş no</th><th>Müşteri</th><th>Tutar</th><th>Paket</th></tr></thead><tbody>{orders.map((o,i)=><tr key={o.shipmentPackageId||i}><td>{o.orderNumber||"—"}</td><td>{[o.customerFirstName,o.customerLastName].filter(Boolean).join(" ")||"—"}</td><td>{money(o.packageTotalPrice)}</td><td>{o.shipmentPackageId||"—"}</td></tr>)}</tbody></table></div>:<p className="empty">Henüz sipariş sorgulanmadı. Sorgula bölümünden son siparişleri getir.</p>}</section>:null}
 <section className="policy"><ShieldCheck/><div><b>Uygulama güvenliği</b><p>Sorgula salt okunurdur. Hazırla yalnızca 10 dakika geçerli imzalı bir önizleme üretir. Uygula için ayrıca açık onay gerekir.</p></div></section>
 <footer className="studioFooter"><span>FOR COFFEE STORE STUDIO</span><span>GRADE ONE QUALITY</span></footer>
 </div></section></main>
}
