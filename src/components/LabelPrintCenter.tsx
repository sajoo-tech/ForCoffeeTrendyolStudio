"use client";

import { useEffect, useMemo, useState } from "react";
import { Printer, Search, Check, SlidersHorizontal, Package } from "lucide-react";

type Product = {
  groupId: string;
  title: string;
  variants?: Array<{ barcode?: string; title?: string; stockCode?: string; quantity?: number }>;
  images?: Array<string | { url?: string; imageUrl?: string }>;
  description?: string;
  [key: string]: any;
};

type Props = { products: Product[]; onLoadProducts: () => void; busy?: boolean };

const initial = {
  netWeight: "250 g",
  origin: "",
  region: "",
  altitude: "",
  variety: "",
  process: "",
  roastDate: new Date().toLocaleDateString("tr-TR"),
  bestBefore: "",
  notes: "",
  brand: "FOR COFFEE",
  slogan: "GRADE ONE QUALITY",
};

export default function LabelPrintCenter({ products, onLoadProducts, busy = false }: Props) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [fields, setFields] = useState(initial);
  const [copies, setCopies] = useState("4");
  const [paper, setPaper] = useState<"A4" | "single">("A4");
  const [loadedFor, setLoadedFor] = useState("");
  useEffect(() => {
    if (!selected) return;
    try {
      const saved = localStorage.getItem("forcoffee-label-fields:" + selected);
      setFields(saved ? { ...initial, ...JSON.parse(saved) } : initial);
    } catch { setFields(initial); }
    setLoadedFor(selected);
  }, [selected]);
  useEffect(() => {
    if (!selected || loadedFor !== selected) return;
    try { localStorage.setItem("forcoffee-label-fields:" + selected, JSON.stringify(fields)); } catch {}
  }, [fields, selected, loadedFor]);
  const product = products.find((p) => p.groupId === selected) || products[0];
  const filtered = useMemo(() => products.filter((p) => p.title.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))), [products, search]);

  function printLabels() {
    if (!product) return;
    const count = Math.max(1, Math.min(40, Number(copies) || 1));
    const labels = Array.from({ length: count }, () => `
      <article class="label">
        <div class="brand">${fields.brand}</div>
        <div class="slogan">${fields.slogan}</div>
        <h1>${product.title}</h1>
        <div class="origin">${[fields.origin, fields.region].filter(Boolean).join(" · ")}</div>
        <div class="rule"></div>
        <div class="details">
          ${fields.variety ? `<p><b>Varyete</b><span>${fields.variety}</span></p>` : ""}
          ${fields.process ? `<p><b>İşlem</b><span>${fields.process}</span></p>` : ""}
          ${fields.altitude ? `<p><b>Rakım</b><span>${fields.altitude}</span></p>` : ""}
          ${fields.notes ? `<p><b>Tadım</b><span>${fields.notes}</span></p>` : ""}
        </div>
        <div class="bottom"><b>${fields.netWeight}</b><span>Kavrulma: ${fields.roastDate || "—"}</span><span>T.E.T.T.: ${fields.bestBefore || "—"}</span></div>
      </article>`).join("");
    const popup = window.open("", "_blank");
    if (!popup) { alert("Baskı penceresi açılamadı. Tarayıcıda açılır pencerelere izin verin."); return; }
    popup.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>For Coffee · Etiket Baskı</title><style>
      @page{size:A4;margin:10mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#191b20}
      .sheet{display:grid;grid-template-columns:90mm 90mm;grid-auto-rows:140mm;gap:4mm;justify-content:center;align-content:start}
      .label{width:90mm;height:140mm;border:1px solid #b49a62;padding:9mm;display:flex;flex-direction:column;overflow:hidden;break-inside:avoid}
      .brand{font-size:17pt;font-weight:800;letter-spacing:2px}.slogan{font-size:7pt;letter-spacing:2px;color:#9c8759;margin-top:2mm}
      h1{font-size:21pt;line-height:1.12;margin:15mm 0 3mm}.origin{font-size:10pt;letter-spacing:1px;color:#8a754d}.rule{height:1px;background:#b49a62;margin:7mm 0}
      .details{display:grid;gap:4mm}.details p{margin:0;display:flex;justify-content:space-between;gap:4mm;font-size:9pt}.details b{color:#777;font-weight:500}.details span{text-align:right}
      .bottom{margin-top:auto;border-top:1px solid #ddd;padding-top:5mm;display:grid;grid-template-columns:1fr 1fr;gap:3mm;font-size:8pt}.bottom b{grid-column:1/-1;font-size:14pt}
      @media screen{body{padding:12px;background:#eee}.sheet{background:white;padding:10mm;width:max-content;margin:auto;box-shadow:0 2px 18px #0002}}
      @media print{.sheet{gap:4mm}}
      ${paper === "single" ? "@page{size:90mm 140mm;margin:0}.sheet{display:block}.label{border:0}" : ""}
    </style></head><body><main class="sheet">${labels}</main><script>window.onload=()=>setTimeout(()=>window.print(),250)</script></body></html>`);
    popup.document.close();
  }

  function update(key: keyof typeof initial, value: string) { setFields((s) => ({ ...s, [key]: value })); }

  return <section className="labelCenter">
    <div className="labelIntro"><div><small>FOR COFFEE · PRINT WORKSPACE</small><h2>Etiket Baskı Merkezi</h2><p>Ürünü seç, etiket bilgilerini düzenle, önizle ve baskıya gönder.</p></div><button onClick={onLoadProducts} disabled={busy}><Package size={16}/>{busy ? "Yükleniyor…" : "Trendyol ürünlerini getir"}</button></div>
    <div className="labelLayout">
      <aside className="labelProducts"><h3>Ürün kataloğu</h3><label className="labelSearch"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ürün ara…"/></label>
        {filtered.length ? filtered.map((p) => <button key={p.groupId} className={selected === p.groupId || (!selected && product?.groupId === p.groupId) ? "selected" : ""} onClick={() => setSelected(p.groupId)}><span>{p.title}</span><small>{p.variants?.length || 0} varyant</small></button>) : <p className="labelEmpty">Ürün bulunamadı. Önce Trendyol ürünlerini getir.</p>}
      </aside>
      <div className="labelEditor">
        {product ? <>
          <div className="labelEditorHead"><div><small>ETİKET İÇERİĞİ</small><h3>{product.title}</h3></div><span>90 × 140 mm · Otomatik kayıt</span></div>
          <div className="labelFields">
            <label>Marka<input value={fields.brand} onChange={e=>update("brand",e.target.value)}/></label>
            <label>Slogan<input value={fields.slogan} onChange={e=>update("slogan",e.target.value)}/></label>
            <label>Net miktar<input value={fields.netWeight} onChange={e=>update("netWeight",e.target.value)}/></label>
            <label>Menşei / ülke<input value={fields.origin} onChange={e=>update("origin",e.target.value)} placeholder="Örn. Ethiopia"/></label>
            <label>Bölge<input value={fields.region} onChange={e=>update("region",e.target.value)} placeholder="Örn. Sidamo"/></label>
            <label>Rakım<input value={fields.altitude} onChange={e=>update("altitude",e.target.value)} placeholder="Örn. 1.800–2.200 m"/></label>
            <label>Varyete<input value={fields.variety} onChange={e=>update("variety",e.target.value)}/></label>
            <label>İşlem yöntemi<input value={fields.process} onChange={e=>update("process",e.target.value)}/></label>
            <label>Kavrum tarihi<input value={fields.roastDate} onChange={e=>update("roastDate",e.target.value)}/></label>
            <label>T.E.T.T.<input value={fields.bestBefore} onChange={e=>update("bestBefore",e.target.value)}/></label>
            <label className="wide">Tadım notları<input value={fields.notes} onChange={e=>update("notes",e.target.value)} placeholder="Örn. Çikolata, turunçgil, karamel"/></label>
          </div>
          <div className="labelPreviewWrap"><div className="labelPreview"><div className="lpBrand">{fields.brand}</div><small>{fields.slogan}</small><h2>{product.title}</h2><p>{[fields.origin,fields.region].filter(Boolean).join(" · ") || "Menşei ve bölge bilgisi"}</p><hr/><div className="lpNotes">{fields.variety && <span>Varyete · {fields.variety}</span>}{fields.process && <span>İşlem · {fields.process}</span>}{fields.altitude && <span>Rakım · {fields.altitude}</span>}{fields.notes && <span>Tadım · {fields.notes}</span>}</div><footer><b>{fields.netWeight}</b><span>Kavrulma: {fields.roastDate}</span><span>T.E.T.T.: {fields.bestBefore || "—"}</span></footer></div></div>
          <div className="labelActions"><label>Adet<input type="number" min="1" max="40" value={copies} onChange={e=>setCopies(e.target.value)}/></label><label>Çıktı<select value={paper} onChange={e=>setPaper(e.target.value as "A4"|"single")}><option value="A4">A4 · 90 × 140 mm etiket</option><option value="single">Tek etiket · 90 × 140 mm</option></select></label><button onClick={printLabels}><Printer size={17}/> Baskı önizlemesi ve yazdır</button></div>
        </> : <div className="labelEmpty">Etiket hazırlamak için soldan bir ürün seçin veya Trendyol ürünlerini getirin.</div>}
      </div>
    </div>
    <style jsx>{`
      .labelCenter{display:grid;gap:16px}.labelIntro{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:22px;border:1px solid #e6e7e9;border-radius:16px;background:#fff}.labelIntro small,.labelEditorHead small{font-size:10px;letter-spacing:1.5px;color:#a18a5d;font-weight:800}.labelIntro h2{font:800 23px Manrope;margin:7px 0}.labelIntro p{margin:0;color:#7e848d;font-size:12px}.labelIntro button,.labelActions button{display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:10px;background:#202329;color:#fff;padding:12px 15px;font-weight:700;font-size:12px}.labelLayout{display:grid;grid-template-columns:270px minmax(0,1fr);gap:15px;align-items:start}.labelProducts,.labelEditor{background:#fff;border:1px solid #e6e7e9;border-radius:15px;padding:17px;min-width:0}.labelProducts h3,.labelEditorHead h3{font-size:14px;margin:0 0 12px}.labelSearch{display:flex;align-items:center;gap:8px;padding:0 10px;border:1px solid #e5e7eb;border-radius:9px;margin-bottom:10px;color:#9298a0}.labelSearch input{width:100%;height:38px;border:0;outline:0}.labelProducts>button{display:flex;width:100%;justify-content:space-between;gap:8px;text-align:left;padding:11px 9px;border:0;border-radius:8px;background:transparent;color:#333;font-size:11px}.labelProducts>button.selected{background:#f3f0e8;color:#806d48}.labelProducts>button small{color:#999;white-space:nowrap}.labelEditorHead{display:flex;justify-content:space-between;align-items:center;gap:10px}.labelEditorHead h3{margin:5px 0 0}.labelEditorHead>span{font-size:10px;color:#8a754d;background:#f5f1e8;padding:7px 9px;border-radius:7px}.labelFields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:15px}.labelFields label,.labelActions label{display:grid;gap:5px;font-size:10px;color:#777}.labelFields input,.labelActions input,.labelActions select{height:39px;width:100%;padding:0 10px;border:1px solid #e3e5e8;border-radius:8px;background:#fff;color:#25272b;font-size:12px;min-width:0}.labelFields .wide{grid-column:1/-1}.labelPreviewWrap{display:flex;justify-content:center;padding:18px;background:#f2f3f4;border-radius:12px;margin-top:16px}.labelPreview{width:min(100%,340px);aspect-ratio:9/14;background:white;border:1px solid #b49a62;padding:24px;display:flex;flex-direction:column;color:#17191d;box-shadow:0 3px 12px #0001}.lpBrand{font-size:19px;font-weight:800;letter-spacing:2px}.labelPreview>small{font-size:8px;letter-spacing:2px;color:#9b8658;margin-top:4px}.labelPreview h2{font:800 23px/1.15 Manrope;margin:40px 0 7px}.labelPreview>p{font-size:11px;color:#8a754d;margin:0}.labelPreview hr{border:0;border-top:1px solid #b49a62;width:100%;margin:18px 0}.lpNotes{display:grid;gap:8px;font-size:10px}.labelPreview footer{margin-top:auto;border-top:1px solid #ddd;padding-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:7px;font-size:9px}.labelPreview footer b{grid-column:1/-1;font-size:15px}.labelActions{display:flex;align-items:end;gap:10px;margin-top:15px}.labelActions label:first-child{width:80px}.labelActions label:nth-child(2){flex:1}.labelActions button{height:40px;white-space:nowrap}.labelEmpty{padding:25px;text-align:center;color:#9298a0;font-size:12px}.labelProducts .labelEmpty{padding:12px 4px}.labelIntro button:disabled{opacity:.5}@media(max-width:850px){.labelLayout{grid-template-columns:1fr}.labelProducts{max-height:260px;overflow:auto}.labelIntro{align-items:flex-start;flex-direction:column}.labelActions{align-items:stretch;flex-wrap:wrap}.labelActions label:nth-child(2){min-width:180px}.labelActions button{width:100%}}@media(max-width:480px){.labelFields{grid-template-columns:1fr}.labelFields .wide{grid-column:auto}.labelActions label{flex:1}}
    `}</style>
  </section>;
}
