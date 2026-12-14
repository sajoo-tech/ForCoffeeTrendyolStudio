"use client";
import { useEffect, useRef, useState } from "react";
import { Activity, ArrowDownToLine, CheckCircle2, ChevronRight, CircleAlert, ClipboardList, Command, Database, Eye, Loader2, Package, RefreshCw, Search, ShieldCheck, ShoppingBag, Sparkles, Upload, X, Printer, Gauge, FileBadge } from "lucide-react";
import SellerOverview, { SellerOverviewHeader } from "../components/SellerOverview";
import SellerMobileNav from "../components/SellerMobileNav";
import BusinessControlCenter from "../components/BusinessControlCenter";
import CustomerQuestionDesk from "../components/CustomerQuestionDesk";
import LabelStudioModule from "../components/LabelStudioModule";

type Variant = { barcode?:string; title?:string; stockCode?:string; quantity?:number; salePrice?:number; listPrice?:number; attributes?:any[]; [key:string]:any };
type Product = { groupId:string; title:string; variantCount:number; totalStock:number; minPrice?:number|null; maxPrice?:number|null; variants:Variant[]; [key:string]:any };
type Order = { orderNumber?:string; shipmentPackageId?:number; status?:string; customerFirstName?:string; customerLastName?:string; packageTotalPrice?:number; orderDate?:number; lines?:any[]; [key:string]:any };
const APP_RELEASE_DATE="07/12/2026";
const APP_RELEASE_VERSION="V1.4"; // Aynı tarihte sürüm numarasını bir artır; yeni günde V1.1 ile başlat.
const dateInputValue=(date:Date)=>{const y=date.getFullYear();const m=String(date.getMonth()+1).padStart(2,"0");const d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`;};
const calendarDaysBetween=(start:string,end:string)=>{const a=start.split("-").map(Number),b=end.split("-").map(Number);if(a.length!==3||b.length!==3||!a.every(Number.isFinite)||!b.every(Number.isFinite))return 0;return Math.round((Date.UTC(b[0],b[1]-1,b[2])-Date.UTC(a[0],a[1]-1,a[2]))/86400000)+1;};
const money=(n:any)=>Number.isFinite(Number(n))?new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY"}).format(Number(n)):"—";
const printEscape=(value:any)=>String(value??"—").replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]||char));
const defaultPrintDesign = {
 pageSize:"A4", fontFamily:"Arial", fontSize:12, accentColor:"#b49a62",
 brandName:"FOR COFFEE", subtitle:"GRADE ONE QUALITY", title:"Sipariş Formu",
 showAddress:true, showPhone:true, showTracking:true, showBarcode:true, showPrice:true, showStatus:true,
};
function printOrderDocuments(orderList:Order[], design:any=defaultPrintDesign){
 if(!orderList.length)return;
 const popup=window.open("","_blank");
 if(!popup){alert("Yazdırma penceresi açılamadı. Tarayıcıda açılır pencerelere izin verip tekrar dene.");return;}
 const safe=(v:any)=>printEscape(v);
 const html=orderList.map((o:any)=>{
  const address=o.shipmentAddress||o.deliveryAddress||o.addressDetails||{};
  const customer=[o.customerFirstName,o.customerLastName].filter(Boolean).join(" ")||address.fullName||[address.firstName,address.lastName].filter(Boolean).join(" ")||"—";
  const addressText=[address.address1,address.address2,address.neighborhood,address.district,address.city,address.postalCode].filter(Boolean).join(", ")||address.fullAddress||address.address||"—";
  const phone=address.phone||address.phoneNumber||o.customerPhone||o.phoneNumber||"—";
  const lines=(o.lines||[]).map((line:any)=>'<tr><td>'+safe(line.productName||line.product?.name||line.name||"Ürün")+'</td>'+(design.showBarcode?'<td>'+safe(line.barcode||"—")+'</td>':'')+'<td>'+safe(line.quantity??"—")+'</td>'+(design.showPrice?'<td>'+safe(money(line.price??line.amount??line.lineTotal))+'</td>':'')+'</tr>').join("");
  const cols=1+(design.showBarcode?1:0)+(design.showPrice?1:0)+1;
  return '<article class="order"><header><div><div class="brand">'+safe(design.brandName||"FOR COFFEE")+' <span>'+safe(design.subtitle||"")+'</span></div><h1>'+safe(design.title||"Sipariş Formu")+'</h1></div><div class="number"><small>SİPARİŞ NUMARASI</small><b>'+safe(o.orderNumber||o.shipmentPackageId)+'</b><small>PAKET: '+safe(o.shipmentPackageId)+'</small></div></header><section class="meta"><div><small>SİPARİŞ TARİHİ</small><b>'+safe(o.orderDate?new Date(o.orderDate).toLocaleString("tr-TR"):"—")+'</b></div>'+(design.showStatus?'<div><small>SİPARİŞ DURUMU</small><b>'+safe(o.status||"—")+'</b></div>':'')+'<div><small>TOPLAM TUTAR</small><b>'+safe(money(o.packageTotalPrice))+'</b></div></section><section class="customer"><h2>Müşteri ve teslimat bilgileri</h2><p><b>Alıcı:</b> '+safe(customer)+'</p>'+(design.showPhone?'<p><b>Telefon:</b> '+safe(phone)+'</p>':'')+(design.showAddress?'<p><b>Teslimat adresi:</b> '+safe(addressText)+'</p>':'')+(design.showTracking?'<p><b>Kargo firması:</b> '+safe(o.cargoProviderName||o.cargoCompany||"—")+' &nbsp; <b>Takip no:</b> '+safe(o.cargoTrackingNumber||o.trackingNumber||"—")+'</p>':'')+'</section><h2>Sipariş kalemleri</h2><table><thead><tr><th>Ürün</th>'+(design.showBarcode?'<th>Barkod</th>':'')+'<th>Adet</th>'+(design.showPrice?'<th>Tutar</th>':'')+'</tr></thead><tbody>'+(lines||'<tr><td colspan="'+cols+'">Sipariş kalemi bilgisi bulunamadı.</td></tr>')+'</tbody></table><footer><span>'+safe(design.brandName||"FOR COFFEE")+' · '+safe(design.subtitle||"")+'</span><span>Yazdırma: '+safe(new Date().toLocaleString("tr-TR"))+'</span></footer></article>';
 }).join("");
 const page=design.pageSize==="A5"?"A5":design.pageSize==="80mm"?"80mm auto":"A4";
 const margin=design.pageSize==="80mm"?"5mm":"13mm";
 popup.document.open();
 popup.document.write('<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(design.brandName)+' · Sipariş çıktıları</title><style>@page{size:'+page+';margin:'+margin+'}*{box-sizing:border-box}body{font-family:'+safe(design.fontFamily)+',sans-serif;color:#17191d;margin:0;font-size:'+Number(design.fontSize||12)+'px}.order{page-break-after:always;break-after:page;padding:3mm 0;min-height:250mm}.order:last-child{page-break-after:auto;break-after:auto}header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid '+safe(design.accentColor)+';padding-bottom:18px}.brand{font-size:18px;font-weight:800;letter-spacing:2px}.brand span{display:block;font-size:8px;color:'+safe(design.accentColor)+';letter-spacing:1.5px;margin-top:5px}.number{text-align:right}.number small,.meta small{display:block;color:#777;font-size:9px;letter-spacing:1px;margin-bottom:6px}.number b{display:block;font-size:17px;margin-bottom:7px}h1{font-size:25px;margin:20px 0 0}h2{font-size:14px;margin:25px 0 12px}.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:20px 0}.meta>div{background:#f3f4f5;padding:13px;border-radius:7px}.meta b{font-size:12px}.customer{border:1px solid #ddd;border-radius:8px;padding:4px 15px 12px}.customer p{line-height:1.5;margin:8px 0;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:11px 9px;border-bottom:1px solid #ddd;vertical-align:top}th{background:#f2f3f4;font-size:10px}footer{display:flex;justify-content:space-between;border-top:1px solid #ddd;margin-top:35px;padding-top:12px;color:#777;font-size:9px}@media screen{body{background:#e9eaec;padding:20px}.order{background:#fff;max-width:800px;margin:0 auto 20px;padding:35px;box-shadow:0 2px 15px #0001}}@media print{body{background:#fff}.order{box-shadow:none;margin:0}}'+(design.pageSize==="80mm"?'@media screen{.order{max-width:80mm;padding:8px}.meta{display:block}.meta>div{margin:5px 0}}@media print{.order{min-height:0}}':'')+'</style></head><body>'+html+'<script>window.onload=function(){setTimeout(function(){window.focus();window.print()},350)};<\/script></body></html>');
 popup.document.close();
}

export default function Home(){
 const [tab,setTab]=useState("Genel Bakış");
 const focusTabHeading=useRef(false);
 const [loaded,setLoaded]=useState({products:false,orders:false,claims:false,questions:false});
 useEffect(()=>{
  if(!focusTabHeading.current)return;
  focusTabHeading.current=false;
  window.scrollTo(0,0);
  document.getElementById("studio-tab-heading")?.focus({preventScroll:true});
 },[tab]);
 const [connection,setConnection]=useState("Kontrol ediliyor");
 const [connected,setConnected]=useState(false);
 const [products,setProducts]=useState<Product[]>([]);
 const [groupStock,setGroupStock]=useState<Record<string,string>>({});
 const [groupSearch,setGroupSearch]=useState("");
 const [selectedProduct,setSelectedProduct]=useState<Product|null>(null);
 const [sales,setSales]=useState<any>(null);
 const [salesBusy,setSalesBusy]=useState(false);
 const [drafts,setDrafts]=useState<Record<string,{quantity:string;salePrice:string;listPrice:string}>>({});
 const [orders,setOrders]=useState<Order[]>([]);
 const [selectedOrderIds,setSelectedOrderIds]=useState<string[]>([]);
 const [printDesign,setPrintDesign]=useState<any>(defaultPrintDesign);
 const [printEditorOpen,setPrintEditorOpen]=useState(false);
 const [orderStatus,setOrderStatus]=useState("all");
 const [orderEndDate,setOrderEndDate]=useState(()=>dateInputValue(new Date()));
 const [orderStartDate,setOrderStartDate]=useState(()=>{const d=new Date();d.setDate(d.getDate()-29);return dateInputValue(d);});
 const [expandedOrderId,setExpandedOrderId]=useState<string>("");
 const [trackingDrafts,setTrackingDrafts]=useState<Record<string,{number:string;provider:string;region:string}>>({});
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [orderError,setOrderError]=useState("");
 const [message,setMessage]=useState("");
 const [command,setCommand]=useState("");
 const [preview,setPreview]=useState<any>(null);
 const [confirmText,setConfirmText]=useState("");
 const [claims,setClaims]=useState<any[]>([]);
 const [questions,setQuestions]=useState<any[]>([]);
 const [newOrderActivity,setNewOrderActivity]=useState<{id:string;at:number}[]>([]);
 const [newQuestionActivity,setNewQuestionActivity]=useState<{id:string;at:number}[]>([]);
 const refreshOverviewRef=useRef<()=>void>(()=>{});
 const [questionReplies,setQuestionReplies]=useState<Record<string,string>>({});
 const [invoiceOrder,setInvoiceOrder]=useState<any>(null);
 const [invoiceDraft,setInvoiceDraft]=useState({invoiceLink:"",invoiceNumber:"",invoiceDateTime:""});
 const [invoiceBusy,setInvoiceBusy]=useState(false);
 const [contentDraft,setContentDraft]=useState({title:"",description:"",images:"",attributes:"[]"});
 const [variantMetaDrafts,setVariantMetaDrafts]=useState<Record<string,any>>({});
 const [deliveryDrafts,setDeliveryDrafts]=useState<Record<string,string>>({});
 const defaultStoreDesign={brand:"FOR COFFEE",eyebrow:"GRADE ONE QUALITY",heroTitle:"Kahvenin karakterini keşfet.",heroText:"Dünyanın seçkin bölgelerinden özenle seçilen nitelikli kahveler.",buttonText:"Kahveleri keşfet",heroImage:"",heroHeight:320,heroAlignment:"left",heroButtonColor:"#b49a62",heroButtonTextColor:"#ffffff",contentWidth:1200,productColumns:3,productImageHeight:180,announcement:"Ücretsiz kargo fırsatlarını keşfedin",showAnnouncement:true,background:"#f5f5f2",surface:"#ffffff",text:"#17191d",accent:"#b49a62",font:"Manrope",layout:"editorial",cardStyle:"minimal",radius:18,spacing:24,showStory:true,storyTitle:"Her fincanda bir keşif.",storyText:"Kaynağından seçilen, karakteri korunarak kavrulan özel kahveler.",showCategories:true,categoryOne:"ESPRESSO",categoryTwo:"FİLTRE KAHVE",categoryThree:"TEK KÖKEN",showProducts:true,showTestimonials:true,testimonialTitle:"Her fincanda özen, her yorumda güven.",testimonialText:"Tazeliği ve dengeli aromasıyla tekrar tercih edeceğim.",showFaq:true,faqTitle:"Sık sorulan sorular",faqText:"Kahveler ne zaman kavrulur? · Siparişim nasıl hazırlanır? · Öğütüm seçeneği var mı?",showFooter:true,footerTagline:"GRADE ONE QUALITY",heroOverlayColor:"#f5f5f2",heroOverlayStrength:72,heroImagePosition:"center",heroTitleSize:44,heroBodySize:14,heroTextWidth:620,heroTextColor:"#17191d",heroEyebrowColor:"#b49a62",heroTitleWeight:700,heroLetterSpacing:-1,buttonRadius:8,buttonPadding:14,headerHeight:72,logoSize:18,showNavigation:true,announcementBackground:"#17191d",announcementTextColor:"#ffffff",sectionPadding:28,productGap:12,productCardPadding:8,productNameSize:12,storyBackground:"#ffffff",categoryBackground:"#ffffff",productsBackground:"#ffffff",testimonialBackground:"#ffffff",faqBackground:"#ffffff",footerBackground:"#17191d",footerTextColor:"#ffffff",categoryCardColor:"#e4e7e3",categoryTextColor:"#252a2d",productImageFit:"cover",productBorderWidth:0,productBorderColor:"#e5e7e5",sectionHeadingAlignment:"center"};
 const [storeDesign,setStoreDesign]=useState(defaultStoreDesign);
 const [designLoaded,setDesignLoaded]=useState(false);
 const [previewDevice,setPreviewDevice]=useState("desktop");
 const [realStoreScreenshot,setRealStoreScreenshot]=useState("");
 const [selectedRealArea,setSelectedRealArea]=useState("hero");
 const [previewProducts,setPreviewProducts]=useState<Product[]>([]);
 const [previewProductsLoaded,setPreviewProductsLoaded]=useState(false);
 const [mediaLibrary,setMediaLibrary]=useState<string[]>([]);
 const [mediaUrl,setMediaUrl]=useState("");
 const defaultSectionOrder=["announcement","header","hero","story","categories","products","testimonials","faq","footer"];
 const [sectionOrder,setSectionOrder]=useState(defaultSectionOrder);
 useEffect(()=>{try{const saved=localStorage.getItem("forcoffee-store-design-v1");if(saved)setStoreDesign({...defaultStoreDesign,...JSON.parse(saved)});}catch{}setDesignLoaded(true);},[]);
 useEffect(()=>{try{const saved=localStorage.getItem("forcoffee-media-library-v1");if(saved)setMediaLibrary(JSON.parse(saved));}catch{}},[]);
 useEffect(()=>{try{const saved=localStorage.getItem("forcoffee-section-order-v1");if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setSectionOrder([...defaultSectionOrder.filter(x=>parsed.includes(x)),...parsed.filter((x:string)=>!defaultSectionOrder.includes(x))]);}}catch{}},[]);
 function handleRealStoreScreenshot(file?:File){if(!file)return;if(!file.type.startsWith("image/")){setError("Bir resim dosyası seç.");return;}if(file.size>8*1024*1024){setError("Ekran görüntüsü en fazla 8 MB olabilir.");return;}const reader=new FileReader();reader.onload=()=>{setRealStoreScreenshot(String(reader.result||""));setSelectedRealArea("hero");setError("");setMessage("Gerçek mağaza ekran görüntüsü yüklendi.");};reader.readAsDataURL(file);}
 function updateStoreDesign(patch:Partial<typeof defaultStoreDesign>){setStoreDesign(old=>{const next={...old,...patch};try{localStorage.setItem("forcoffee-store-design-v1",JSON.stringify(next));}catch{}return next;});}
 function resetStoreDesign(){updateStoreDesign(defaultStoreDesign);}
 async function loadPreviewProducts(){setBusy("design-products");setError("");try{const r=await fetch("/api/trendyol/products?page=0&size=100");const d=await r.json();if(!r.ok)throw new Error(d.error||"Trendyol ürünleri alınamadı.");const list=Array.isArray(d)?d:(d.content||d.products||d.items||[]);setPreviewProducts(list.slice(0,12));setPreviewProductsLoaded(true);setMessage(list.length+" gerçek Trendyol ürünü önizleme için yüklendi.");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 function addMediaUrl(){const url=mediaUrl.trim();try{const parsed=new URL(url);if(parsed.protocol!=="https:"&&parsed.protocol!=="http:")throw new Error();if(!/\.(png|jpe?g|webp|avif|gif)(\?|#|$)/i.test(parsed.pathname+parsed.search))throw new Error();const next=[url,...mediaLibrary.filter(x=>x!==url)].slice(0,30);setMediaLibrary(next);localStorage.setItem("forcoffee-media-library-v1",JSON.stringify(next));setMediaUrl("");setMessage("Görsel bağlantısı medya kütüphanesine eklendi.");setError("");}catch{setError("Geçerli bir HTTP(S) görsel URL'si gir. PNG, JPG, WEBP, AVIF veya GIF desteklenir.");}}
 function removeMediaUrl(url:string){const next=mediaLibrary.filter(x=>x!==url);setMediaLibrary(next);localStorage.setItem("forcoffee-media-library-v1",JSON.stringify(next));}
 function moveDesignSection(id:string,delta:number){const index=sectionOrder.indexOf(id);const target=index+delta;if(index<0||target<0||target>=sectionOrder.length)return;const next=[...sectionOrder];[next[index],next[target]]=[next[target],next[index]];setSectionOrder(next);localStorage.setItem("forcoffee-section-order-v1",JSON.stringify(next));}
 function exportStoreDesign(){const workspace={version:2,exportedAt:new Date().toISOString(),storeDesign,sectionOrder,mediaLibrary};const blob=new Blob([JSON.stringify(workspace,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="for-coffee-store-design.json";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);}
 function importStoreDesign(){const input=document.createElement("input");input.type="file";input.accept="application/json,.json";input.onchange=()=>{const file=input.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(String(reader.result||""));if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error();const importedDesign=parsed.storeDesign&&typeof parsed.storeDesign==="object"?parsed.storeDesign:parsed;updateStoreDesign({...defaultStoreDesign,...importedDesign});if(Array.isArray(parsed.sectionOrder)){const order=[...defaultSectionOrder.filter(x=>parsed.sectionOrder.includes(x)),...parsed.sectionOrder.filter((x:string)=>!defaultSectionOrder.includes(x))];setSectionOrder(order);localStorage.setItem("forcoffee-section-order-v1",JSON.stringify(order));}if(Array.isArray(parsed.mediaLibrary)){const media=parsed.mediaLibrary.filter((x:any)=>typeof x==="string").slice(0,30);setMediaLibrary(media);localStorage.setItem("forcoffee-media-library-v1",JSON.stringify(media));}setMessage("Tasarım, bölüm sırası ve medya kütüphanesi içe aktarıldı.");setError("");}catch{setError("Tasarım dosyası okunamadı. Geçerli bir For Coffee tasarım JSON dosyası seç.");}};reader.readAsText(file);};input.click();}
 function applyDesignPreset(name:string){const presets:any={editorial:{layout:"editorial",background:"#f5f5f2",surface:"#ffffff",text:"#17191d",accent:"#b49a62",font:"Manrope",cardStyle:"minimal",radius:12,spacing:30,heroHeight:360,heroAlignment:"left",heroButtonColor:"#b49a62",heroButtonTextColor:"#ffffff",contentWidth:1280,productColumns:3,productImageHeight:200},monochrome:{layout:"centered",background:"#f2f3f4",surface:"#ffffff",text:"#111418",accent:"#707982",font:"DM Sans",cardStyle:"outlined",radius:4,spacing:24,heroHeight:300,heroAlignment:"center",heroButtonColor:"#17191d",heroButtonTextColor:"#ffffff",contentWidth:1120,productColumns:4,productImageHeight:150},gallery:{layout:"split",background:"#eef0ed",surface:"#ffffff",text:"#202723",accent:"#a2a99c",font:"Georgia",cardStyle:"soft",radius:22,spacing:36,heroHeight:420,heroAlignment:"right",heroButtonColor:"#202723",heroButtonTextColor:"#ffffff",contentWidth:1440,productColumns:3,productImageHeight:230}};updateStoreDesign(presets[name]||presets.editorial);}
 useEffect(()=>{try{const saved=localStorage.getItem("forcoffee-print-design-v1");if(saved)setPrintDesign({...defaultPrintDesign,...JSON.parse(saved)});}catch{}},[]);
 function updatePrintDesign(patch:Record<string,any>){setPrintDesign((old:any)=>{const next={...old,...patch};try{localStorage.setItem("forcoffee-print-design-v1",JSON.stringify(next));}catch{}return next;});}
 useEffect(()=>{testConnection()},[]);
 useEffect(()=>{if(tab==="Etiket & Tasarım Stüdyosu"&&products.length===0&&busy!=="products")queryProducts(true);},[tab,products.length]);
 async function testConnection(){setBusy("connection");setError("");try{const r=await fetch("/api/trendyol/connection");const d=await r.json();setConnected(Boolean(d.ok));setConnection(d.ok?"Bağlandı":d.message||"Bağlantı kurulamadı");}catch{setConnected(false);setConnection("Bağlantı kontrol edilemedi");}finally{setBusy("");}}
 function trackUnseenActivity(kind:"orders"|"questions",items:any[]){
  const storageKey="forcoffee-dashboard-activity-v1";
  let saved:{seen:string[];discovered:Record<string,number>}={seen:[],discovered:{}};
  try{const raw=localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);saved={seen:Array.isArray(parsed.seen)?parsed.seen:[],discovered:parsed.discovered&&typeof parsed.discovered==="object"?parsed.discovered:{}};}}catch{}
  const now=Date.now();
  const next=items.map((item:any)=>{const rawId=kind==="orders"?(item.shipmentPackageId??item.orderNumber):(item.id??item.questionId);if(rawId==null)return null;const id=kind+":"+String(rawId);const sourceDate=kind==="orders"?(item.packageLastModifiedDate??item.orderDate??item.orderDateTime):(item.createdDate??item.createDate??item.creationDate);const parsedDate=typeof sourceDate==="number"?sourceDate:Date.parse(String(sourceDate??""));const at=Number.isFinite(parsedDate)&&parsedDate>0?parsedDate:(saved.discovered[id]||now);if(!saved.discovered[id])saved.discovered[id]=at;return {id,at};}).filter(Boolean) as {id:string;at:number}[];
  const unseen=next.filter(item=>!saved.seen.includes(item.id)).sort((a,b)=>b.at-a.at);
  try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{}
  if(kind==="orders")setNewOrderActivity(unseen);else setNewQuestionActivity(unseen);
 }
 function markActivitySeen(kind:"orders"|"questions",items:any[]){
  const storageKey="forcoffee-dashboard-activity-v1";
  let saved:{seen:string[];discovered:Record<string,number>}={seen:[],discovered:{}};
  try{const raw=localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);saved={seen:Array.isArray(parsed.seen)?parsed.seen:[],discovered:parsed.discovered&&typeof parsed.discovered==="object"?parsed.discovered:{}};}}catch{}
  const ids=items.map((item:any)=>{const rawId=kind==="orders"?(item.shipmentPackageId??item.orderNumber):(item.id??item.questionId);return rawId==null?null:kind+":"+String(rawId);}).filter(Boolean) as string[];
  saved.seen=Array.from(new Set([...saved.seen,...ids]));
  try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{}
  if(kind==="orders")setNewOrderActivity([]);else setNewQuestionActivity([]);
 }
 async function refreshOverview(){
  if(busy)return;
  if(!orderStartDate||!orderEndDate||orderStartDate>orderEndDate){setError("Sipariş özeti için geçerli bir tarih aralığı seçin.");return;}
  const calendarDays=calendarDaysBetween(orderStartDate,orderEndDate);
  if(calendarDays<1||calendarDays>30||orderEndDate>dateInputValue(new Date())){setError("Panel güncellenemedi: sipariş aralığı bugün veya öncesini kapsayan en fazla 30 gün olmalı.");return;}
  const start=new Date(orderStartDate+"T00:00:00+03:00").getTime();
  const end=new Date(orderEndDate+"T23:59:59.999+03:00").getTime();
  const orderParams=new URLSearchParams({status:"all",startDate:String(start),endDate:String(end)});
  const read=async(url:string,fallback:string)=>{const response=await fetch(url);const data=await response.json();if(!response.ok)throw new Error(data.error||fallback);return data;};
  setBusy("overview-refresh");setError("");setMessage("");
  const [connectionResult,productsResult,ordersResult,claimsResult,questionsResult]=await Promise.allSettled([
   read("/api/trendyol/connection","Trendyol bağlantısı kontrol edilemedi."),
   read("/api/trendyol/products?page=0&size=100","Ürünler alınamadı."),
   read("/api/trendyol/orders?"+orderParams.toString(),"Siparişler alınamadı."),
   read("/api/trendyol/claims?status=WaitingInAction&size=50","İadeler alınamadı."),
   read("/api/trendyol/questions?status=WAITING_FOR_ANSWER&size=50","Müşteri soruları alınamadı."),
  ]);
  const updated:string[]=[];const failed:string[]=[];
  if(connectionResult.status==="fulfilled"){const data=connectionResult.value;setConnected(Boolean(data.ok));setConnection(data.ok?"Bağlandı":data.message||"Bağlantı kurulamadı");updated.push("bağlantı");}else failed.push("bağlantı");
  if(productsResult.status==="fulfilled"){const data=productsResult.value;const list=Array.isArray(data)?data:(data.content||data.products||data.items||[]);setProducts(list);updated.push(list.length+" ürün");}else failed.push("ürünler");
  if(ordersResult.status==="fulfilled"){const data=ordersResult.value;const list=Array.isArray(data.content)?data.content:[];setOrders(list);trackUnseenActivity("orders",list);setSelectedOrderIds([]);setOrderStatus("all");updated.push(list.length+" sipariş");}else failed.push("siparişler");
  if(claimsResult.status==="fulfilled"){const data=claimsResult.value;const list=data.content||data.claims||[];setClaims(list);updated.push(list.length+" iade");}else failed.push("iadeler");
  if(questionsResult.status==="fulfilled"){const data=questionsResult.value;const list=data.content||[];setQuestions(list);trackUnseenActivity("questions",list);updated.push(list.length+" soru");}else failed.push("müşteri soruları");
  setLoaded(current=>({...current,products:productsResult.status==="fulfilled"||current.products,orders:ordersResult.status==="fulfilled"||current.orders,claims:claimsResult.status==="fulfilled"||current.claims,questions:questionsResult.status==="fulfilled"||current.questions}));
  if(updated.length)setMessage("Panel verileri güncellendi · "+updated.join(" · ")+".");
  if(failed.length)setError("Güncellenemeyen veriler: "+failed.join(", ")+". Önceki başarılı veriler korunuyor.");
  if(updated.length){try{localStorage.setItem("forcoffee-dashboard-last-refresh-v1",String(Date.now()));}catch{}}
  setBusy("");
 }
 refreshOverviewRef.current=refreshOverview;
 useEffect(()=>{
  let active=true;
  const run=()=>{if(active&&document.visibilityState==="visible")refreshOverviewRef.current();};
  const timer=window.setInterval(run,2*60*60*1000);
  const onVisible=()=>{if(document.visibilityState!=="visible")return;let last=0;try{last=Number(localStorage.getItem("forcoffee-dashboard-last-refresh-v1")||0);}catch{}if(!last||Date.now()-last>=2*60*60*1000)run();};
  window.addEventListener("focus",onVisible);
  document.addEventListener("visibilitychange",onVisible);
  const initial=window.setTimeout(run,350);
  return()=>{active=false;window.clearInterval(timer);window.clearTimeout(initial);window.removeEventListener("focus",onVisible);document.removeEventListener("visibilitychange",onVisible);};
 },[]);
 async function queryProducts(keepCurrentTab=false){setBusy("products");setError("");setMessage("");try{const r=await fetch("/api/trendyol/products?page=0&size=100");const d=await r.json();if(!r.ok)throw new Error(d.error||"Ürünler alınamadı");const list=Array.isArray(d)?d:(d.content||d.products||d.items||[]);setProducts(list);setLoaded(old=>({...old,products:true}));if(!keepCurrentTab)setTab("Ürünler");setMessage(`${list.length} ana ürün ve ${Number(d.totalVariants||list.reduce((n:number,p:Product)=>n+p.variants.length,0))} varyant getirildi.`);}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function prepareGroupStock(product:Product){
  const raw=groupStock[product.groupId]??"";
  if(!raw.trim()) { setError("Bu ana ürün için uygulanacak stok adedini gir."); return; }
  const qty=Number(raw);
  if(!Number.isInteger(qty)||qty<0){setError("Stok adedi sıfır veya üzeri tam sayı olmalı.");return;}
  const unique=[...new Set(product.variants.map(v=>String(v.barcode||"").trim()).filter(Boolean))];
  if(!unique.length){setError("Bu ana ürünün güncellenebilir barkodlu varyantı bulunamadı.");return;}
  setBusy("prepare");setError("");setMessage("");setPreview(null);
  try{
   const changes=unique.map(barcode=>{const v=product.variants.find(x=>String(x.barcode)===barcode);return {barcode,before:{quantity:v?.quantity??null,salePrice:v?.salePrice??null,listPrice:v?.listPrice??null},quantity:qty};});
   const r=await fetch("/api/operations/prepare",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({changes})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Toplu stok önizlemesi hazırlanamadı.");
   setPreview({...d,groupTitle:product.title,groupVariantCount:unique.length,groupStock:qty});setConfirmText("");
  }catch(e:any){setError(e.message);}finally{setBusy("");}
 }
 async function openProduct(product:Product){setSelectedProduct(product);setContentDraft({title:product.title||"",description:product.description||"",images:(product.images||[]).map((x:any)=>typeof x==="string"?x:x.url||x.imageUrl||"").filter(Boolean).join("\n"),attributes:JSON.stringify(product.contentAttributes||[],null,2)});setSales(null);setSalesBusy(true);setError("");const initial:Record<string,{quantity:string;salePrice:string;listPrice:string}>={};for(const v of product.variants)if(v.barcode)initial[v.barcode]={quantity:v.quantity==null?"":String(v.quantity),salePrice:v.salePrice==null?"":String(v.salePrice),listPrice:v.listPrice==null?"":String(v.listPrice)};setDrafts(initial);const meta:Record<string,any>={};const delivery:Record<string,string>={};for(const v of product.variants)if(v.barcode){meta[v.barcode]={stockCode:v.stockCode||"",origin:v.origin||"",vatRate:v.vatRate==null?"":String(v.vatRate),dimensionalWeight:v.dimensionalWeight==null?"":String(v.dimensionalWeight),lotNumber:v.lotNumber||"",locationBasedDelivery:v.locationBasedDelivery||""};delivery[v.barcode]=String(v.deliveryOptions?.deliveryDuration??"");}setVariantMetaDrafts(meta);setDeliveryDrafts(delivery);try{const barcodes=product.variants.map(v=>v.barcode).filter(Boolean).join(",");const r=await fetch("/api/trendyol/product-sales?barcodes="+encodeURIComponent(barcodes));const d=await r.json();if(!r.ok)throw new Error(d.error||"Satış analizi alınamadı");setSales(d);}catch(e:any){setSales({error:e.message});}finally{setSalesBusy(false);}}
 async function prepareProductEdits(){if(!selectedProduct)return;const changes:any[]=[];for(const v of selectedProduct.variants){if(!v.barcode)continue;const d=drafts[v.barcode];if(!d)continue;const change:any={barcode:v.barcode,before:{quantity:v.quantity??null,salePrice:v.salePrice??null,listPrice:v.listPrice??null}};if(d.quantity!==""&&Number(d.quantity)!==Number(v.quantity))change.quantity=Number(d.quantity);if(d.salePrice!==""&&Number(d.salePrice)!==Number(v.salePrice))change.salePrice=Number(d.salePrice);if(d.listPrice!==""&&Number(d.listPrice)!==Number(v.listPrice))change.listPrice=Number(d.listPrice);if(Object.keys(change).length>1)changes.push(change);}if(!changes.length){setError("Kaydedilecek bir değişiklik yapılmadı.");return;}setBusy("prepare");setError("");try{const r=await fetch("/api/operations/prepare",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({changes})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Önizleme hazırlanamadı");setPreview({...d,groupTitle:selectedProduct.title,groupVariantCount:changes.length});setSelectedProduct(null);setConfirmText("");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function prepareVariantMeta(){if(!selectedProduct)return;const items:any[]=[];for(const v of selectedProduct.variants){if(!v.barcode)continue;const d=variantMetaDrafts[v.barcode]||{};const item:any={barcode:v.barcode};for(const key of ["stockCode","origin","lotNumber","locationBasedDelivery"])if(d[key]!==undefined&&d[key]!==""&&d[key]!==v[key])item[key]=d[key];for(const key of ["vatRate","dimensionalWeight"])if(d[key]!==""&&Number(d[key])!==Number(v[key]))item[key]=Number(d[key]);if(Object.keys(item).length>1)items.push(item);}if(!items.length){setError("Varyant bilgilerinde değişiklik yapılmadı.");return;}setBusy("prepare");setError("");try{const r=await fetch("/api/operations/variant-prepare",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Varyant önizlemesi hazırlanamadı.");setPreview({...d,mode:"variant",groupTitle:selectedProduct.title,changes:items.map((x:any)=>({barcode:x.barcode,...x}))});setSelectedProduct(null);setConfirmText("");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function prepareDelivery(){if(!selectedProduct)return;const items=selectedProduct.variants.flatMap(v=>{const barcode=v.barcode;if(!barcode||deliveryDrafts[barcode]===""||Number(deliveryDrafts[barcode])===Number(v.deliveryOptions?.deliveryDuration))return [];return [{barcode,deliveryDuration:Number(deliveryDrafts[barcode])}];});if(!items.length){setError("Teslimat bilgilerinde değişiklik yapılmadı.");return;}setBusy("prepare");setError("");try{const r=await fetch("/api/operations/delivery-prepare",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Teslimat önizlemesi hazırlanamadı.");setPreview({...d,mode:"delivery",groupTitle:selectedProduct.title,changes:items});setSelectedProduct(null);setConfirmText("");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function prepareContentEdits(){ if(!selectedProduct)return; if(!selectedProduct.contentId){setError('Bu ürün için Trendyol contentId bulunamadı.');return;} let attributes:any; try{attributes=JSON.parse(contentDraft.attributes||'[]');if(!Array.isArray(attributes))throw new Error();}catch{setError('Özellikler geçerli JSON dizi formatında olmalı.');return;} const images=contentDraft.images.split('\n').map(x=>x.trim()).filter(Boolean).map(url=>({url})); const item:any={contentId:Number(selectedProduct.contentId)}; if(contentDraft.title!==selectedProduct.title)item.title=contentDraft.title; if(contentDraft.description!==(selectedProduct.description||''))item.description=contentDraft.description; const oldImages=(selectedProduct.images||[]).map((x:any)=>typeof x==='string'?x:x.url||x.imageUrl||'').filter(Boolean); if(JSON.stringify(images.map((x:any)=>x.url))!==JSON.stringify(oldImages))item.images=images; if(JSON.stringify(attributes)!==JSON.stringify(selectedProduct.contentAttributes||[]))item.attributes=attributes; if(Object.keys(item).length===1){setError('Ürün içeriğinde değişiklik yapılmadı.');return;} setBusy('prepare');setError('');try{const r=await fetch('/api/operations/content-prepare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Önizleme hazırlanamadı.');setPreview({...d,mode:'content',groupTitle:selectedProduct.title,contentTitle:item.title,contentDescription:item.description,contentImages:item.images,contentAttributes:item.attributes});setSelectedProduct(null);setConfirmText('');}catch(e:any){setError(e.message);}finally{setBusy('');} }
 async function queryOrders(status=orderStatus){setBusy("orders");setOrderError("");setMessage("");try{if(!orderStartDate||!orderEndDate||orderStartDate>orderEndDate)throw new Error("Geçerli bir tarih aralığı seçin.");const calendarDays=calendarDaysBetween(orderStartDate,orderEndDate);if(calendarDays<1)throw new Error("Tarih aralığı okunamadı. Başlangıç ve bitiş tarihlerini yeniden seçin.");if(calendarDays>30)throw new Error("Seçilen aralık "+calendarDays+" takvim günü. En fazla 30 gün seçebilirsiniz.");const start=new Date(orderStartDate+"T00:00:00+03:00").getTime();const end=new Date(orderEndDate+"T23:59:59.999+03:00").getTime();const todayKey=dateInputValue(new Date());if(orderEndDate>todayKey)throw new Error("Bitiş tarihi bugün veya daha önce olmalı; gelecek tarih seçilemez.");const params=new URLSearchParams({status,startDate:String(start),endDate:String(end)});const r=await fetch("/api/trendyol/orders?"+params.toString());const d=await r.json();if(!r.ok)throw new Error(d.error||"Siparişler alınamadı");const list=Array.isArray(d.content)?d.content:[];setOrders(list);trackUnseenActivity("orders",list);setLoaded(old=>({...old,orders:true}));setSelectedOrderIds([]);setOrderStatus(status);setTab("Siparişler");setMessage(list.length+" sipariş paketi getirildi · "+(d.requestCount||0)+" API isteği · "+(status==="all"?"Tüm durumlar":status)+"."+(d.truncated?" Bazı sonuçlar API kayıt sınırına takıldı; tarih aralığını daraltın.":""));}catch(e:any){setOrderError(e.message);requestAnimationFrame(()=>document.getElementById("order-query-error")?.scrollIntoView({behavior:"smooth",block:"center"}));}finally{setBusy("");}}
 async function apply(){if(!preview)return;setBusy("apply");setError("");setMessage("");try{const r=await fetch(preview.mode==="content"?"/api/operations/content-apply":preview.mode==="variant"?"/api/operations/variant-apply":preview.mode==="delivery"?"/api/operations/delivery-apply":"/api/operations/apply",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:preview.token,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"İşlem uygulanamadı");setMessage("İşlem Trendyol'a gönderildi. Batch işlem sonucunu takip etmelisin.");setPreview(null);setConfirmText("");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function markOrderPicking(order:Order){
  const id=String(order.shipmentPackageId||"");
  const lines=(order.lines||[]).map((line:any)=>({lineId:Number(line.lineId),quantity:Number(line.quantity)})).filter((line:any)=>Number.isSafeInteger(line.lineId)&&line.lineId>0&&Number.isInteger(line.quantity)&&line.quantity>0);
  if(!id||!lines.length){setError("Bu sipariş paketinde geçerli kalem kimlikleri bulunamadı; durum değiştirilmedi.");return;}
  if(!window.confirm("Bu sipariş paketi Trendyol'da 'Sipariş İşleme Alındı' (Picking) durumuna geçirilecek. Devam edilsin mi?"))return;
  setBusy("picking-"+id);setError("");setMessage("");
  try{const r=await fetch("/api/trendyol/orders/"+encodeURIComponent(id)+"/status",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"Picking",lines,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Sipariş durumu güncellenemedi.");setMessage("Sipariş paketi işleme alındı olarak Trendyol'a bildirildi.");await queryOrders();}
  catch(e:any){setError(e.message);}finally{setBusy("");}
 }
 async function updateTracking(order:Order){
  const id=String(order.shipmentPackageId||"");const d=trackingDrafts[id]||{number:"",provider:String(order.cargoProviderCode||""),region:"TR"};
  if(order.status!=="Picking"){setError("Takip numarası yalnızca sipariş Picking durumundayken güncellenebilir.");return;}
  if(!d.number.trim()||!d.provider.trim()||!d.region.trim()){setError("Takip numarası, kargo sağlayıcı kodu ve mağaza bölge kodu gerekli.");return;}
  if(!window.confirm("Bu kargo takip bilgisi Trendyol'a gönderilecek. Devam edilsin mi?"))return;
  setBusy("tracking-"+id);setError("");setMessage("");
  try{const r=await fetch("/api/trendyol/orders/"+encodeURIComponent(id)+"/tracking",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({cargoSenderNumber:d.number,providerCode:d.provider,storeFrontCode:d.region,confirm:true})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Takip numarası güncellenemedi.");setMessage("Kargo takip bilgisi Trendyol'a iletildi.");await queryOrders();}
  catch(e:any){setError(e.message);}finally{setBusy("");}
 }
 async function requestCommonLabel(order:Order){
  const id=String(order.shipmentPackageId||"");
  const tracking=String(order.cargoTrackingNumber||"").trim();
  const carrier=String(order.cargoProviderName||order.cargoCompany||"");
  if(!id||!tracking){setError("Ortak etiket için paket kimliği ve Trendyol cargoTrackingNumber bilgisi gerekli.");return;}
  if(!/tex|trendyol\s*express|aras/i.test(carrier)){setError("Ortak etiket yalnızca TEX veya Aras Kargo gönderilerinde desteklenir.");return;}
  if(!window.confirm("Yalnızca Trendyol öder modelindeki TEX/Aras gönderileri için ZPL ortak kargo etiketi talep edilecektir. Bu gönderinin bu koşulları sağladığını onaylıyor musun?"))return;
  setBusy("label-"+id);setError("");setMessage("");
  try{
   const r=await fetch("/api/trendyol/orders/"+encodeURIComponent(id)+"/label",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({cargoTrackingNumber:tracking,carrier,confirm:true})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Ortak etiket alınamadı.");
   if(!d.labels?.length){setMessage("Etiket talebi oluşturuldu; Trendyol henüz ZPL çıktısını döndürmedi. Biraz sonra yeniden talep edebilirsin.");return;}
   const zpl=d.labels.map((x:any)=>x.label).join("\n");
   const blob=new Blob([zpl],{type:"text/plain;charset=utf-8"});
   const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="for-coffee-kargo-etiketi-"+tracking+".zpl";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
   setMessage(d.labels.length+" adet ZPL kargo etiketi indirildi. Yazdırmak için ZPL uyumlu etiket yazıcısı/yazılımı gerekir.");
  }catch(e:any){setError(e.message);}finally{setBusy("");}
 }
 async function queryClaims(){setBusy("claims");setError("");try{const r=await fetch("/api/trendyol/claims?status=WaitingInAction&size=50");const d=await r.json();if(!r.ok)throw new Error(d.error||"İadeler alınamadı.");setClaims(d.content||d.claims||[]);setLoaded(old=>({...old,claims:true}));setTab("İadeler");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function queryQuestions(){setBusy("questions");setError("");try{const r=await fetch("/api/trendyol/questions?status=WAITING_FOR_ANSWER&size=50");const d=await r.json();if(!r.ok)throw new Error(d.error||"Müşteri soruları alınamadı.");setQuestions(d.content||[]);trackUnseenActivity("questions",d.content||[]);setLoaded(old=>({...old,questions:true}));setTab("Müşteri Soruları");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function answerQuestion(q:any,replyText:string){const id=String(q.id);const text=String(replyText||"").trim();if(text.length<10||text.length>2000){setError("Yanıt 10–2000 karakter olmalı.");return;}if(!window.confirm("Bu yanıt Trendyol'da müşteriye gönderilecek. Devam edilsin mi?"))return;setBusy("answer-"+id);setError("");try{const r=await fetch("/api/trendyol/questions/"+id+"/answer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Yanıt gönderilemedi.");setMessage("Müşteri yanıtı Trendyol'a gönderildi.");setQuestions(xs=>xs.filter(x=>String(x.id)!==id));}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function approveClaim(claim:any){const id=String(claim.id||claim.claimId);const ids=(claim.items||claim.claimItems||[]).map((x:any)=>x.id||x.claimLineItemId).filter(Boolean);if(!ids.length){setError("Bu iade için kalem kimlikleri bulunamadı; onay servisine gönderilmedi.");return;}if(!window.confirm("Bu iade kalemlerini Trendyol'da onaylamak istiyor musun?"))return;setBusy("claim-"+id);try{const r=await fetch("/api/trendyol/claims/"+encodeURIComponent(id)+"/approve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({claimLineItemIdList:ids,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"İade onaylanamadı.");setMessage("İade onay isteği Trendyol'a iletildi.");setClaims(xs=>xs.filter(x=>String(x.id||x.claimId)!==id));}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function submitInvoice(){if(!invoiceOrder)return; if(!window.confirm("Fatura bağlantısı Trendyol'a gönderilecek. Bağlantının uzun süre erişilebilir olduğunu ve doğru siparişe ait olduğunu onaylıyor musun?"))return;setInvoiceBusy(true);setError("");try{const r=await fetch("/api/trendyol/invoices",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({shipmentPackageId:invoiceOrder.shipmentPackageId, ...invoiceDraft, invoiceDateTime:invoiceDraft.invoiceDateTime?Number(invoiceDraft.invoiceDateTime):undefined,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Fatura gönderilemedi.");setMessage("Fatura bağlantısı Trendyol'a iletildi.");setInvoiceOrder(null);setInvoiceDraft({invoiceLink:"",invoiceNumber:"",invoiceDateTime:""});}catch(e:any){setError(e.message);}finally{setInvoiceBusy(false);}}
 const nav=[["Genel Bakış",Activity],["İşletme Merkezi",Gauge],["Sorgula",Search],["Hazırla",ClipboardList],["Ürünler",Package],["Siparişler",ShoppingBag],["İadeler",RefreshCw],["Müşteri Soruları",Command],["Etiket & Tasarım Stüdyosu",Printer],["Fatura",ArrowDownToLine]] as const;
 const isOverview=tab==="Genel Bakış";
 function navigate(nextTab:string){
  if(nextTab==="Siparişler")markActivitySeen("orders",orders);
  if(nextTab==="Müşteri Soruları")markActivitySeen("questions",questions);
  if(nextTab===tab)return;
  focusTabHeading.current=true;
  setTab(nextTab);
 }
 return <main className={isOverview?"studio studio--overview":"studio"}>
 <aside className="studioSide"><div className="studioBrand"><b>FOR COFFEE</b><small>STORE STUDIO</small></div><div className="studioAccount"><i className={connected?"dot on":"dot"}/><div><b>Trendyol mağazası</b><small>{connection}</small></div></div><nav aria-label="Panel menüsü">{nav.map(([n,I])=><button key={n} onClick={()=>navigate(n)} aria-current={tab===n?"page":undefined} className={tab===n?"active":""}><I size={19} aria-hidden="true"/>{n}<ChevronRight size={16} aria-hidden="true"/></button>)}</nav><div className="studioSafety"><ShieldCheck/><b>Güvenli işlem</b><span>Onaysız değişiklik gönderilmez.</span></div></aside>
 <section className="studioMain">
 {isOverview ? <SellerOverviewHeader connection={connection} connected={connected} busy={busy} onNavigate={navigate} onRefresh={refreshOverview}/> :
 <header className="studioHeader"><div><small>FOR COFFEE / TRENDYOL OPERATIONS</small><h1 id="studio-tab-heading" tabIndex={-1}>{tab}</h1></div><div className="studioHeaderActions"><button className="refresh" onClick={testConnection}><RefreshCw size={17}/> Bağlantıyı test et</button></div></header>}
 <div className="studioContent">

 {error&&<div className="notice error" role="alert"><CircleAlert/>{error}<button aria-label="Hatayı kapat" onClick={()=>setError("")}><X size={16}/></button></div>}
 {message&&<div className="notice success" role="status"><CheckCircle2/>{message}<button aria-label="Bildirimi kapat" onClick={()=>setMessage("")}><X size={16}/></button></div>}
 {!isOverview&&tab!=="Etiket & Tasarım Stüdyosu"&&<section className="connectionPanel"><div><small>API BAĞLANTISI</small><h3>{connected?"Trendyol bağlantısı aktif":"Trendyol bağlantısı bekleniyor"}</h3><p>{connection}</p></div><span className={connected?"connectionBadge good":"connectionBadge"}>{busy==="connection"?<Loader2 className="spin"/>:connected?<CheckCircle2/>:<CircleAlert/>}{busy==="connection"?"Kontrol":connected?"Bağlandı":"Kontrol gerekli"}</span></section>}
 {tab==="İşletme Merkezi"&&<BusinessControlCenter connection={connection} connected={connected} products={products} orders={orders} claims={claims} questions={questions} onNavigate={navigate}/>}
 {isOverview&&<SellerOverview products={loaded.products?products:null} orders={loaded.orders?orders:null} claimCount={loaded.claims?claims.length:null} questionCount={loaded.questions?questions.length:null} newOrderCount={newOrderActivity.length} newQuestionCount={newQuestionActivity.length} latestOrderAt={newOrderActivity[0]?.at??null} latestQuestionAt={newQuestionActivity[0]?.at??null} onNavigate={navigate}/>}
 {tab==="Sorgula"&&<section className="stagePanel"><div className="stageTitle"><span>01 / SORGULA</span><h3>Veriyi oku, raporla, analiz et.</h3><p>Bu işlemler Trendyol mağazasında değişiklik yapmaz.</p></div><div className="queryActions"><button onClick={()=>queryProducts()} disabled={!!busy}><Package/>{busy==="products"?"Ürünler alınıyor":"Ürünleri getir"}</button><button onClick={()=>queryOrders()} disabled={!!busy}><ShoppingBag/>{busy==="orders"?"Siparişler alınıyor":"Son siparişleri getir"}</button><button onClick={testConnection} disabled={!!busy}><Activity/>Bağlantıyı doğrula</button></div></section>}
  {preview&&<section className="previewPanel"><div className="stageTitle"><span>ÖNİZLEME · {preview.previewId.slice(0,8)}</span><h3>{preview.mode==="content"?"Ürün içerik değişiklikleri":preview.groupTitle?`${preview.groupTitle} — tüm varyantlar`:"Gönderilecek değişiklikler"}</h3><p>{preview.groupVariantCount?`${preview.groupVariantCount} barkodun her birine ${preview.groupStock} adet stok atanacak.`:""}</p><p>{preview.warning}</p>{preview.mode==="content"&&<div className="contentPreviewSummary"><b>Gönderilecek yeni içerik</b>{preview.contentTitle!==undefined&&<p><strong>Başlık:</strong> {preview.contentTitle}</p>}{preview.contentDescription!==undefined&&<p><strong>Açıklama:</strong> {preview.contentDescription}</p>}{preview.contentImages!==undefined&&<p><strong>Görsel:</strong> {preview.contentImages.length} URL</p>}{preview.contentAttributes!==undefined&&<p><strong>Özellik:</strong> {preview.contentAttributes.length} kayıt</p>}</div>}</div><div className="previewRows">{(preview.changes||[]).map((c:any)=><div key={c.barcode}><b>{c.barcode}</b>{c.quantity!==undefined&&<span>Stok: <del>{c.before?.quantity??"—"}</del> → <strong>{c.quantity}</strong></span>}{c.salePrice!==undefined&&<span>Satış fiyatı: <del>{money(c.before?.salePrice)}</del> → <strong>{money(c.salePrice)}</strong></span>}{c.listPrice!==undefined&&<span>Liste fiyatı: <del>{money(c.before?.listPrice)}</del> → <strong>{money(c.listPrice)}</strong></span>}</div>)}</div><p className="expiry">Önizleme {new Date(preview.expiresAt).toLocaleTimeString("tr-TR")} saatine kadar geçerli.</p><label className="confirmLine"><input type="checkbox" checked={confirmText==="ONAYLIYORUM"} onChange={e=>setConfirmText(e.target.checked?"ONAYLIYORUM":"")}/> Bu değişiklikleri Trendyol'a göndermek istediğimi onaylıyorum.</label><button className="applyAction" disabled={confirmText!=="ONAYLIYORUM"||!!busy} onClick={apply}>{busy==="apply"?<Loader2 className="spin"/>:<Upload/>}Onayla ve uygula</button><button className="cancelAction" onClick={()=>setPreview(null)}>Vazgeç</button></section>}
 {tab==="Ürünler" && (
  <section className="dataPanel">
   <div className="dataHead">
    <div><small>SORGULAMA SONUCU</small><h3>Ürünler <span>{products.length}</span></h3></div>
    <button onClick={()=>queryProducts()} disabled={!!busy}><RefreshCw/>Yenile</button>
   </div>
   {products.length === 0 ? (
    <p className="empty">Henüz ürün sorgulanmadı. Sorgula bölümünden ürünleri getir.</p>
   ) : (
    <div className="productGroups">
     <div className="groupToolbar">
      <input value={groupSearch} onChange={e=>setGroupSearch(e.target.value)} placeholder="Ana ürün adına göre ara..."/>
      <span>{products.filter(p=>p.title.toLocaleLowerCase("tr-TR").includes(groupSearch.toLocaleLowerCase("tr-TR"))).length} ana ürün</span>
     </div>
     {products.filter(p=>p.title.toLocaleLowerCase("tr-TR").includes(groupSearch.toLocaleLowerCase("tr-TR"))).map((p)=>(
      <details className="productGroup" key={p.groupId}>
       <summary>
        <div className="groupName"><b>{p.title}</b><small>{p.variantCount} varyant · Toplam stok {p.totalStock}</small></div>
        <div className="groupPrice">{p.minPrice&&p.maxPrice&&p.minPrice!==p.maxPrice?money(p.minPrice)+" – "+money(p.maxPrice):money(p.minPrice||p.maxPrice)}</div>
        <span className="groupChevron">⌄</span>
       </summary>
       <div className="productDetailAction"><button onClick={()=>openProduct(p)}>Ürün detaylarını aç <ChevronRight size={16}/></button></div>
       <div className="variantList">
        <div className="variantHead"><span>Varyant / öğütüm</span><span>Barkod</span><span>Stok</span><span>Fiyat</span></div>
        {p.variants.map((v,i)=>(
         <div className="variantRow" key={v.barcode||i}>
          <span>{(v.attributes||[]).map((a:any)=>a.value||a.attributeValue||a.name).filter(Boolean).join(" · ")||v.stockCode||"Varyant"}</span>
          <code>{v.barcode||"Barkod yok"}</code><b>{v.quantity??"—"}</b><b>{money(v.salePrice)}</b>
         </div>
        ))}
       </div>
       <div className="groupBulk">
        <div><b>Bu ana ürünün tüm varyantlarına aynı stoğu ata</b><small>Girilen sayı her barkoda ayrı ayrı uygulanır. Örn. 10 → her varyantın stoğu 10 olur.</small></div>
        <div className="bulkControls">
         <input inputMode="numeric" value={groupStock[p.groupId]??""} onChange={e=>setGroupStock(s=>({...s,[p.groupId]:e.target.value}))} placeholder="Yeni stok"/>
         <button onClick={()=>prepareGroupStock(p)} disabled={!!busy}>{busy==="prepare"?"Hazırlanıyor…":"Tüm varyantlara uygula"}</button>
        </div>
       </div>
      </details>
     ))}
    </div>
   )}
  </section>
 )}
 {tab==="Siparişler" && (
  <section className="dataPanel">
   <div className="dataHead">
    <div>
     <small>SORGULAMA SONUCU</small>
     <h3>Sipariş yönetimi <span>{orders.length}</span></h3>
     <div className="orderQueryControls">
      <label>Durum filtresi
       <select value={orderStatus} onChange={e=>setOrderStatus(e.target.value)}>
        <option value="all">Tüm sipariş durumları</option>
        <option value="Created">Yeni siparişler</option><option value="Picking">İşleme alınanlar / hazırlanıyor</option><option value="Invoiced">Faturalananlar</option><option value="Shipped">Kargolananlar</option><option value="Delivered">Teslim edilenler</option><option value="Cancelled">İptal edilenler</option><option value="Returned">İade edilenler</option><option value="UnDelivered">Teslim edilemeyenler</option><option value="AtCollectionPoint">Teslim noktasında</option><option value="UnPacked">Paketlenmemiş</option><option value="UnSupplied">Tedarik edilemeyenler</option><option value="Awaiting">Ödeme / onay bekleyenler</option><option value="Verified">Doğrulananlar</option>
       </select>
      </label>
      <label>Başlangıç tarihi<input type="date" value={orderStartDate} max={orderEndDate||undefined} onChange={e=>{setOrderStartDate(e.target.value);setOrderError("");}}/></label>
      <label>Bitiş tarihi<input type="date" value={orderEndDate} min={orderStartDate||undefined} max={dateInputValue(new Date())} onChange={e=>{setOrderEndDate(e.target.value);setOrderError("");}}/></label>
     </div>
    </div>
    <button onClick={()=>queryOrders(orderStatus)} disabled={!!busy}>{busy==="orders"?"Siparişler alınıyor…":<><RefreshCw/>Siparişleri getir</>}</button>
   </div>
   {orderError&&<div id="order-query-error" className="notice error orderQueryError"><CircleAlert/>{orderError}<button onClick={()=>setOrderError("")}><X size={16}/></button></div>}
   {orders.length === 0 ? (
    <p className="empty">Seçtiğin tarih aralığında sipariş bulunamadı veya henüz sorgulama yapılmadı. Tarih aralığını ve durum filtresini kontrol edip “Siparişleri getir” düğmesine bas.</p>
   ) : (
    <>
     <div className="orderBulkActions"><span>{selectedOrderIds.length} sipariş seçildi</span><button onClick={()=>setSelectedOrderIds(orders.map(o=>String(o.shipmentPackageId)).filter(Boolean))} disabled={!orders.length}>Tümünü seç</button><button onClick={()=>setSelectedOrderIds([])} disabled={!selectedOrderIds.length}>Seçimi temizle</button><button onClick={()=>setPrintEditorOpen(true)}>Çıktı tasarımını düzenle</button><button className="orderPrintButton" onClick={()=>printOrderDocuments(orders.filter(o=>selectedOrderIds.includes(String(o.shipmentPackageId))),printDesign)} disabled={!selectedOrderIds.length}><Printer size={16}/> Seçilenleri yazdır / PDF</button></div>{printEditorOpen&&<div className="modalBackdrop" onClick={()=>setPrintEditorOpen(false)}><section className="productModal" onClick={e=>e.stopPropagation()} style={{maxWidth:760}}><header className="modalHeader"><div><small>YAZDIRMA / PDF TASARIMI</small><h2>Çıktı Tasarım Editörü</h2><p>Şablon ayarları bu tarayıcıda otomatik kaydedilir.</p></div><button onClick={()=>setPrintEditorOpen(false)}><X/></button></header><div className="modalBody"><div className="variantInputs"><label>Sayfa formatı<select value={printDesign.pageSize} onChange={e=>updatePrintDesign({pageSize:e.target.value})}><option value="A4">A4 – Standart</option><option value="A5">A5 – Kompakt</option><option value="80mm">80 mm – Termal fiş</option></select></label><label>Yazı tipi<select value={printDesign.fontFamily} onChange={e=>updatePrintDesign({fontFamily:e.target.value})}><option>Arial</option><option>Helvetica</option><option>Georgia</option><option>Verdana</option><option>Tahoma</option><option>Trebuchet MS</option></select></label><label>Yazı boyutu<input type="number" min="9" max="18" value={printDesign.fontSize} onChange={e=>updatePrintDesign({fontSize:Math.min(18,Math.max(9,Number(e.target.value)||12))})}/></label><label>Vurgu rengi<input type="color" value={printDesign.accentColor} onChange={e=>updatePrintDesign({accentColor:e.target.value})}/></label><label>Marka adı<input value={printDesign.brandName} onChange={e=>updatePrintDesign({brandName:e.target.value})}/></label><label>Alt slogan<input value={printDesign.subtitle} onChange={e=>updatePrintDesign({subtitle:e.target.value})}/></label><label>Belge başlığı<input value={printDesign.title} onChange={e=>updatePrintDesign({title:e.target.value})}/></label></div><h3>Çıktıda gösterilecek alanlar</h3><div className="variantInputs">{[{key:"showAddress",label:"Teslimat adresi"},{key:"showPhone",label:"Telefon"},{key:"showTracking",label:"Kargo ve takip bilgisi"},{key:"showBarcode",label:"Ürün barkodu"},{key:"showPrice",label:"Ürün tutarı"},{key:"showStatus",label:"Sipariş durumu"}].map(item=><label key={item.key} style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" checked={!!printDesign[item.key]} onChange={e=>updatePrintDesign({[item.key]:e.target.checked})}/>{item.label}</label>)}</div><div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:20}}><button className="contentPrepare" onClick={()=>updatePrintDesign(defaultPrintDesign)}>Varsayılan ayarlara dön</button><button className="contentPrepare" onClick={()=>printOrderDocuments(selectedOrderIds.length?orders.filter(o=>selectedOrderIds.includes(String(o.shipmentPackageId))):orders.slice(0,1),printDesign)}>Önizle / Yazdır</button></div><p className="empty">Önizle / Yazdır düğmesi seçili siparişleri, seçim yoksa ilk siparişi kullanır. Toplu çıktı alırken aynı tasarım tüm siparişlere uygulanır.</p></div><footer className="modalFooter"><button className="primaryAction" onClick={()=>setPrintEditorOpen(false)}>Kaydet ve kapat</button></footer></section></div>}<div className="tableWrap">
      <table>
       <thead><tr><th><input aria-label="Listedeki tüm siparişleri seç" type="checkbox" checked={orders.length>0&&orders.every(o=>selectedOrderIds.includes(String(o.shipmentPackageId)))} onChange={e=>setSelectedOrderIds(e.target.checked?orders.map(o=>String(o.shipmentPackageId)).filter(Boolean):[])}/></th><th>Sipariş no</th><th>Müşteri</th><th>Tutar</th><th>Paket / İşlem</th></tr></thead>
       <tbody>
        {orders.map((o,i)=>(
         <tr key={o.shipmentPackageId||i}>
          <td><input aria-label={"Sipariş "+(o.orderNumber||o.shipmentPackageId)+" seç"} type="checkbox" checked={selectedOrderIds.includes(String(o.shipmentPackageId))} onChange={e=>setSelectedOrderIds(ids=>e.target.checked?[...new Set([...ids,String(o.shipmentPackageId)])]:ids.filter(id=>id!==String(o.shipmentPackageId)))}/></td>
          <td><button className="smallAction" onClick={()=>setExpandedOrderId(expandedOrderId===String(o.shipmentPackageId)?"":String(o.shipmentPackageId))}>{o.orderNumber||"Siparişi aç"} · Detay</button></td>
          <td>{[o.customerFirstName,o.customerLastName].filter(Boolean).join(" ")||"—"}</td>
          <td>{money(o.packageTotalPrice)}</td>
          <td>
           <div>{o.shipmentPackageId||"—"}</div>
           <button className="smallAction" onClick={()=>markOrderPicking(o)} disabled={!!busy||o.status==="Picking"||o.status==="Invoiced"||o.status==="Shipped"||o.status==="Delivered"}>{busy==="picking-"+o.shipmentPackageId?"Gönderiliyor…":o.status==="Picking"?"İşleme alındı":"İşleme al"}</button>
           <small>{o.status||"Durum yok"}</small>
          </td>
         </tr>
        ))}
       </tbody>
      </table>
     </div>
     {orders.filter(o=>String(o.shipmentPackageId)===expandedOrderId).map((o:any)=>(
      <article className="editVariant orderDetail print-order" key={"detail-"+expandedOrderId}>
       <div className="dataHead">
        <div><small>SİPARİŞ DETAYI</small><h3>{o.orderNumber||o.shipmentPackageId}</h3></div>
        <div className="orderActions"><button onClick={()=>printOrderDocuments([o],printDesign)}><Printer size={15}/> Yazdır / PDF</button><button onClick={()=>setExpandedOrderId("")}>Kapat</button></div>
       </div>
       <div className="variantInputs">
        <label>Müşteri<input readOnly value={[o.customerFirstName,o.customerLastName].filter(Boolean).join(" ")}/></label>
        <label>Sipariş tarihi<input readOnly value={o.orderDate?new Date(o.orderDate).toLocaleString("tr-TR"):"—"}/></label>
        <label>Durum<input readOnly value={o.status||"—"}/></label>
        <label>Toplam<input readOnly value={money(o.packageTotalPrice)}/></label>
        <label>Kargo firması<input readOnly value={o.cargoProviderName||o.cargoCompany||"—"}/></label>
        <label>Takip numarası<input readOnly value={o.cargoTrackingNumber||o.trackingNumber||"—"}/></label>
       </div>
       <div className="trackingEditor">
        <div><b>Kargo takip bilgisi</b><small>Yalnızca Picking durumundaki siparişlerde güncellenebilir.</small></div>
        <label>Takip numarası<input value={(trackingDrafts[String(o.shipmentPackageId)]||{number:""}).number} onChange={e=>setTrackingDrafts(s=>({...s,[String(o.shipmentPackageId)]:{number:e.target.value,provider:s[String(o.shipmentPackageId)]?.provider||String(o.cargoProviderCode||""),region:s[String(o.shipmentPackageId)]?.region||"TR"}}))} placeholder="Kargo takip numarası"/></label>
        <label>Kargo sağlayıcı kodu<input value={(trackingDrafts[String(o.shipmentPackageId)]||{provider:String(o.cargoProviderCode||"")}).provider} onChange={e=>setTrackingDrafts(s=>({...s,[String(o.shipmentPackageId)]:{number:s[String(o.shipmentPackageId)]?.number||"",provider:e.target.value,region:s[String(o.shipmentPackageId)]?.region||"TR"}}))} placeholder="Trendyol providerCode"/></label>
        <label>Mağaza bölge kodu<input value={(trackingDrafts[String(o.shipmentPackageId)]||{region:"TR"}).region} onChange={e=>setTrackingDrafts(s=>({...s,[String(o.shipmentPackageId)]:{number:s[String(o.shipmentPackageId)]?.number||"",provider:s[String(o.shipmentPackageId)]?.provider||String(o.cargoProviderCode||""),region:e.target.value}}))}/></label>
        <button className="contentPrepare" disabled={!!busy||o.status!=="Picking"} onClick={()=>updateTracking(o)}>{busy==="tracking-"+o.shipmentPackageId?"Gönderiliyor…":"Takip numarasını Trendyol'a gönder"}</button>
       </div>
       {/tex|trendyol\s*express|aras/i.test(String(o.cargoProviderName||o.cargoCompany||""))&&o.cargoTrackingNumber&&(
        <div className="trackingEditor"><div><b>Ortak kargo etiketi</b><small>Yalnızca Trendyol öder modelindeki TEX / Aras gönderileri. Çıktı ZPL formatındadır.</small></div><button className="contentPrepare" disabled={!!busy} onClick={()=>requestCommonLabel(o)}>{busy==="label-"+o.shipmentPackageId?"Etiket talep ediliyor…":"ZPL ortak etiketi talep et ve indir"}</button></div>
       )}
       <h4>Sipariş kalemleri</h4>
       {(o.lines||[]).map((line:any,index:number)=>(
        <div className="variantIdentity" key={line.lineId||index}><b>{line.productName||line.product?.name||"Ürün"}</b><small>{line.barcode||"Barkod yok"} · Adet: {line.quantity??"—"} · {money(line.price||line.amount)}</small></div>
       ))}
       <p className="empty">Adres ve kişisel bilgiler Trendyol sipariş yanıtında varsa görüntülenir; bu kayıtta gelmeyen alanları tahmin etmiyoruz.</p>
      </article>
     ))}
     <div className="tableWrap">
      <table>
       <thead><tr><th>Fatura işlemi</th><th>Durum</th></tr></thead>
       <tbody>{orders.map((o,i)=><tr key={"invoice-"+i}><td><button className="smallAction" onClick={()=>{setInvoiceOrder(o);setTab("Fatura");}}>Fatura bağlantısı gönder</button></td><td>{o.invoiceStatus||"Durum sipariş verisinde"}</td></tr>)}</tbody>
      </table>
     </div>
    </>
   )}
  </section>
 )}
 {tab==="İadeler"&&<section className="dataPanel"><div className="dataHead"><div><small>TRENDYOL İADE ENTEGRASYONU</small><h3>İşlem bekleyen iadeler <span>{claims.length}</span></h3></div><button onClick={queryClaims} disabled={!!busy}>İadeleri getir</button></div>{claims.length?claims.map((cl:any,i:number)=><article className="editVariant" key={cl.id||cl.claimId||i}><b>İade: {cl.id||cl.claimId||"—"} · Sipariş: {cl.orderNumber||"—"}</b><p>{cl.claimItems?.map((x:any)=>x.productName||x.barcode).join(", ")||cl.items?.map((x:any)=>x.productName||x.barcode).join(", ")||"İade kalemleri"}</p><small>Durum: {cl.claimItemStatus||cl.status||"—"}</small><button className="contentPrepare" onClick={()=>approveClaim(cl)} disabled={!!busy}>İadeyi onayla</button></article>):<p className="empty">İade verisi yok. İadeleri getir düğmesine bas. Yalnızca WaitingInAction statüsündeki iadeler listelenir.</p>}</section>}
 {tab==="Müşteri Soruları"&&<CustomerQuestionDesk questions={questions} busy={busy} onRefresh={queryQuestions} onSend={answerQuestion}/>}
 {tab==="Etiket & Tasarım Stüdyosu"&&<LabelStudioModule products={products} initialTab="design" onLoadProducts={()=>queryProducts(true)} busy={busy==="products"}/>}
 
 {tab==="Fatura"&&<section className="dataPanel"><div className="dataHead"><div><small>TRENDYOL FATURA ENTEGRASYONU</small><h3>Fatura bağlantısı gönder</h3></div></div>{invoiceOrder?<><p>Sipariş: <b>{invoiceOrder.orderNumber||invoiceOrder.shipmentPackageId}</b> · Paket ID: {invoiceOrder.shipmentPackageId}</p><label>HTTPS fatura PDF bağlantısı<input value={invoiceDraft.invoiceLink} onChange={e=>setInvoiceDraft(s=>({...s,invoiceLink:e.target.value}))} placeholder="https://..."/></label><label>Fatura numarası (mikro ihracat / yurt dışı için zorunlu)<input value={invoiceDraft.invoiceNumber} onChange={e=>setInvoiceDraft(s=>({...s,invoiceNumber:e.target.value.toUpperCase()}))} placeholder="ABC2026000000001"/></label><label>Fatura tarihi Unix timestamp (opsiyonel)<input inputMode="numeric" value={invoiceDraft.invoiceDateTime} onChange={e=>setInvoiceDraft(s=>({...s,invoiceDateTime:e.target.value}))} placeholder="Saniye veya milisaniye"/></label><p className="empty">Fatura bağlantısı yasal saklama süresi boyunca erişilebilir olmalıdır. Fatura PDF'sini sistemimiz barındırmaz; verdiğin HTTPS bağlantısını Trendyol'a iletir.</p><button className="contentPrepare" onClick={submitInvoice} disabled={invoiceBusy||!invoiceDraft.invoiceLink.startsWith("https://")}>{invoiceBusy?"Gönderiliyor…":"Onayla ve Trendyol'a gönder"}</button></>:<p className="empty">Önce Siparişler bölümünden bir siparişin “Fatura bağlantısı gönder” düğmesine bas.</p>}</section>}
 
 {selectedProduct&&<div className="modalBackdrop" onClick={()=>setSelectedProduct(null)}><section className="productModal" onClick={e=>e.stopPropagation()}><header className="modalHeader"><div><small>ÜRÜN KARTI / DETAYLI YÖNETİM</small><h2>{selectedProduct.title}</h2><p>{selectedProduct.brand||"For Coffee"} · {selectedProduct.category||"Kategori bilgisi yok"}</p></div><button onClick={()=>setSelectedProduct(null)}><X/></button></header><div className="modalBody">
{selectedProduct.images?.length>0&&<div className="modalImages">{selectedProduct.images.slice(0,5).map((im:any,i:number)=>{const src=typeof im==="string"?im:im.url||im.imageUrl;return src?<img key={i} src={src} alt={selectedProduct.title}/>:null})}</div>}
{selectedProduct.description&&<section className="descriptionPanel"><small>ÜRÜN AÇIKLAMASI</small><p>{selectedProduct.description}</p></section>}<section className="contentEditor"><div className="sectionHeading"><div><small>ÜRÜN İÇERİĞİ</small><h3>Başlık, açıklama, görseller ve özellikler</h3></div><span>Trendyol içerik servisi</span></div><label>Ürün başlığı<input value={contentDraft.title} onChange={e=>setContentDraft(v=>({...v,title:e.target.value}))} maxLength={100}/></label><label>Ürün açıklaması<textarea rows={7} value={contentDraft.description} onChange={e=>setContentDraft(v=>({...v,description:e.target.value}))}/></label><label>Görsel HTTPS adresleri <small>Her satıra bir URL (en fazla 8)</small><textarea rows={4} value={contentDraft.images} onChange={e=>setContentDraft(v=>({...v,images:e.target.value}))} placeholder="https://..."/></label><label>Ürün özellikleri (JSON)<small>Tüm mevcut özellikler birlikte gönderilmelidir.</small><textarea rows={7} value={contentDraft.attributes} onChange={e=>setContentDraft(v=>({...v,attributes:e.target.value}))}/></label><button className="contentPrepare" onClick={prepareContentEdits} disabled={!!busy}>İçerik değişikliklerini önizle</button></section><section className="detailInfo"><div><small>ANA ÜRÜN</small><b>{selectedProduct.title}</b></div><div><small>VARYANT</small><b>{selectedProduct.variantCount}</b></div><div><small>TOPLAM STOK</small><b>{selectedProduct.totalStock}</b></div><div><small>FİYAT ARALIĞI</small><b>{money(selectedProduct.minPrice)}{selectedProduct.maxPrice&&selectedProduct.maxPrice!==selectedProduct.minPrice?" – "+money(selectedProduct.maxPrice):""}</b></div></section>
<section className="salesPanel"><div><small>SON 30 GÜN SATIŞ ANALİZİ</small><h3>{salesBusy?"Satış verileri yükleniyor":sales?.error?"Analiz alınamadı":"Tamamlanan siparişler"}</h3></div>{salesBusy?<Loader2 className="spin"/>:sales?.error?<p>{sales.error}</p>:<><div className="salesStats"><div><b>{Object.values((sales?.byBarcode||{}) as Record<string,any>).reduce((n:any,v:any)=>n+v.quantity,0)}</b><span>Satılan adet</span></div><div><b>{money(Object.values((sales?.byBarcode||{}) as Record<string,any>).reduce((n:any,v:any)=>n+v.revenue,0))}</b><span>Satış tutarı*</span></div><div><b>{Object.values((sales?.byBarcode||{}) as Record<string,any>).reduce((n:any,v:any)=>n+v.orderCount,0)}</b><span>Ürün satır adedi</span></div></div><p>Yalnızca teslim edildi durumundaki siparişler. {sales?.truncated?"İlk 1.000 paket tarandı; sonuç eksik olabilir.":"30 günlük sorgu."} *Sipariş satır verisinden hesaplanır.</p></>}</section>
<section className="contentEditor"><div className="sectionHeading"><div><small>VARYANT BİLGİLERİ</small><h3>Her varyantın operasyonel bilgileri</h3></div><span>V2 varyant servisi</span></div>{selectedProduct.variants.map((v:any)=>{const d=variantMetaDrafts[v.barcode]||{};return <div className="editVariant" key={"meta-"+v.barcode}><div className="variantIdentity"><b>{v.barcode||"Barkodsuz varyant"}</b><small>{(v.attributes||[]).map((a:any)=>a.value||a.attributeValue||a.name).filter(Boolean).join(" · ")}</small></div>{v.barcode?<div className="variantInputs"><label>Stok kodu<input value={d.stockCode||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,stockCode:e.target.value}}))}/></label><label>Menşei kodu<input value={d.origin||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,origin:e.target.value}}))}/></label><label>KDV oranı<input inputMode="decimal" value={d.vatRate||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,vatRate:e.target.value}}))}/></label><label>Desi / ağırlık<input inputMode="decimal" value={d.dimensionalWeight||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,dimensionalWeight:e.target.value}}))}/></label><label>Lot numarası<input value={d.lotNumber||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,lotNumber:e.target.value}}))}/></label><label>Konum bazlı teslimat<select value={d.locationBasedDelivery||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,locationBasedDelivery:e.target.value}}))}><option value="">Değiştirme</option><option value="ENABLED">Etkin</option><option value="DISABLED">Kapalı</option></select></label></div>:null}</div>})}<button className="contentPrepare" onClick={prepareVariantMeta} disabled={!!busy}>Varyant bilgilerini önizle</button></section><section className="contentEditor"><div className="sectionHeading"><div><small>TESLİMAT AYARLARI</small><h3>Kargoya verme süresi</h3></div><span>V2 teslimat servisi</span></div>{selectedProduct.variants.map((v:any)=>v.barcode?<label key={"delivery-"+v.barcode}>{v.barcode} · Gün<input type="number" min="0" max="30" inputMode="numeric" value={deliveryDrafts[v.barcode]||""} onChange={e=>setDeliveryDrafts(s=>({...s,[v.barcode]:e.target.value}))} placeholder="0 = bugün"/></label>:null)}<button className="contentPrepare" onClick={prepareDelivery} disabled={!!busy}>Teslimat bilgilerini önizle</button></section><section className="editVariants"><div className="sectionHeading"><div><small>VARYANT YÖNETİMİ</small><h3>Stok ve fiyat düzenle</h3></div><span>Önce önizleme</span></div>{selectedProduct.variants.map((v:any,i:number)=>{const d=drafts[v.barcode]||{quantity:"",salePrice:"",listPrice:""};const sold=sales?.byBarcode?.[v.barcode];return <div className="editVariant" key={v.barcode||i}><div className="variantIdentity"><b>{(v.attributes||[]).map((a:any)=>a.value||a.attributeValue||a.name).filter(Boolean).join(" · ")||v.stockCode||("Varyant "+(i+1))}</b><code>{v.barcode||"Barkod bulunmuyor"}</code><small>Mevcut stok: {v.quantity??"—"} · Fiyat: {money(v.salePrice)}</small>{sold&&<small>Son 30 gün: {sold.quantity} adet · {money(sold.revenue)}</small>}</div>{v.barcode?<div className="variantInputs"><label>Stok<input inputMode="numeric" value={d.quantity} onChange={e=>setDrafts(s=>({...s,[v.barcode]:{...d,quantity:e.target.value}}))}/></label><label>Satış fiyatı ₺<input inputMode="decimal" value={d.salePrice} onChange={e=>setDrafts(s=>({...s,[v.barcode]:{...d,salePrice:e.target.value}}))}/></label><label>Liste fiyatı ₺<input inputMode="decimal" value={d.listPrice} onChange={e=>setDrafts(s=>({...s,[v.barcode]:{...d,listPrice:e.target.value}}))}/></label></div>:<p>Bu varyant barkodsuz olduğu için güncellenemez.</p>}</div>})}</section></div><footer className="modalFooter"><button className="cancelAction" onClick={()=>setSelectedProduct(null)}>Kapat</button><button className="primaryAction" onClick={prepareProductEdits} disabled={!!busy}>{busy==="prepare"?"Hazırlanıyor…":"Değişiklikleri önizle"}</button></footer></section></div>}
 <section className="policy"><ShieldCheck/><div><b>Uygulama güvenliği</b><p>Sorgula salt okunurdur. Hazırla yalnızca 10 dakika geçerli imzalı bir önizleme üretir. Uygula için ayrıca açık onay gerekir.</p></div></section>
 <footer className="studioFooter"><span>FOR COFFEE STORE STUDIO</span><span>GRADE ONE QUALITY <i aria-hidden="true">·</i> SON GÜNCELLEME {APP_RELEASE_DATE} <b>{APP_RELEASE_VERSION}</b></span></footer>
 </div></section>
 <SellerMobileNav activeTab={tab} items={nav} onNavigate={navigate}/>
 </main>
}
