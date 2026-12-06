"use client";
import { useEffect, useState } from "react";
import { Activity, ArrowDownToLine, CheckCircle2, ChevronRight, CircleAlert, ClipboardList, Command, Database, Eye, Loader2, Package, RefreshCw, Search, ShieldCheck, ShoppingBag, Sparkles, Upload, X } from "lucide-react";

type Variant = { barcode?:string; title?:string; stockCode?:string; quantity?:number; salePrice?:number; listPrice?:number; attributes?:any[]; [key:string]:any };
type Product = { groupId:string; title:string; variantCount:number; totalStock:number; minPrice?:number|null; maxPrice?:number|null; variants:Variant[]; [key:string]:any };
type Order = { orderNumber?:string; shipmentPackageId?:number; status?:string; customerFirstName?:string; customerLastName?:string; packageTotalPrice?:number; orderDate?:number; lines?:any[]; [key:string]:any };
const money=(n:any)=>Number.isFinite(Number(n))?new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY"}).format(Number(n)):"—";
export default function Home(){
 const [tab,setTab]=useState("Genel Bakış");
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
 const [orderStatus,setOrderStatus]=useState("Created");
 const [expandedOrderId,setExpandedOrderId]=useState<string>("");
 const [trackingDrafts,setTrackingDrafts]=useState<Record<string,{number:string;provider:string;region:string}>>({});
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [command,setCommand]=useState("");
 const [preview,setPreview]=useState<any>(null);
 const [confirmText,setConfirmText]=useState("");
 const [claims,setClaims]=useState<any[]>([]);
 const [questions,setQuestions]=useState<any[]>([]);
 const [questionReplies,setQuestionReplies]=useState<Record<string,string>>({});
 const [invoiceOrder,setInvoiceOrder]=useState<any>(null);
 const [invoiceDraft,setInvoiceDraft]=useState({invoiceLink:"",invoiceNumber:"",invoiceDateTime:""});
 const [invoiceBusy,setInvoiceBusy]=useState(false);
 const [contentDraft,setContentDraft]=useState({title:"",description:"",images:"",attributes:"[]"});
 const [variantMetaDrafts,setVariantMetaDrafts]=useState<Record<string,any>>({});
 const [deliveryDrafts,setDeliveryDrafts]=useState<Record<string,string>>({});
 const defaultStoreDesign={brand:"FOR COFFEE",eyebrow:"GRADE ONE QUALITY",heroTitle:"Kahvenin karakterini keşfet.",heroText:"Dünyanın seçkin bölgelerinden özenle seçilen nitelikli kahveler.",buttonText:"Kahveleri keşfet",heroImage:"",announcement:"Ücretsiz kargo fırsatlarını keşfedin",showAnnouncement:true,background:"#f5f5f2",surface:"#ffffff",text:"#17191d",accent:"#b49a62",font:"Manrope",layout:"editorial",cardStyle:"minimal",radius:18,spacing:24,showStory:true,storyTitle:"Her fincanda bir keşif.",storyText:"Kaynağından seçilen, karakteri korunarak kavrulan özel kahveler.",showCategories:true,categoryOne:"ESPRESSO",categoryTwo:"FİLTRE KAHVE",categoryThree:"TEK KÖKEN",showProducts:true,showTestimonials:true,testimonialTitle:"Her fincanda özen, her yorumda güven.",testimonialText:"Tazeliği ve dengeli aromasıyla tekrar tercih edeceğim.",showFaq:true,faqTitle:"Sık sorulan sorular",faqText:"Kahveler ne zaman kavrulur? · Siparişim nasıl hazırlanır? · Öğütüm seçeneği var mı?",showFooter:true,footerTagline:"GRADE ONE QUALITY"};
 const [storeDesign,setStoreDesign]=useState(defaultStoreDesign);
 const [designLoaded,setDesignLoaded]=useState(false);
 const [previewDevice,setPreviewDevice]=useState("desktop");
 const [previewProducts,setPreviewProducts]=useState<Product[]>([]);
 const [previewProductsLoaded,setPreviewProductsLoaded]=useState(false);
 const [mediaLibrary,setMediaLibrary]=useState<string[]>([]);
 const [mediaUrl,setMediaUrl]=useState("");
 const defaultSectionOrder=["announcement","header","hero","story","categories","products","testimonials","faq","footer"];
 const [sectionOrder,setSectionOrder]=useState(defaultSectionOrder);
 useEffect(()=>{try{const saved=localStorage.getItem("forcoffee-store-design-v1");if(saved)setStoreDesign({...defaultStoreDesign,...JSON.parse(saved)});}catch{}setDesignLoaded(true);},[]);
 useEffect(()=>{try{const saved=localStorage.getItem("forcoffee-media-library-v1");if(saved)setMediaLibrary(JSON.parse(saved));}catch{}},[]);
 useEffect(()=>{try{const saved=localStorage.getItem("forcoffee-section-order-v1");if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setSectionOrder([...defaultSectionOrder.filter(x=>parsed.includes(x)),...parsed.filter((x:string)=>!defaultSectionOrder.includes(x))]);}}catch{}},[]);
 function updateStoreDesign(patch:Partial<typeof defaultStoreDesign>){setStoreDesign(old=>{const next={...old,...patch};try{localStorage.setItem("forcoffee-store-design-v1",JSON.stringify(next));}catch{}return next;});}
 function resetStoreDesign(){updateStoreDesign(defaultStoreDesign);}
 async function loadPreviewProducts(){setBusy("design-products");setError("");try{const r=await fetch("/api/trendyol/products?page=0&size=100");const d=await r.json();if(!r.ok)throw new Error(d.error||"Trendyol ürünleri alınamadı.");const list=Array.isArray(d)?d:(d.content||d.products||d.items||[]);setPreviewProducts(list.slice(0,12));setPreviewProductsLoaded(true);setMessage(list.length+" gerçek Trendyol ürünü önizleme için yüklendi.");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 function addMediaUrl(){const url=mediaUrl.trim();try{const parsed=new URL(url);if(parsed.protocol!=="https:"&&parsed.protocol!=="http:")throw new Error();if(!/\.(png|jpe?g|webp|avif|gif)(\?|#|$)/i.test(parsed.pathname+parsed.search))throw new Error();const next=[url,...mediaLibrary.filter(x=>x!==url)].slice(0,30);setMediaLibrary(next);localStorage.setItem("forcoffee-media-library-v1",JSON.stringify(next));setMediaUrl("");setMessage("Görsel bağlantısı medya kütüphanesine eklendi.");setError("");}catch{setError("Geçerli bir HTTP(S) görsel URL'si gir. PNG, JPG, WEBP, AVIF veya GIF desteklenir.");}}
 function removeMediaUrl(url:string){const next=mediaLibrary.filter(x=>x!==url);setMediaLibrary(next);localStorage.setItem("forcoffee-media-library-v1",JSON.stringify(next));}
 function moveDesignSection(id:string,delta:number){const index=sectionOrder.indexOf(id);const target=index+delta;if(index<0||target<0||target>=sectionOrder.length)return;const next=[...sectionOrder];[next[index],next[target]]=[next[target],next[index]];setSectionOrder(next);localStorage.setItem("forcoffee-section-order-v1",JSON.stringify(next));}
 function exportStoreDesign(){const workspace={version:2,exportedAt:new Date().toISOString(),storeDesign,sectionOrder,mediaLibrary};const blob=new Blob([JSON.stringify(workspace,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="for-coffee-store-design.json";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);}
 function importStoreDesign(){const input=document.createElement("input");input.type="file";input.accept="application/json,.json";input.onchange=()=>{const file=input.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(String(reader.result||""));if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error();const importedDesign=parsed.storeDesign&&typeof parsed.storeDesign==="object"?parsed.storeDesign:parsed;updateStoreDesign({...defaultStoreDesign,...importedDesign});if(Array.isArray(parsed.sectionOrder)){const order=[...defaultSectionOrder.filter(x=>parsed.sectionOrder.includes(x)),...parsed.sectionOrder.filter((x:string)=>!defaultSectionOrder.includes(x))];setSectionOrder(order);localStorage.setItem("forcoffee-section-order-v1",JSON.stringify(order));}if(Array.isArray(parsed.mediaLibrary)){const media=parsed.mediaLibrary.filter((x:any)=>typeof x==="string").slice(0,30);setMediaLibrary(media);localStorage.setItem("forcoffee-media-library-v1",JSON.stringify(media));}setMessage("Tasarım, bölüm sırası ve medya kütüphanesi içe aktarıldı.");setError("");}catch{setError("Tasarım dosyası okunamadı. Geçerli bir For Coffee tasarım JSON dosyası seç.");}};reader.readAsText(file);};input.click();}
 function applyDesignPreset(name:string){const presets:any={editorial:{layout:"editorial",background:"#f5f5f2",surface:"#ffffff",text:"#17191d",accent:"#b49a62",font:"Manrope",cardStyle:"minimal",radius:12,spacing:30},monochrome:{layout:"centered",background:"#f2f3f4",surface:"#ffffff",text:"#111418",accent:"#707982",font:"DM Sans",cardStyle:"outlined",radius:4,spacing:24},gallery:{layout:"split",background:"#eef0ed",surface:"#ffffff",text:"#202723",accent:"#a2a99c",font:"Georgia",cardStyle:"soft",radius:22,spacing:36}};updateStoreDesign(presets[name]||presets.editorial);}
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
 async function queryOrders(status=orderStatus){setBusy("orders");setError("");setMessage("");try{const r=await fetch("/api/trendyol/orders?page=0&size=50&status="+encodeURIComponent(status));const d=await r.json();if(!r.ok)throw new Error(d.error||"Siparişler alınamadı");const list=d.content||[];setOrders(list);setTab("Siparişler");setMessage(`${list.length} sipariş paketi getirildi.`);}catch(e:any){setError(e.message);}finally{setBusy("");}}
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
  if(!/tex|trendyol\\s*express|aras/i.test(carrier)){setError("Ortak etiket yalnızca TEX veya Aras Kargo gönderilerinde desteklenir.");return;}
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
 async function queryClaims(){setBusy("claims");setError("");try{const r=await fetch("/api/trendyol/claims?status=WaitingInAction&size=50");const d=await r.json();if(!r.ok)throw new Error(d.error||"İadeler alınamadı.");setClaims(d.content||d.claims||[]);setTab("İadeler");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function queryQuestions(){setBusy("questions");setError("");try{const r=await fetch("/api/trendyol/questions?status=WAITING_FOR_ANSWER&size=50");const d=await r.json();if(!r.ok)throw new Error(d.error||"Müşteri soruları alınamadı.");setQuestions(d.content||[]);setTab("Müşteri Soruları");}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function answerQuestion(q:any){const id=String(q.id);const text=String(questionReplies[id]||"").trim();if(text.length<10||text.length>2000){setError("Yanıt 10–2000 karakter olmalı.");return;}if(!window.confirm("Bu yanıt Trendyol'da müşteriye gönderilecek. Devam edilsin mi?"))return;setBusy("answer-"+id);setError("");try{const r=await fetch("/api/trendyol/questions/"+id+"/answer",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Yanıt gönderilemedi.");setMessage("Müşteri yanıtı Trendyol'a gönderildi.");setQuestions(xs=>xs.filter(x=>String(x.id)!==id));}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function approveClaim(claim:any){const id=String(claim.id||claim.claimId);const ids=(claim.items||claim.claimItems||[]).map((x:any)=>x.id||x.claimLineItemId).filter(Boolean);if(!ids.length){setError("Bu iade için kalem kimlikleri bulunamadı; onay servisine gönderilmedi.");return;}if(!window.confirm("Bu iade kalemlerini Trendyol'da onaylamak istiyor musun?"))return;setBusy("claim-"+id);try{const r=await fetch("/api/trendyol/claims/"+encodeURIComponent(id)+"/approve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({claimLineItemIdList:ids,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"İade onaylanamadı.");setMessage("İade onay isteği Trendyol'a iletildi.");setClaims(xs=>xs.filter(x=>String(x.id||x.claimId)!==id));}catch(e:any){setError(e.message);}finally{setBusy("");}}
 async function submitInvoice(){if(!invoiceOrder)return; if(!window.confirm("Fatura bağlantısı Trendyol'a gönderilecek. Bağlantının uzun süre erişilebilir olduğunu ve doğru siparişe ait olduğunu onaylıyor musun?"))return;setInvoiceBusy(true);setError("");try{const r=await fetch("/api/trendyol/invoices",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({shipmentPackageId:invoiceOrder.shipmentPackageId, ...invoiceDraft, invoiceDateTime:invoiceDraft.invoiceDateTime?Number(invoiceDraft.invoiceDateTime):undefined,confirm:true})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Fatura gönderilemedi.");setMessage("Fatura bağlantısı Trendyol'a iletildi.");setInvoiceOrder(null);setInvoiceDraft({invoiceLink:"",invoiceNumber:"",invoiceDateTime:""});}catch(e:any){setError(e.message);}finally{setInvoiceBusy(false);}}
 const nav=[["Genel Bakış",Activity],["Sorgula",Search],["Hazırla",ClipboardList],["Ürünler",Package],["Siparişler",ShoppingBag],["İadeler",RefreshCw],["Müşteri Soruları",Command],["Fatura",ArrowDownToLine],["Kampanyalar",Sparkles],["Tasarım Stüdyosu",Eye]];
 return <main className="studio">
 <aside className="studioSide"><div className="studioBrand"><b>FOR COFFEE</b><small>STORE STUDIO</small></div><div className="studioAccount"><i className={connected?"dot on":"dot"}/><div><b>Trendyol mağazası</b><small>{connection}</small></div></div><nav>{nav.map(([n,I]:any)=><button key={n} onClick={()=>setTab(n)} className={tab===n?"active":""}><I size={19}/>{n}<ChevronRight size={16}/></button>)}</nav><div className="studioSafety"><ShieldCheck/><b>Güvenli işlem</b><span>Onaysız değişiklik gönderilmez.</span></div></aside>
 <section className="studioMain"><header className="studioHeader"><div><small>FOR COFFEE / TRENDYOL OPERATIONS</small><h1>{tab}</h1></div><button className="refresh" onClick={testConnection}><RefreshCw size={17}/> Bağlantıyı test et</button></header>
 <div className="studioContent">
 <section className="studioHero"><div><small>GRADE ONE QUALITY · STORE CONTROL</small><h2>Mağaza operasyonları.<br/><em>Üç adımda, kontrol sende.</em></h2><p>Önce veriyi sorgula. Değişikliği hazırla. Son kararı sen ver.</p></div><div className="heroSeal">FC<span>STORE STUDIO</span></div></section>
 <div className="steps"><div className="step active"><b>01</b><strong>Sorgula</strong><span>Oku ve analiz et</span></div><div className="step"><b>02</b><strong>Hazırla</strong><span>Önizleme oluştur</span></div><div className="step"><b>03</b><strong>Uygula</strong><span>Açık onayla gönder</span></div></div>
 {tab==="Tasarım Stüdyosu"&&<section className="designWorkspace">
 <div className="designIntro"><div><small>FOR COFFEE · VISUAL COMMERCE STUDIO</small><h2>Mağazanı tasarla.<br/><em>Değişiklikleri anında izle.</em></h2><p>Her düzenleme sağdaki mağaza önizlemesine anında yansır. Tasarım taslağı bu tarayıcıda saklanır.</p></div><div className="designLive"><i/> CANLI ÖNİZLEME</div></div>
 <div className="designGrid"><div className="designControls">
  <div className="designSection"><div className="designSectionHead"><span>01 / MARKA VE HERO</span><b>İlk izlenim</b></div>
   <label>Marka adı<input value={storeDesign.brand} onChange={e=>updateStoreDesign({brand:e.target.value})}/></label>
   <label>Üst etiket<input value={storeDesign.eyebrow} onChange={e=>updateStoreDesign({eyebrow:e.target.value})}/></label>
   <label>Ana başlık<textarea rows={2} value={storeDesign.heroTitle} onChange={e=>updateStoreDesign({heroTitle:e.target.value})}/></label>
   <label>Açıklama<textarea rows={3} value={storeDesign.heroText} onChange={e=>updateStoreDesign({heroText:e.target.value})}/></label>
   <label>Buton metni<input value={storeDesign.buttonText} onChange={e=>updateStoreDesign({buttonText:e.target.value})}/></label>
   <label>Hero görsel URL<input value={storeDesign.heroImage} onChange={e=>updateStoreDesign({heroImage:e.target.value})} placeholder="https://..."/></label>
   <div className="designMediaBox"><b>Görsel kütüphanesi</b><small>Görsel URL'si ekle; hero alanında anında kullan veya daha sonra seç.</small><div className="designMediaAdd"><input value={mediaUrl} onChange={e=>setMediaUrl(e.target.value)} placeholder="https://site.com/gorsel.webp"/><button onClick={addMediaUrl}>Ekle</button></div>{mediaLibrary.length>0?<div className="designMediaGrid">{mediaLibrary.map(url=><div key={url}><button className="designMediaThumb" onClick={()=>updateStoreDesign({heroImage:url})} title="Hero görseli olarak kullan"><img src={url} alt="Mağaza görseli"/></button><button className="designMediaRemove" onClick={()=>removeMediaUrl(url)} aria-label="Görseli kaldır">×</button></div>)}</div>:<p className="designMediaEmpty">Henüz görsel eklenmedi. Görsel bağlantılarını burada saklayabilirsin.</p>}</div>
  </div>
  <div className="designSection"><div className="designSectionHead"><span>02 / DUYURU ŞERİDİ</span><b>Mağaza mesajı</b></div>
   <label>Duyuru metni<input value={storeDesign.announcement} onChange={e=>updateStoreDesign({announcement:e.target.value})}/></label>
   <label className="designToggle">Duyuru şeridini göster<input type="checkbox" checked={storeDesign.showAnnouncement} onChange={e=>updateStoreDesign({showAnnouncement:e.target.checked})}/></label>
  </div>
  <div className="designSection"><div className="designSectionHead"><span>03 / GÖRSEL KİMLİK</span><b>Renk ve tipografi</b></div>
   <div className="designColorGrid">{[["Arka plan","background"],["Kart yüzeyi","surface"],["Metin","text"],["Vurgu","accent"]].map(([label,key])=><label key={key}>{label}<input type="color" value={(storeDesign as any)[key]} onChange={e=>updateStoreDesign({[key]:e.target.value} as any)}/></label>)}</div>
   <label>Yazı karakteri<select value={storeDesign.font} onChange={e=>updateStoreDesign({font:e.target.value})}><option>Manrope</option><option>DM Sans</option><option>Arial</option><option>Georgia</option></select></label>
   <label>Yerleşim<select value={storeDesign.layout} onChange={e=>updateStoreDesign({layout:e.target.value})}><option value="editorial">Editorial / Asimetrik</option><option value="centered">Ortalanmış / Minimal</option><option value="split">Görsel + metin bölünmüş</option></select></label>
   <label>Ürün kartı<select value={storeDesign.cardStyle} onChange={e=>updateStoreDesign({cardStyle:e.target.value})}><option value="minimal">Minimal</option><option value="outlined">Çerçeveli</option><option value="soft">Yumuşak yüzey</option></select></label>
   <label>Köşe yuvarlaklığı <strong>{storeDesign.radius}px</strong><input type="range" min="0" max="32" value={storeDesign.radius} onChange={e=>updateStoreDesign({radius:Number(e.target.value)})}/></label>
   <label>Bölüm aralığı <strong>{storeDesign.spacing}px</strong><input type="range" min="12" max="48" value={storeDesign.spacing} onChange={e=>updateStoreDesign({spacing:Number(e.target.value)})}/></label>
  </div>
  <div className="designSection"><div className="designSectionHead"><span>04 / SAYFA BÖLÜMLERİ</span><b>İçerik görünürlüğü</b></div>
   {([["Hikâye / marka manifestosu","showStory"],["Kategoriler","showCategories"],["Öne çıkan ürünler","showProducts"],["Müşteri yorumları","showTestimonials"],["Sık sorulan sorular","showFaq"],["Footer","showFooter"]] as const).map(([label,key])=><label className="designToggle" key={key}>{label}<input type="checkbox" checked={storeDesign[key]} onChange={e=>updateStoreDesign({[key]:e.target.checked})}/></label>)}
  </div>
  <div className="designSection"><div className="designSectionHead"><span>06 / BÖLÜM SIRALAMASI</span><b>Mağaza akışını düzenle</b></div><p className="designSectionHint">Yukarı ve aşağı kontrolleriyle önizlemedeki bölümlerin sırasını değiştir.</p><div className="designOrderList">{sectionOrder.map((id,index)=><div key={id}><b>{({announcement:"Duyuru şeridi",header:"Mağaza başlığı",hero:"Ana görsel / Hero",story:"Marka hikâyesi",categories:"Kategoriler",products:"Ürün koleksiyonu",testimonials:"Müşteri yorumları",faq:"Sık sorulan sorular",footer:"Alt bilgi"} as Record<string,string>)[id]}</b><span><button disabled={index===0} onClick={()=>moveDesignSection(id,-1)} aria-label="Yukarı taşı">↑</button><button disabled={index===sectionOrder.length-1} onClick={()=>moveDesignSection(id,1)} aria-label="Aşağı taşı">↓</button></span></div>)}</div></div>
  <div className="designSection"><div className="designSectionHead"><span>05 / BÖLÜM İÇERİKLERİ</span><b>Metinleri kendin düzenle</b></div>
   <label>Marka hikâyesi başlığı<input value={storeDesign.storyTitle} onChange={e=>updateStoreDesign({storyTitle:e.target.value})}/></label>
   <label>Marka hikâyesi metni<textarea rows={2} value={storeDesign.storyText} onChange={e=>updateStoreDesign({storyText:e.target.value})}/></label>
   <label>1. kategori<input value={storeDesign.categoryOne} onChange={e=>updateStoreDesign({categoryOne:e.target.value})}/></label>
   <label>2. kategori<input value={storeDesign.categoryTwo} onChange={e=>updateStoreDesign({categoryTwo:e.target.value})}/></label>
   <label>3. kategori<input value={storeDesign.categoryThree} onChange={e=>updateStoreDesign({categoryThree:e.target.value})}/></label>
   <label>Müşteri yorumları başlığı<input value={storeDesign.testimonialTitle} onChange={e=>updateStoreDesign({testimonialTitle:e.target.value})}/></label>
   <label>Müşteri yorum metni<textarea rows={2} value={storeDesign.testimonialText} onChange={e=>updateStoreDesign({testimonialText:e.target.value})}/></label>
   <label>SSS başlığı<input value={storeDesign.faqTitle} onChange={e=>updateStoreDesign({faqTitle:e.target.value})}/></label>
   <label>SSS kısa metni<textarea rows={2} value={storeDesign.faqText} onChange={e=>updateStoreDesign({faqText:e.target.value})}/></label>
   <label>Footer alt slogan<input value={storeDesign.footerTagline} onChange={e=>updateStoreDesign({footerTagline:e.target.value})}/></label>
  </div>
  <div className="designSection"><div className="designSectionHead"><span>07 / BÖLÜM SIRALAMASI</span><b>Gerçek mağaza ürünleri</b></div><p className="designSectionHint">Önizlemede sabit örnek ürünler yerine Trendyol API üzerinden mağaza ürünlerini görüntüle.</p><button className="designLoadProducts" onClick={loadPreviewProducts} disabled={busy==="design-products"}>{busy==="design-products"?"Ürünler getiriliyor…":"Trendyol ürünlerini önizlemeye yükle"}</button><small className="designLoadStatus">{previewProductsLoaded?previewProducts.length+" ürün önizlemeye bağlı.": "Henüz gerçek ürün verisi yüklenmedi."}</small></div>
  <div className="designSection"><div className="designSectionHead"><span>09 / HAZIR TASARIMLAR</span><b>Tek dokunuşla görünüm</b></div><div className="designPresetGrid"><button onClick={()=>applyDesignPreset("editorial")}><b>Editorial</b><small>Premium yayın estetiği</small></button><button onClick={()=>applyDesignPreset("monochrome")}><b>Monochrome</b><small>Net ve minimal</small></button><button onClick={()=>applyDesignPreset("gallery")}><b>Gallery</b><small>Görsel odaklı</small></button></div></div>
  <div className="designActions"><div className="designFileActions"><button onClick={importStoreDesign}>Tasarım içe aktar</button><button onClick={exportStoreDesign}>JSON dışa aktar</button><button onClick={resetStoreDesign}>Varsayılana dön</button></div><span>{designLoaded?"Taslak otomatik kaydediliyor":"Tasarım yükleniyor…"}</span></div>
 </div><div className="designPreviewColumn"><div className="previewToolbar"><div><b>Mağaza görünümü</b><small>Önizleme · değişiklikler anlık</small></div><span><i/> LIVE</span></div><div className="previewDeviceBar"><b>Ekran boyutu</b><div><button className={previewDevice==="desktop"?"active":""} onClick={()=>setPreviewDevice("desktop")}>Masaüstü</button><button className={previewDevice==="tablet"?"active":""} onClick={()=>setPreviewDevice("tablet")}>Tablet</button><button className={previewDevice==="mobile"?"active":""} onClick={()=>setPreviewDevice("mobile")}>Mobil</button></div></div>
  <div className={"storePreviewFrame "+previewDevice}><div className="storePreview" style={{background:storeDesign.background,color:storeDesign.text,fontFamily:storeDesign.font}}>
   {storeDesign.showAnnouncement&&<div className="storeAnnouncement" style={{background:storeDesign.text,color:storeDesign.surface,order:sectionOrder.indexOf("announcement")}}>{storeDesign.announcement}</div>}<header className="storePreviewHeader" style={{background:storeDesign.surface,order:sectionOrder.indexOf("header")}}><b>{storeDesign.brand}</b><nav><span>Kahveler</span><span>Hikâyemiz</span><span>İletişim</span></nav><button style={{background:storeDesign.text,color:storeDesign.surface}}>Sepet 0</button></header>
   <section className={"storePreviewHero "+storeDesign.layout} style={{background:storeDesign.heroImage?("linear-gradient(90deg,"+storeDesign.background+"ee,"+storeDesign.background+"66),url("+storeDesign.heroImage+") center/cover"):storeDesign.background,padding:storeDesign.spacing,order:sectionOrder.indexOf("hero")}}>
    <div><small style={{color:storeDesign.accent}}>{storeDesign.eyebrow}</small><h2>{storeDesign.heroTitle}</h2><p>{storeDesign.heroText}</p><button style={{background:storeDesign.accent,color:"#fff",borderRadius:storeDesign.radius}}>{storeDesign.buttonText}</button></div>
    {!storeDesign.heroImage&&<div className="previewArt" style={{borderColor:storeDesign.accent,color:storeDesign.accent}}>FC<span>SELECTED COFFEE</span></div>}
   </section>
   {storeDesign.showStory&&<section className="storePreviewStory" style={{order:sectionOrder.indexOf("story")}}><small style={{color:storeDesign.accent}}>OUR PHILOSOPHY</small><h3>{storeDesign.storyTitle}</h3><p>{storeDesign.storyText}</p></section>}
   {storeDesign.showCategories&&<section className="storePreviewSection" style={{order:sectionOrder.indexOf("categories")}}><small style={{color:storeDesign.accent}}>KEŞFET</small><h3>Kahve koleksiyonları</h3><div className="previewCategoryGrid"><div>{storeDesign.categoryOne}</div><div>{storeDesign.categoryTwo}</div><div>{storeDesign.categoryThree}</div></div></section>}
   {storeDesign.showProducts&&<section className="storePreviewSection" style={{order:sectionOrder.indexOf("products")}}><small style={{color:storeDesign.accent}}>SEÇKİMİZ</small><h3>Öne çıkan kahveler</h3><div className="previewProductGrid">{(previewProducts.length?previewProducts.slice(0,3):[{title:"Guatemala Antigua",variants:[{salePrice:549}]},{title:"Colombia Supremo",variants:[{salePrice:549}]},{title:"Ethiopia Sidamo",variants:[{salePrice:549}]}] as Product[]).map((product,i)=>{const variant=product.variants?.[0];const price=variant?.salePrice??product.minPrice??null;const stock=product.totalStock??0;const rawImage=product.images?.[0];const imageUrl=typeof rawImage==="string"?rawImage:rawImage?.url||rawImage?.imageUrl;return <article className={storeDesign.cardStyle} style={{background:storeDesign.surface,borderRadius:storeDesign.radius}} key={product.groupId||product.title}><div className="previewProductImage" style={{background:i===0?"#e8e9e5":i===1?"#e2e5e7":"#ece8e1"}}>{imageUrl?<img src={imageUrl} alt={product.title}/>:"FOR COFFEE"}</div><b>{product.title}</b><small>{previewProducts.length?product.variantCount+" varyant · "+stock+" stok":"Örnek ürün · 250 g"}</small><strong>{price==null?"Fiyat bilgisi yok":money(price)}</strong></article>;})}</div></section>}
   {storeDesign.showTestimonials&&<section className="storePreviewStory" style={{order:sectionOrder.indexOf("testimonials")}}><small style={{color:storeDesign.accent}}>KAHVE SEVERLER NE DİYOR?</small><h3>{storeDesign.testimonialTitle}</h3><p>“{storeDesign.testimonialText}”</p></section>}
   {storeDesign.showFaq&&<section className="storePreviewSection previewFaq" style={{order:sectionOrder.indexOf("faq")}}><small style={{color:storeDesign.accent}}>DESTEK</small><h3>{storeDesign.faqTitle}</h3><p>{storeDesign.faqText}</p></section>}
   {storeDesign.showFooter&&<footer className="storePreviewFooter" style={{background:storeDesign.text,color:storeDesign.surface,order:sectionOrder.indexOf("footer")}}>{storeDesign.brand} <span>{storeDesign.footerTagline}</span></footer>}
  </div></div><div className="previewDisclaimer">Bu, tasarım düzenleyicisinin anlık mağaza simülasyonudur. Trendyol mağaza sayfasına otomatik yayın yapmaz; gerçek mağaza görünümünü değiştirmek için Trendyol'un desteklediği yayınlama/mağaza özelleştirme imkânı ayrıca doğrulanmalıdır.</div>
 </div></div></section>}
 {error&&<div className="notice error"><CircleAlert/>{error}<button onClick={()=>setError("")}><X size={16}/></button></div>}
 {message&&<div className="notice success"><CheckCircle2/>{message}<button onClick={()=>setMessage("")}><X size={16}/></button></div>}
 <section className="connectionPanel"><div><small>API BAĞLANTISI</small><h3>{connected?"Trendyol bağlantısı aktif":"Trendyol bağlantısı bekleniyor"}</h3><p>{connection}</p></div><span className={connected?"connectionBadge good":"connectionBadge"}>{busy==="connection"?<Loader2 className="spin"/>:connected?<CheckCircle2/>:<CircleAlert/>}{busy==="connection"?"Kontrol":connected?"Bağlandı":"Kontrol gerekli"}</span></section>
 {tab==="Genel Bakış"||tab==="Sorgula"? <section className="stagePanel"><div className="stageTitle"><span>01 / SORGULA</span><h3>Veriyi oku, raporla, analiz et.</h3><p>Bu işlemler Trendyol mağazasında değişiklik yapmaz.</p></div><div className="queryActions"><button onClick={queryProducts} disabled={!!busy}><Package/>{busy==="products"?"Ürünler alınıyor":"Ürünleri getir"}</button><button onClick={()=>queryOrders()} disabled={!!busy}><ShoppingBag/>{busy==="orders"?"Siparişler alınıyor":"Son siparişleri getir"}</button><button onClick={testConnection} disabled={!!busy}><Activity/>Bağlantıyı doğrula</button></div></section>:null}
  {preview&&<section className="previewPanel"><div className="stageTitle"><span>ÖNİZLEME · {preview.previewId.slice(0,8)}</span><h3>{preview.mode==="content"?"Ürün içerik değişiklikleri":preview.groupTitle?`${preview.groupTitle} — tüm varyantlar`:"Gönderilecek değişiklikler"}</h3><p>{preview.groupVariantCount?`${preview.groupVariantCount} barkodun her birine ${preview.groupStock} adet stok atanacak.`:""}</p><p>{preview.warning}</p>{preview.mode==="content"&&<div className="contentPreviewSummary"><b>Gönderilecek yeni içerik</b>{preview.contentTitle!==undefined&&<p><strong>Başlık:</strong> {preview.contentTitle}</p>}{preview.contentDescription!==undefined&&<p><strong>Açıklama:</strong> {preview.contentDescription}</p>}{preview.contentImages!==undefined&&<p><strong>Görsel:</strong> {preview.contentImages.length} URL</p>}{preview.contentAttributes!==undefined&&<p><strong>Özellik:</strong> {preview.contentAttributes.length} kayıt</p>}</div>}</div><div className="previewRows">{(preview.changes||[]).map((c:any)=><div key={c.barcode}><b>{c.barcode}</b>{c.quantity!==undefined&&<span>Stok: <del>{c.before?.quantity??"—"}</del> → <strong>{c.quantity}</strong></span>}{c.salePrice!==undefined&&<span>Satış fiyatı: <del>{money(c.before?.salePrice)}</del> → <strong>{money(c.salePrice)}</strong></span>}{c.listPrice!==undefined&&<span>Liste fiyatı: <del>{money(c.before?.listPrice)}</del> → <strong>{money(c.listPrice)}</strong></span>}</div>)}</div><p className="expiry">Önizleme {new Date(preview.expiresAt).toLocaleTimeString("tr-TR")} saatine kadar geçerli.</p><label className="confirmLine"><input type="checkbox" checked={confirmText==="ONAYLIYORUM"} onChange={e=>setConfirmText(e.target.checked?"ONAYLIYORUM":"")}/> Bu değişiklikleri Trendyol'a göndermek istediğimi onaylıyorum.</label><button className="applyAction" disabled={confirmText!=="ONAYLIYORUM"||!!busy} onClick={apply}>{busy==="apply"?<Loader2 className="spin"/>:<Upload/>}Onayla ve uygula</button><button className="cancelAction" onClick={()=>setPreview(null)}>Vazgeç</button></section>}
 {(tab==="Genel Bakış"||tab==="Ürünler") && (
  <section className="dataPanel">
   <div className="dataHead">
    <div><small>SORGULAMA SONUCU</small><h3>Ürünler <span>{products.length}</span></h3></div>
    <button onClick={queryProducts} disabled={!!busy}><RefreshCw/>Yenile</button>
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
 {(tab==="Genel Bakış"||tab==="Siparişler") && (
  <section className="dataPanel">
   <div className="dataHead">
    <div>
     <small>SORGULAMA SONUCU</small>
     <h3>Sipariş yönetimi <span>{orders.length}</span></h3>
     <label>Durum filtresi
      <select value={orderStatus} onChange={e=>{setOrderStatus(e.target.value);queryOrders(e.target.value);}}>
       <option value="Created">Yeni siparişler</option><option value="Picking">İşleme alınanlar</option><option value="Invoiced">Faturalananlar</option><option value="Shipped">Kargolananlar</option><option value="Delivered">Teslim edilenler</option><option value="Cancelled">İptal edilenler</option><option value="Returned">İade edilenler</option>
      </select>
     </label>
    </div>
    <button onClick={()=>queryOrders()} disabled={!!busy}><RefreshCw/>Yenile</button>
   </div>
   {orders.length === 0 ? (
    <p className="empty">Henüz sipariş sorgulanmadı. Sorgula bölümünden son siparişleri getir.</p>
   ) : (
    <>
     <div className="tableWrap">
      <table>
       <thead><tr><th>Sipariş no</th><th>Müşteri</th><th>Tutar</th><th>Paket / İşlem</th></tr></thead>
       <tbody>
        {orders.map((o,i)=>(
         <tr key={o.shipmentPackageId||i}>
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
        <div className="orderActions"><button onClick={()=>window.print()}>Yazdır / PDF</button><button onClick={()=>setExpandedOrderId("")}>Kapat</button></div>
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
       {/tex|trendyol\\s*express|aras/i.test(String(o.cargoProviderName||o.cargoCompany||""))&&o.cargoTrackingNumber&&(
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
 {tab==="Müşteri Soruları"&&<section className="dataPanel"><div className="dataHead"><div><small>TRENDYOL SORU & CEVAP</small><h3>Yanıt bekleyen sorular <span>{questions.length}</span></h3></div><button onClick={queryQuestions} disabled={!!busy}>Soruları getir</button></div>{questions.length?questions.map((q:any)=><article className="editVariant" key={q.id}><div className="variantIdentity"><b>{q.productName||"Ürün adı yok"}</b><small>{q.userName||"Müşteri"} · {q.status}</small><p>{q.text}</p>{q.imageUrl&&<a href={q.imageUrl} target="_blank" rel="noreferrer">Ürün görselini aç</a>}</div><label>Yanıtın<textarea rows={3} maxLength={2000} value={questionReplies[String(q.id)]||""} onChange={e=>setQuestionReplies(s=>({...s,[String(q.id)]:e.target.value}))} placeholder="Müşteriye yanıtınızı yazın (10–2000 karakter)"/></label><button className="contentPrepare" onClick={()=>answerQuestion(q)} disabled={!!busy||q.status!=="WAITING_FOR_ANSWER"}>{busy==="answer-"+q.id?"Gönderiliyor…":"Yanıtı gönder"}</button></article>):<p className="empty">Yanıt bekleyen sorular henüz alınmadı. Soruları getir düğmesine bas.</p>}</section>}
 {tab==="Fatura"&&<section className="dataPanel"><div className="dataHead"><div><small>TRENDYOL FATURA ENTEGRASYONU</small><h3>Fatura bağlantısı gönder</h3></div></div>{invoiceOrder?<><p>Sipariş: <b>{invoiceOrder.orderNumber||invoiceOrder.shipmentPackageId}</b> · Paket ID: {invoiceOrder.shipmentPackageId}</p><label>HTTPS fatura PDF bağlantısı<input value={invoiceDraft.invoiceLink} onChange={e=>setInvoiceDraft(s=>({...s,invoiceLink:e.target.value}))} placeholder="https://..."/></label><label>Fatura numarası (mikro ihracat / yurt dışı için zorunlu)<input value={invoiceDraft.invoiceNumber} onChange={e=>setInvoiceDraft(s=>({...s,invoiceNumber:e.target.value.toUpperCase()}))} placeholder="ABC2026000000001"/></label><label>Fatura tarihi Unix timestamp (opsiyonel)<input inputMode="numeric" value={invoiceDraft.invoiceDateTime} onChange={e=>setInvoiceDraft(s=>({...s,invoiceDateTime:e.target.value}))} placeholder="Saniye veya milisaniye"/></label><p className="empty">Fatura bağlantısı yasal saklama süresi boyunca erişilebilir olmalıdır. Fatura PDF'sini sistemimiz barındırmaz; verdiğin HTTPS bağlantısını Trendyol'a iletir.</p><button className="contentPrepare" onClick={submitInvoice} disabled={invoiceBusy||!invoiceDraft.invoiceLink.startsWith("https://")}>{invoiceBusy?"Gönderiliyor…":"Onayla ve Trendyol'a gönder"}</button></>:<p className="empty">Önce Siparişler bölümünden bir siparişin “Fatura bağlantısı gönder” düğmesine bas.</p>}</section>}
 {tab==="Kampanyalar"&&<section className="dataPanel"><div className="dataHead"><div><small>MAĞAZA PAZARLAMA</small><h3>Kampanya yönetimi</h3></div></div><p className="empty">Trendyol satıcı API dokümanlarında bu panel için doğrulanmış kampanya oluşturma/düzenleme uç noktası henüz eklenmedi. Bu nedenle kampanya alanı şimdilik salt bilgi olarak gösteriliyor; sahte işlem düğmesi yok.</p></section>}
 {selectedProduct&&<div className="modalBackdrop" onClick={()=>setSelectedProduct(null)}><section className="productModal" onClick={e=>e.stopPropagation()}><header className="modalHeader"><div><small>ÜRÜN KARTI / DETAYLI YÖNETİM</small><h2>{selectedProduct.title}</h2><p>{selectedProduct.brand||"For Coffee"} · {selectedProduct.category||"Kategori bilgisi yok"}</p></div><button onClick={()=>setSelectedProduct(null)}><X/></button></header><div className="modalBody">
{selectedProduct.images?.length>0&&<div className="modalImages">{selectedProduct.images.slice(0,5).map((im:any,i:number)=>{const src=typeof im==="string"?im:im.url||im.imageUrl;return src?<img key={i} src={src} alt={selectedProduct.title}/>:null})}</div>}
{selectedProduct.description&&<section className="descriptionPanel"><small>ÜRÜN AÇIKLAMASI</small><p>{selectedProduct.description}</p></section>}<section className="contentEditor"><div className="sectionHeading"><div><small>ÜRÜN İÇERİĞİ</small><h3>Başlık, açıklama, görseller ve özellikler</h3></div><span>Trendyol içerik servisi</span></div><label>Ürün başlığı<input value={contentDraft.title} onChange={e=>setContentDraft(v=>({...v,title:e.target.value}))} maxLength={100}/></label><label>Ürün açıklaması<textarea rows={7} value={contentDraft.description} onChange={e=>setContentDraft(v=>({...v,description:e.target.value}))}/></label><label>Görsel HTTPS adresleri <small>Her satıra bir URL (en fazla 8)</small><textarea rows={4} value={contentDraft.images} onChange={e=>setContentDraft(v=>({...v,images:e.target.value}))} placeholder="https://..."/></label><label>Ürün özellikleri (JSON)<small>Tüm mevcut özellikler birlikte gönderilmelidir.</small><textarea rows={7} value={contentDraft.attributes} onChange={e=>setContentDraft(v=>({...v,attributes:e.target.value}))}/></label><button className="contentPrepare" onClick={prepareContentEdits} disabled={!!busy}>İçerik değişikliklerini önizle</button></section><section className="detailInfo"><div><small>ANA ÜRÜN</small><b>{selectedProduct.title}</b></div><div><small>VARYANT</small><b>{selectedProduct.variantCount}</b></div><div><small>TOPLAM STOK</small><b>{selectedProduct.totalStock}</b></div><div><small>FİYAT ARALIĞI</small><b>{money(selectedProduct.minPrice)}{selectedProduct.maxPrice&&selectedProduct.maxPrice!==selectedProduct.minPrice?" – "+money(selectedProduct.maxPrice):""}</b></div></section>
<section className="salesPanel"><div><small>SON 30 GÜN SATIŞ ANALİZİ</small><h3>{salesBusy?"Satış verileri yükleniyor":sales?.error?"Analiz alınamadı":"Tamamlanan siparişler"}</h3></div>{salesBusy?<Loader2 className="spin"/>:sales?.error?<p>{sales.error}</p>:<><div className="salesStats"><div><b>{Object.values((sales?.byBarcode||{}) as Record<string,any>).reduce((n:any,v:any)=>n+v.quantity,0)}</b><span>Satılan adet</span></div><div><b>{money(Object.values((sales?.byBarcode||{}) as Record<string,any>).reduce((n:any,v:any)=>n+v.revenue,0))}</b><span>Satış tutarı*</span></div><div><b>{Object.values((sales?.byBarcode||{}) as Record<string,any>).reduce((n:any,v:any)=>n+v.orderCount,0)}</b><span>Ürün satır adedi</span></div></div><p>Yalnızca teslim edildi durumundaki siparişler. {sales?.truncated?"İlk 1.000 paket tarandı; sonuç eksik olabilir.":"30 günlük sorgu."} *Sipariş satır verisinden hesaplanır.</p></>}</section>
<section className="contentEditor"><div className="sectionHeading"><div><small>VARYANT BİLGİLERİ</small><h3>Her varyantın operasyonel bilgileri</h3></div><span>V2 varyant servisi</span></div>{selectedProduct.variants.map((v:any)=>{const d=variantMetaDrafts[v.barcode]||{};return <div className="editVariant" key={"meta-"+v.barcode}><div className="variantIdentity"><b>{v.barcode||"Barkodsuz varyant"}</b><small>{(v.attributes||[]).map((a:any)=>a.value||a.attributeValue||a.name).filter(Boolean).join(" · ")}</small></div>{v.barcode?<div className="variantInputs"><label>Stok kodu<input value={d.stockCode||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,stockCode:e.target.value}}))}/></label><label>Menşei kodu<input value={d.origin||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,origin:e.target.value}}))}/></label><label>KDV oranı<input inputMode="decimal" value={d.vatRate||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,vatRate:e.target.value}}))}/></label><label>Desi / ağırlık<input inputMode="decimal" value={d.dimensionalWeight||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,dimensionalWeight:e.target.value}}))}/></label><label>Lot numarası<input value={d.lotNumber||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,lotNumber:e.target.value}}))}/></label><label>Konum bazlı teslimat<select value={d.locationBasedDelivery||""} onChange={e=>setVariantMetaDrafts(s=>({...s,[v.barcode]:{...d,locationBasedDelivery:e.target.value}}))}><option value="">Değiştirme</option><option value="ENABLED">Etkin</option><option value="DISABLED">Kapalı</option></select></label></div>:null}</div>})}<button className="contentPrepare" onClick={prepareVariantMeta} disabled={!!busy}>Varyant bilgilerini önizle</button></section><section className="contentEditor"><div className="sectionHeading"><div><small>TESLİMAT AYARLARI</small><h3>Kargoya verme süresi</h3></div><span>V2 teslimat servisi</span></div>{selectedProduct.variants.map((v:any)=>v.barcode?<label key={"delivery-"+v.barcode}>{v.barcode} · Gün<input type="number" min="0" max="30" inputMode="numeric" value={deliveryDrafts[v.barcode]||""} onChange={e=>setDeliveryDrafts(s=>({...s,[v.barcode]:e.target.value}))} placeholder="0 = bugün"/></label>:null)}<button className="contentPrepare" onClick={prepareDelivery} disabled={!!busy}>Teslimat bilgilerini önizle</button></section><section className="editVariants"><div className="sectionHeading"><div><small>VARYANT YÖNETİMİ</small><h3>Stok ve fiyat düzenle</h3></div><span>Önce önizleme</span></div>{selectedProduct.variants.map((v:any,i:number)=>{const d=drafts[v.barcode]||{quantity:"",salePrice:"",listPrice:""};const sold=sales?.byBarcode?.[v.barcode];return <div className="editVariant" key={v.barcode||i}><div className="variantIdentity"><b>{(v.attributes||[]).map((a:any)=>a.value||a.attributeValue||a.name).filter(Boolean).join(" · ")||v.stockCode||("Varyant "+(i+1))}</b><code>{v.barcode||"Barkod bulunmuyor"}</code><small>Mevcut stok: {v.quantity??"—"} · Fiyat: {money(v.salePrice)}</small>{sold&&<small>Son 30 gün: {sold.quantity} adet · {money(sold.revenue)}</small>}</div>{v.barcode?<div className="variantInputs"><label>Stok<input inputMode="numeric" value={d.quantity} onChange={e=>setDrafts(s=>({...s,[v.barcode]:{...d,quantity:e.target.value}}))}/></label><label>Satış fiyatı ₺<input inputMode="decimal" value={d.salePrice} onChange={e=>setDrafts(s=>({...s,[v.barcode]:{...d,salePrice:e.target.value}}))}/></label><label>Liste fiyatı ₺<input inputMode="decimal" value={d.listPrice} onChange={e=>setDrafts(s=>({...s,[v.barcode]:{...d,listPrice:e.target.value}}))}/></label></div>:<p>Bu varyant barkodsuz olduğu için güncellenemez.</p>}</div>})}</section></div><footer className="modalFooter"><button className="cancelAction" onClick={()=>setSelectedProduct(null)}>Kapat</button><button className="primaryAction" onClick={prepareProductEdits} disabled={!!busy}>{busy==="prepare"?"Hazırlanıyor…":"Değişiklikleri önizle"}</button></footer></section></div>}
 <section className="policy"><ShieldCheck/><div><b>Uygulama güvenliği</b><p>Sorgula salt okunurdur. Hazırla yalnızca 10 dakika geçerli imzalı bir önizleme üretir. Uygula için ayrıca açık onay gerekir.</p></div></section>
 <footer className="studioFooter"><span>FOR COFFEE STORE STUDIO</span><span>GRADE ONE QUALITY</span></footer>
 </div></section></main>
}
