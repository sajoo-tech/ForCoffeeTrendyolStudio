"use client";

import { useEffect, useMemo, useState } from "react";
import { Printer, Search, Package, Loader2 } from "lucide-react";
import productSheet from "../label-studio/data/productSheet.json";

type Product = {
  groupId: string;
  title: string;
  variants?: Array<{ barcode?: string; title?: string; stockCode?: string; quantity?: number }>;
  [key: string]: any;
};
type Props = { products: Product[]; onLoadProducts: () => void; busy?: boolean };
type Passport = (typeof productSheet)[keyof typeof productSheet] & { levels?: { body: number; acidity: number; roast: number } };

const normalize = (value: string) => value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, " ").trim();
const escapeHtml = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c));
const today = () => new Date().toLocaleDateString("tr-TR");
const initial = { roastDate: today(), bestBefore: "", netWeight: "250 g" };

function findPassport(title: string): Passport | undefined {
  const target = normalize(title).replace(/\b(colombia|kolombiya)\b/g, "colombia");
  const entries = Object.entries(productSheet) as [string, Passport][];
  return entries.find(([slug, row]) => {
    const name = normalize(row.name || slug.replace(/-/g, " ")).replace(/\b(kolombiya|colombia)\b/g, "colombia");
    const key = normalize(slug.replace(/-/g, " ")).replace(/\b(kolombiya|colombia)\b/g, "colombia");
    return (name.length > 4 && target.includes(name)) || (key.length > 5 && target.includes(key));
  })?.[1];
}

function makeLabel(product: Product, passport: Passport | undefined, fields: typeof initial, templateUrl: string) {
  const p = passport || ({} as Passport);
  const levels = p.levels || { body: 3, acidity: 3, roast: 3 };
  const notes = [p.taste1, p.taste2, p.taste3, p.taste4].filter(Boolean);
  const text = (value: unknown, x: number, y: number, width: number, align: "left" | "center" | "right" = "left", extra = "") =>
    value ? `<span class="fillText ${extra}" style="left:${x / 1200 * 100}%;top:${y / 1800 * 100}%;width:${width / 1200 * 100}%;text-align:${align}">${escapeHtml(value)}</span>` : "";
  const noteLines = notes.map((note, i) => text(note, 58, 352 + i * 66, 435)).join("");
  const origin = [
    [p.origin, 366], [p.region, 422], [p.altitude, 478], [p.variety, 534], [p.process, 590],
  ].map(([value, y]) => text(value, 760, Number(y), 385)).join("");
  const dots = (count: number, centers: number[], y: number) => centers.slice(0, Math.max(0, Math.min(5, count))).map((x) =>
    `<i class="ratingDot" style="left:${x / 1200 * 100}%;top:${y / 1800 * 100}%"></i>`).join("");
  const roastDots = dots(Number(levels.roast || 3), [235, 273, 311, 349, 387], 820);
  const acidityDots = dots(Number(levels.acidity || 3), [700, 738, 776, 814, 852], 820);
  const bodyDots = dots(Number(levels.body || 3), [1025, 1063, 1101, 1139, 1177], 820);
  const production = [
    text(fields.roastDate, 45, 1105, 250, "center"),
    text(fields.bestBefore, 300, 1105, 250, "center"),
    text(p.lot, 560, 1105, 245, "center"),
    text(p.cert, 820, 1105, 300, "center"),
  ].join("");
  return `<article class="label"><img class="template" src="${escapeHtml(templateUrl)}" alt="Sabit ürün pasaportu şablonu"/><div class="overlay">${noteLines}${origin}${roastDots}${acidityDots}${bodyDots}${production}</div></article>`;
}

export default function LabelPrintCenter({ products, onLoadProducts, busy = false }: Props) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [fields, setFields] = useState(initial);
  const [copies, setCopies] = useState("4");
  const [paper, setPaper] = useState<"A4" | "single">("A4");
  const [templateUrl, setTemplateUrl] = useState("");
  const [templateError, setTemplateError] = useState("");
  const product = products.find((p) => p.groupId === selected) || products[0];
  const passport = product ? findPassport(product.title) : undefined;
  const filtered = useMemo(() => products.filter((p) => p.title.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))), [products, search]);

  useEffect(() => {
    let active = true;
    fetch("/api/passport-template", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.url) throw new Error(data.error || "Sabit şablon yüklenemedi.");
        if (active) setTemplateUrl(data.url);
      })
      .catch((error) => { if (active) setTemplateError(error instanceof Error ? error.message : "Şablon yüklenemedi."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!product) return;
    try {
      const saved = localStorage.getItem("forcoffee-passport-fields:" + product.groupId);
      setFields(saved ? { ...initial, ...JSON.parse(saved) } : initial);
    } catch { setFields(initial); }
  }, [product?.groupId]);

  useEffect(() => {
    if (!product) return;
    try { localStorage.setItem("forcoffee-passport-fields:" + product.groupId, JSON.stringify(fields)); } catch {}
  }, [fields, product?.groupId]);

  const label = product && templateUrl ? makeLabel(product, passport, fields, templateUrl) : "";

  function printLabels() {
    if (!product || !templateUrl) return;
    const count = Math.max(1, Math.min(40, Number(copies) || 1));
    const labels = Array.from({ length: count }, () => label).join("");
    const popup = window.open("", "_blank");
    if (!popup) { alert("Baskı penceresi açılamadı. Tarayıcıda açılır pencerelere izin verin."); return; }
    popup.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>FOR COFFEE · Ürün Pasaportu</title><style>
      @page{size:A4;margin:10mm}*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:Arial,sans-serif}
      .sheet{display:grid;grid-template-columns:90mm 90mm;grid-auto-rows:135mm;gap:4mm;justify-content:center;align-content:start}
      .label{position:relative;width:90mm;height:135mm;overflow:hidden;break-inside:avoid;page-break-inside:avoid;background:#fff}
      .template{position:absolute;inset:0;width:100%;height:100%;display:block}
      .overlay{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
      .fillText{position:absolute;transform:translateY(-50%);font:700 2.15mm/1.12 Arial,sans-serif;color:#171717;white-space:nowrap;overflow:hidden}
      .ratingDot{position:absolute;width:2.15mm;height:2.15mm;border-radius:50%;background:#171717;transform:translate(-50%,-50%)}
      @media screen{body{padding:12px;background:#ececec}.sheet{background:white;padding:8mm;width:max-content;margin:auto;box-shadow:0 2px 18px #0002}}
      @media print{.sheet{gap:4mm}}
      ${paper === "single" ? "@page{size:90mm 135mm;margin:0}.sheet{display:block}.label{break-after:auto}" : ""}
    </style></head><body><main class="sheet">${labels}</main><script>window.onload=()=>setTimeout(()=>window.print(),350)</script></body></html>`);
    popup.document.close();
  }

  const update = (key: keyof typeof initial, value: string) => setFields((s) => ({ ...s, [key]: value }));

  return <section className="labelCenter">
    <div className="labelIntro"><div><small>FOR COFFEE · PRINT WORKSPACE</small><h2>Sabit Ürün Pasaportu</h2><p>Ürünü seç; kayıtlı tadım ve menşe bilgileri sabit şablona otomatik yerleşsin.</p></div><button onClick={onLoadProducts} disabled={busy}><Package size={16}/>{busy ? "Yükleniyor…" : "Trendyol ürünlerini getir"}</button></div>
    <div className="labelLayout">
      <aside className="labelProducts"><h3>Ürün kataloğu</h3><label className="labelSearch"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ürün ara…"/></label>
        {filtered.length ? filtered.map((p) => <button key={p.groupId} className={selected === p.groupId || (!selected && product?.groupId === p.groupId) ? "selected" : ""} onClick={() => setSelected(p.groupId)}><span>{p.title}</span><small>{p.variants?.length || 0} varyant</small></button>) : <p className="labelEmpty">Ürün bulunamadı. Önce Trendyol ürünlerini getir.</p>}
      </aside>
      <div className="labelEditor">
        {product ? <>
          <div className="labelEditorHead"><div><small>SABİT ŞABLON · OTOMATİK ÜRÜN VERİSİ</small><h3>{product.title}</h3></div><span>90 × 135 mm · Otomatik kayıt</span></div>
          <div className="labelFields">
            <label>Kavurma tarihi<input value={fields.roastDate} onChange={e=>update("roastDate",e.target.value)} /></label>
            <label>S.K.T. / T.E.T.T.<input value={fields.bestBefore} onChange={e=>update("bestBefore",e.target.value)} placeholder="GG.AA.YYYY"/></label>
            <label>Gramaj<input value={fields.netWeight} onChange={e=>update("netWeight",e.target.value)} /></label>
          </div>
          <div className="labelPreviewWrap"><div className="labelPreview">{templateUrl ? <div className="previewLabel" dangerouslySetInnerHTML={{ __html: label }} /> : <div className="labelLoading"><Loader2 className="spin"/>Sabit şablon yükleniyor…</div>}</div></div>
          {templateError && <p className="labelError">{templateError}</p>}
          {!passport && <p className="labelError">Bu ürün için pasaport veri kaydı bulunamadı. Ürün adı ile veri tabanındaki ürün adı eşleşmiyor.</p>}
          <div className="labelActions"><label>Adet<input type="number" min="1" max="40" value={copies} onChange={e=>setCopies(e.target.value)}/></label><label>Çıktı<select value={paper} onChange={e=>setPaper(e.target.value as "A4"|"single")}><option value="A4">A4 · 4 etiket / sayfa</option><option value="single">Tek etiket · 90 × 135 mm</option></select></label><button onClick={printLabels} disabled={!templateUrl || !passport}><Printer size={17}/> Baskı önizlemesi ve yazdır</button></div>
        </> : <div className="labelEmpty">Etiket hazırlamak için soldan bir ürün seçin veya Trendyol ürünlerini getirin.</div>}
      </div>
    </div>
    <style jsx>{`
      .labelCenter{display:grid;gap:16px}.labelIntro{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:22px;border:1px solid #e6e7e9;border-radius:16px;background:#fff}.labelIntro small,.labelEditorHead small{font-size:10px;letter-spacing:1.5px;color:#a18a5d;font-weight:800}.labelIntro h2{font:800 23px Manrope;margin:7px 0}.labelIntro p{margin:0;color:#7e848d;font-size:12px}.labelIntro button,.labelActions button{display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:10px;background:#202329;color:#fff;padding:12px 15px;font-weight:700;font-size:12px}.labelLayout{display:grid;grid-template-columns:270px minmax(0,1fr);gap:15px;align-items:start}.labelProducts,.labelEditor{background:#fff;border:1px solid #e6e7e9;border-radius:15px;padding:17px;min-width:0}.labelProducts h3,.labelEditorHead h3{font-size:14px;margin:0 0 12px}.labelSearch{display:flex;align-items:center;gap:8px;padding:0 10px;border:1px solid #e5e7eb;border-radius:9px;margin-bottom:10px;color:#9298a0}.labelSearch input{width:100%;height:38px;border:0;outline:0}.labelProducts>button{display:flex;width:100%;justify-content:space-between;gap:8px;text-align:left;padding:11px 9px;border:0;border-radius:8px;background:transparent;color:#333;font-size:11px}.labelProducts>button.selected{background:#f3f0e8;color:#806d48}.labelProducts>button small{color:#999;white-space:nowrap}.labelEditorHead{display:flex;justify-content:space-between;align-items:center;gap:10px}.labelEditorHead h3{margin:5px 0 0}.labelEditorHead>span{font-size:10px;color:#8a754d;background:#f5f1e8;padding:7px 9px;border-radius:7px}.labelFields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:15px}.labelFields label,.labelActions label{display:grid;gap:5px;font-size:10px;color:#777}.labelFields input,.labelActions input,.labelActions select{height:39px;width:100%;padding:0 10px;border:1px solid #e3e5e8;border-radius:8px;background:#fff;color:#25272b;font-size:12px;min-width:0}.labelPreviewWrap{display:flex;justify-content:center;padding:18px;background:#f2f3f4;border-radius:12px;margin-top:16px}.labelPreview{width:min(100%,340px);aspect-ratio:2/3;position:relative;overflow:hidden}.previewLabel{position:absolute;inset:0}.previewLabel :global(.label){position:absolute;inset:0;width:100%;height:100%;overflow:hidden}.previewLabel :global(.template){position:absolute;inset:0;width:100%;height:100%;object-fit:fill}.previewLabel :global(.overlay){position:absolute;inset:0}.previewLabel :global(.fillText){font:700 2.15mm/1.12 Arial,sans-serif;color:#171717;white-space:nowrap;overflow:hidden}.previewLabel :global(.ratingDot){position:absolute;width:2.15mm;height:2.15mm;border-radius:50%;background:#171717;transform:translate(-50%,-50%)}.labelLoading{display:flex;align-items:center;justify-content:center;height:100%;gap:8px;color:#888;font-size:12px}.labelError{margin:8px 0 0;color:#a33;font-size:12px}.labelActions{display:flex;align-items:end;gap:10px;margin-top:15px}.labelActions label:first-child{width:80px}.labelActions label:nth-child(2){flex:1}.labelActions button{height:40px;white-space:nowrap}.labelActions button:disabled{opacity:.45;cursor:not-allowed}.labelEmpty{padding:25px;text-align:center;color:#9298a0;font-size:12px}.labelProducts .labelEmpty{padding:12px 4px}.labelIntro button:disabled{opacity:.5}@media(max-width:850px){.labelLayout{grid-template-columns:1fr}.labelProducts{max-height:260px;overflow:auto}.labelIntro{align-items:flex-start;flex-direction:column}.labelActions{align-items:stretch;flex-wrap:wrap}.labelActions label:nth-child(2){min-width:180px}.labelActions button{width:100%}}@media(max-width:600px){.labelFields{grid-template-columns:1fr}.labelActions label{flex:1}.labelPreview{width:min(100%,300px)}}
    `}</style>
  </section>;
}
