"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Undo2, Redo2, Plus, Package, Type, ImagePlus, Trash2, Eye, EyeOff, Lock, Unlock, ChevronUp, ChevronDown, FileDown, Printer, ImageDown, Copy, Flag, Star, Search, Save, Video, CheckCircle2, AlertCircle, ZoomIn, ZoomOut, Maximize2, FileSpreadsheet, Download, Upload, ShieldCheck } from "lucide-react";
import { useProducts, useStudio } from "../label-studio/store";
import { LabelCanvas, SheetPreview } from "../label-studio/components/LabelCanvas";
import { BatchSelection } from "../label-studio/components/BatchSelection";
import { Button } from "./ui/button";
import type { Layer, ProductState } from "../label-studio/types";
import { imageLayer, textLayer, uid, LABEL_FONTS } from "../label-studio/lib/design";
import { FLAGS, ICONS } from "../label-studio/lib/graphics";
import { TOKENS, TASTE_KEYS, autoSubtitle, subtitleOf, tasteLines } from "../label-studio/lib/tokens";
import { GRINDS } from "../label-studio/data/products";
import { ACCEPT_ATTR, } from "../label-studio/lib/media";
import { missingImages, resolveSrc } from "../label-studio/lib/images";
import { DPIS } from "../label-studio/lib/layout";
import { renderSheet } from "../label-studio/lib/render";
import { createPdf, deliverPdf, exportPdf, exportSheetPng, exportSinglePng, lowResWarnings, printSheet, sheetSlots, sheetPages } from "../label-studio/lib/export";
import LabelTemplateBatchImport from "./LabelTemplateBatchImport";

const inp = "w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm";
const btn = "inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-sm hover:bg-accent disabled:opacity-40";
const gold = "inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40";
const card = "rounded-xl border border-border bg-card p-4 shadow-sm";
const lbl = "flex flex-col gap-1 text-xs font-medium text-muted-foreground";
const downloadText = (filename: string, content: string, type = "text/plain;charset=utf-8") => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
const csvCell = (value: unknown) => {
  let text = String(value ?? "");
  if (/^[=+@\\-\\t\\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};


/** Number box that keeps what you type (empty, "-", "0,5"…) and only sends valid numbers. */
function Num({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  const shown = String(Number(value.toFixed(3)));
  const [draft, setDraft] = useState(shown);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(shown);
  }, [shown, focused]);
  return (
    <label className={lbl}>
      {label}
      <input
        type="text"
        inputMode="decimal"
        data-step={step}
        className={inp}
        value={focused ? draft : shown}
        onFocus={() => { setDraft(shown); setFocused(true); }}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          const n = Number(raw.replace(",", "."));
          if (raw.trim() !== "" && Number.isFinite(n)) onChange(n);
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          const n = Number(value.toFixed(3)) + (e.key === "ArrowUp" ? step : -step);
          onChange(n);
          setDraft(String(Number(n.toFixed(3))));
        }}
      />
    </label>
  );
}

export default function FullLabelStudio({ initialTab = "design" }: { initialTab?: "design" | "print" }) {
  const s = useStudio();
  const products = useProducts();
  const [tab, setTab] = useState<"design" | "passport" | "product" | "media" | "print" | "video">(initialTab);
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [preparedPdf, setPreparedPdf] = useState<Blob | null>(null);
  const [videoContentId, setVideoContentId] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoDescription, setVideoDescription] = useState("");
  const [videoBusy, setVideoBusy] = useState(false);
  useEffect(() => { setPreparedPdf(null); }, [s.state, s.mediaUrls]);
  const [w, setW] = useState(380);
  const stageRef = useRef<HTMLElement>(null);
  const [stageWidth, setStageWidth] = useState(380);
  const [zoom, setZoom] = useState(100);
  const [showIncomplete, setShowIncomplete] = useState(false);
  const [mediaQuery, setMediaQuery] = useState("");
  useEffect(() => {
    const f = () => setW(Math.max(240, Math.min(420, window.innerWidth - 48)));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && Number.isFinite(width)) setStageWidth(width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const t = s.state.target;
  const design = s.getDesign(t);
  const product: ProductState | undefined = t.kind === "product" ? s.state.products[t.id] : s.state.products[s.state.print.main];

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); s.saveNow(); return; }
      if ((e.target as HTMLElement).closest("input,textarea,select,[contenteditable=true]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key === "0") { e.preventDefault(); setZoom(100); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && sel && design) {
        e.preventDefault();
        const selected = design.layers.find((l) => l.id === sel);
        if (selected) { const copy = { ...structuredClone(selected), id: uid(), name: `${selected.name} kopya`, x: Math.min(0.95, selected.x + 0.02), y: Math.min(0.95, selected.y + 0.02), locked: false }; s.setDesign(t, { ...design, layers: [...design.layers, copy] }); setSel(copy.id); }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) s.redo(); else s.undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); s.redo(); }
      if (e.key === "Escape") { setSel(null); return; }
      if ((e.key === "Delete" || e.key === "Backspace") && sel && design) {
        const selected = design.layers.find((l) => l.id === sel);
        if (selected && !selected.locked) { e.preventDefault(); s.setDesign(t, { ...design, layers: design.layers.filter((l) => l.id !== sel) }); setSel(null); }
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (!s.ready || !design) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Stüdyo yükleniyor…</div>;

  const layer = design.layers.find((l) => l.id === sel);
  const setLayers = (layers: Layer[], history = true) => s.setDesign(t, { ...design, layers }, { history });
  const patch = (p: Partial<Layer>) => layer && setLayers(design.layers.map((l) => (l.id === layer.id ? ({ ...l, ...p } as Layer) : l)));
  const add = (l: Layer) => { setLayers([...design.layers, l]); setSel(l.id); };
  const move = (i: number, d: number) => { const a = [...design.layers]; const j = i + d; const from = a[i]; const to = a[j]; if (!from || !to) return; a[i] = to; a[j] = from; setLayers(a); };
  const missing = missingImages(design, product, s.mediaUrls);
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { toast.error(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  const productIssues = (p: ProductState) => [
    ...(!p.info.origin.trim() ? ["Menşei"] : []),
    ...(!p.info.region.trim() ? ["Bölge"] : []),
    ...(!p.info.altitude.trim() ? ["Rakım"] : []),
    ...(!p.info.variety.trim() ? ["Çeşit"] : []),
    ...(!p.info.process.trim() ? ["İşleme yöntemi"] : []),
    ...(tasteLines(p.info).filter(Boolean).length < 4 ? ["4 tat notu"] : []),
    ...(!p.roast ? ["Kavurma tarihi"] : []),
    ...(!p.tett ? ["S.K.T."] : []),
    ...(!p.lot.trim() ? ["Lot No"] : []),
  ];
  const readiness = product ? productIssues(product) : [];
  const readinessTotal = 9;
  const readinessScore = Math.round(((readinessTotal - readiness.length) / readinessTotal) * 100);
  const filtered = products.filter((p) => p.info.name.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr")) && (!showIncomplete || productIssues(p).length > 0));
  const productThumbnail = (p: ProductState) => {
    const catalogImages = (p.trendyol?.variants ?? []).flatMap((variant: any) => Array.isArray(variant.images) ? variant.images : []);
    const catalogUrl = catalogImages.map((image: any) => typeof image === "string" ? image : image?.url ?? image?.imageUrl ?? image?.src).find((url: any) => typeof url === "string" && /^https?:\/\//i.test(url));
    return catalogUrl || resolveSrc({ src: "product:front" }, p, s.mediaUrls);
  };

  const exportProductCsv = () => {
    const headers = ["Ürün", "Slug", "Menşei", "Bölge", "Rakım", "Çeşit", "Yöntem", "Tat 1", "Tat 2", "Tat 3", "Tat 4", "Kavrum", "Asidite", "Gövde", "Kavurma Tarihi", "T.E.T.T.", "Lot No", "Sertifika No", "Gramaj", "Öğütüm"];
    const rows = products.map((p) => [
      p.info.name, p.info.slug, p.info.origin, p.info.region, p.info.altitude, p.info.variety, p.info.process,
      ...tasteLines(p.info), p.levels?.roast, p.levels?.acidity, p.levels?.body, p.roast, p.tett, p.lot, p.cert, p.info.weight,
      GRINDS.filter((g) => p.grinds.includes(g.key)).map((g) => g.label).join(" / "),
    ]);
    const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
    downloadText("for-coffee-urun-pasaportlari.csv", csv, "text/csv;charset=utf-8");
    toast.success("Ürün pasaportları CSV olarak dışa aktarıldı.");
  };
  const exportProductBackup = () => {
    if (!product) return;
    downloadText(`${product.info.slug}-pasaport-yedek.json`, JSON.stringify({
      version: 1, exportedAt: new Date().toISOString(),
      product: { info: product.info, levels: product.levels, roast: product.roast, lot: product.lot, cert: product.cert, grinds: product.grinds, frontOverride: product.frontOverride },
    }, null, 2), "application/json;charset=utf-8");
    toast.success("Ürün yedeği indirildi.");
  };
  const importProductBackup = async (file?: File) => {
    if (!file || !product) return;
    try {
      const parsed = JSON.parse(await file.text());
      const item = parsed?.product;
      if (parsed?.version !== 1 || !item?.info || item.info.slug !== product.info.slug) {
        throw new Error("Yedek dosyası seçili ürünle eşleşmiyor veya desteklenmiyor.");
      }
      const patch: Partial<ProductState> = {
        info: { ...product.info, ...item.info },
        ...(item.levels ? { levels: item.levels } : {}),
        ...(typeof item.roast === "string" ? { roast: item.roast } : {}),
        ...(typeof item.lot === "string" ? { lot: item.lot } : {}),
        ...(typeof item.cert === "string" ? { cert: item.cert } : {}),
        ...(Array.isArray(item.grinds) ? { grinds: item.grinds } : {}),
        ...(typeof item.frontOverride === "string" ? { frontOverride: item.frontOverride } : {}),
      };
      s.updateProduct(product.info.slug, patch);
      toast.success("Ürün bilgileri yedekten geri yüklendi. Tasarım katmanları değiştirilmedi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Yedek dosyası okunamadı.");
    }
  };
  const submitVideo = async () => {
    const contentId = Number(videoContentId.trim());
    const title = videoTitle.trim() || product?.info.name || "";
    const url = videoUrl.trim();
    if (!Number.isSafeInteger(contentId) || contentId <= 0) { toast.error("Geçerli Trendyol ürün Content ID girin."); return; }
    if (title.length < 3 || title.length > 50) { toast.error("Video başlığı 3–50 karakter olmalı."); return; }
    if (!/^https?:\/\//i.test(url)) { toast.error("Geçerli video bağlantısı girin."); return; }
    if (!confirm("Bu video Trendyol ürününe gönderilecek. Content ID ve video bağlantısını doğruladın mı?")) return;
    setVideoBusy(true);
    try {
      const response = await fetch("/api/trendyol/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentId, title, videoUrl: url, description: videoDescription.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Video gönderilemedi.");
      toast.success("Ürün videosu Trendyol sistemine gönderildi."); setVideoUrl(""); setVideoDescription("");
    } catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
    finally { setVideoBusy(false); }
  };
  const P = s.state.print;
  const sheet = sheetSlots(s.state);
  const printPages = sheetPages(s.state).pages;
  const currentPage = Math.min(pageIndex, Math.max(0, printPages.length - 1));
  const printable = printPages.length > 0;
  const printSlugs = P.mode === "batch" ? P.batch : P.mode === "each" ? P.slots.filter(Boolean) : [P.main];
  const missingRoastProducts = [...new Set(printSlugs)]
    .map((slug) => s.state.products[slug])
    .filter((item): item is ProductState => !!item && (!item.roast || !item.tett))
    .map((item) => item.info.name);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex flex-col gap-2 bg-sidebar px-3 py-3 text-sidebar-foreground sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
        <span className="grid h-9 w-9 place-items-center rounded-md bg-primary font-display font-bold text-primary-foreground">FC</span>
        <div className="leading-tight"><div className="font-display text-lg font-bold tracking-wide">FOR COFFEE</div><div className="text-[10px] tracking-[0.25em] text-sidebar-primary">ETİKET STÜDYOSU</div></div>
        <nav aria-label="Etiket stüdyosu bölümleri" className="order-3 -mx-1 flex w-[calc(100%+0.5rem)] gap-1 overflow-x-auto whitespace-nowrap px-1 pb-1 sm:order-none sm:ml-auto sm:w-auto sm:flex-wrap sm:overflow-visible">
          
          {([["design", "Tasarım"], ["passport", "Pasaport"], ["product", "Ürün & Şablon"], ["media", "Görseller"], ["print", "Baskı"], ["video", "Ürün Videosu"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => { setTab(k); if (typeof window !== "undefined" && window.innerWidth < 1024) document.getElementById("studio-tools-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={`flex-none rounded-md px-3 py-2 text-sm ${tab === k ? "bg-primary text-primary-foreground" : "hover:bg-sidebar-accent"}`}>{l}</button>
          ))}
        </nav>
        <button onClick={s.saveNow} title="Kaydet (Ctrl+S)" className="flex items-center justify-center gap-1.5 self-start rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 sm:self-auto"><Save className="h-4 w-4" />Kaydet{s.dirty ? " •" : ""}</button>
        <span role="status" aria-live="polite" className="text-xs text-sidebar-foreground/70">{s.dirty ? "Kaydedilmemiş değişiklik var" : s.savedAt ? `Son kayıt ${new Date(s.savedAt).toLocaleTimeString("tr")}` : "Otomatik kayıt açık"}</span>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 p-4 lg:grid-cols-[260px_1fr_320px]">
        {/* Products */}
        <aside className={card}>
          <div className="mb-2 flex items-center gap-2"><Search className="h-4 w-4 text-muted-foreground" /><input className={inp} placeholder="Ürün ara…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{filtered.length} / {products.length} ürün</span><button className="text-xs underline" onClick={() => setShowIncomplete((v) => !v)}>{showIncomplete ? "Tüm ürünler" : "Eksik bilgileri göster"}</button></div><ul className="max-h-[45vh] space-y-1 overflow-auto lg:max-h-[60vh]">
            {filtered.map((p) => {
              const miss = missingImages(p.design, p, s.mediaUrls).length > 0;
              return (
                <li key={p.info.slug}>
                  <button onClick={() => { s.setTarget({ kind: "product", id: p.info.slug }); s.updatePrint({ main: p.info.slug }); setSel(null); setTab("passport"); }} className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${t.kind === "product" && t.id === p.info.slug ? "bg-sidebar text-sidebar-foreground" : "hover:bg-accent"}`}>
                    <span className="flex h-11 w-10 flex-none items-center justify-center overflow-hidden rounded-md border border-border bg-white">
                      {productThumbnail(p) ? <img src={productThumbnail(p)} alt="" loading="lazy" className="h-full w-full object-contain" /> : <Package className="h-5 w-5 text-muted-foreground" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{p.info.name}</span>
                    {(miss || productIssues(p).length > 0) && <span className="ml-1 rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] text-destructive">{productIssues(p).length || "görsel"} eksik</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Stage */}
        <section ref={stageRef} className="min-w-0 flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button className={btn} disabled={!s.canUndo} onClick={s.undo}><Undo2 className="h-4 w-4" />Geri</button>
            <button className={btn} disabled={!s.canRedo} onClick={s.redo}><Redo2 className="h-4 w-4" />İleri</button>
            <span className="text-sm font-semibold">{t.kind === "product" ? product?.info.name : `Şablon: ${s.state.templates.find((x) => x.id === t.id)?.name}`}</span>
          </div>
          {tab === "video" ? (
            <div className={card + " w-full max-w-2xl space-y-3"}>
              <div className="flex items-center gap-2"><Video className="h-5 w-5 text-primary" /><h2 className="font-display text-lg font-semibold">Trendyol ürün videosu</h2></div>
              <p className="text-sm text-muted-foreground">Video bağlantısını seçili Trendyol ürününe gönder. Bu işlem kayıtlı etiket tasarımlarını değiştirmez.</p>
              <div className="rounded-md border border-border p-3 text-sm"><b>Seçili etiket ürünü:</b> {product?.info.name ?? "Ürün seçilmedi"}</div>
              <p className="text-xs text-muted-foreground">Trendyol Content ID gereklidir; barkod veya dahili etiket kodu değildir.</p>
            </div>
          ) : tab === "print" ? (
            <div className="w-full max-w-2xl">
              {printable ? <div className="relative">
                <SheetPreview w={sheet.layout.pageW} h={sheet.layout.pageH} draw={(c) => renderSheet(c, sheet.layout, printPages[currentPage] ?? [], s.mediaUrls, 4, { guides: P.guides, cropMarks: P.cropMarks, placeholders: P.mode !== "batch" })} />
                {P.mode !== "batch" && sheet.layout.cells.map((cell, i) => {
                  const filled = P.mode === "same" || P.slots[i] !== "";
                  const setSlot = (slug: string) => { const sl = sheet.layout.cells.map((_, j) => (P.mode === "same" ? P.main : (P.slots[j] ?? P.main))); sl[i] = slug; s.updatePrint({ mode: "each", slots: sl }); };
                  const style = { left: `${(cell.x / sheet.layout.pageW) * 100}%`, top: `${(cell.y / sheet.layout.pageH) * 100}%`, width: `${(cell.w / sheet.layout.pageW) * 100}%`, height: `${(cell.h / sheet.layout.pageH) * 100}%` };
                  return (
                    <div key={i} className="absolute" style={style}>
                      <Button variant="ghost" type="button" aria-label={`Konum ${i + 1}: ${product?.info.name ?? ""} ekle`} title={`${product?.info.name ?? ""} buraya ekle`}
                        disabled={!product} onClick={() => product && setSlot(product.info.slug)}
                        className="absolute inset-0 h-full w-full rounded-none border-2 border-transparent transition-colors hover:border-primary hover:bg-primary/10" />
                      {filled && <Button variant="destructive" size="icon" type="button" aria-label={`Konum ${i + 1} etiketini sil`} title="Etiketi sil" onClick={() => setSlot("")}
                        className="absolute right-1 top-1 h-8 w-8"><Trash2 /></Button>}
                    </div>
                  );
                })}
              </div> : <div className="flex min-h-64 items-center justify-center border border-dashed border-border p-4 text-center text-sm text-muted-foreground">{sheet.layout.cells.length ? "Baskı için ürün seçilmedi." : "Bu ölçülerle A4 sayfasına etiket sığmıyor."}</div>}
              {P.mode === "batch" && printable && <div className="mt-3 flex items-center justify-center gap-3">
                <Button size="icon" variant="outline" aria-label="Önceki sayfa" title="Önceki sayfa" disabled={currentPage === 0} onClick={() => setPageIndex(currentPage - 1)}><ChevronUp /></Button>
                <span className="text-sm" aria-live="polite">Sayfa {currentPage + 1} / {printPages.length}</span>
                <Button size="icon" variant="outline" aria-label="Sonraki sayfa" title="Sonraki sayfa" disabled={currentPage === printPages.length - 1} onClick={() => setPageIndex(currentPage + 1)}><ChevronDown /></Button>
              </div>}
              {P.mode !== "batch" && <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
                <span>Seçili ürün: <b>{product?.info.name ?? "—"}</b></span>
                <Button size="sm" variant="outline" onClick={() => s.updatePrint({ mode: "each", slots: sheet.layout.cells.map(() => "") })}>Tümünü temizle</Button>
              </div>}
              <p className="mt-2 text-center text-xs text-muted-foreground">{sheet.layout.label} — önizleme PDF/PNG ile birebir aynı çizimdir.</p>
            </div>
          ) : (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={async (e) => { e.preventDefault(); const items = await s.addFiles(e.dataTransfer.files); items.forEach((m) => add(imageLayer({ name: m.name, src: `media:${m.id}`, x: 0.3, y: 0.3, w: 0.4, h: 0.4 * (m.height / m.width) * design.aspect }))); }}
            >
              <LabelCanvas design={design} product={product} width={Math.round(w * zoom / 100)} selectedId={sel} onSelect={setSel}
                onMove={(id, dx, dy, start) => { if (start) s.beginChange(t); s.setDesign(t, { ...design, layers: design.layers.map((l) => (l.id === id ? { ...l, x: l.x + dx, y: l.y + dy } : l)) }, { history: false }); }} />
            </div>
          )}
          {missing.length > 0 && (
            <div className="w-full max-w-md rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm">
              Eksik görsel: {missing.map((m) => m.name).join(", ")}.{" "}
              <button className="font-semibold underline" onClick={() => { setSel(missing[0]?.id ?? null); setTab("media"); }}>Düzelt</button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button className={btn} aria-label="Önizlemeyi küçült" onClick={() => setZoom((v) => Math.max(60, v - 10))}><ZoomOut className="h-4 w-4" /></button>
            <span className="min-w-12 text-center text-xs tabular-nums">{zoom}%</span>
            <button className={btn} aria-label="Önizlemeyi büyüt" onClick={() => setZoom((v) => Math.min(140, v + 10))}><ZoomIn className="h-4 w-4" /></button>
            <button className={btn} onClick={() => setZoom(Math.max(60, Math.min(140, Math.floor(((stageWidth - 24) / w) * 100))))}><Maximize2 className="h-4 w-4" /> Sığdır</button>
          </div>
          <p className="text-xs text-muted-foreground">Nesneleri sürükleyin · görselleri etiketin üzerine bırakın · Ctrl+Z / Ctrl+Y · Ctrl+D çoğalt · Delete · Ctrl+0 sığdır</p>
        </section>

        {/* Right panel */}
        <aside id="studio-tools-panel" className="space-y-4 scroll-mt-24">
          {tab === "design" && (
            <>
              <div className={card}>
                <h3 className="mb-2 font-display font-semibold">Ekle</h3>
                <div className="flex flex-wrap gap-2">
                  <button className={btn} onClick={() => add(textLayer({ text: "Yeni metin", x: 0.25, y: 0.45, w: 0.5, h: 0.05, fontSize: 0.03 }))}><Type className="h-4 w-4" />Metin</button>
                  <select className={btn} value="" onChange={(e) => e.target.value && add(imageLayer({ name: `İkon ${ICONS[e.target.value]?.label}`, src: `icon:${e.target.value}`, tint: "#9a7322", x: 0.42, y: 0.45, w: 0.16, h: 0.16 * design.aspect }))}>
                    <option value="">+ İkon</option>{Object.entries(ICONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <select className={btn} value="" onChange={(e) => e.target.value && add(imageLayer({ name: `Bayrak ${FLAGS[e.target.value]?.label}`, src: `flag:${e.target.value}`, x: 0.4, y: 0.45, w: 0.2, h: 0.2 * design.aspect * (2 / 3) }))}>
                    <option value="">+ Bayrak</option>{Object.entries(FLAGS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <button className={btn} onClick={() => setTab("media")}><ImagePlus className="h-4 w-4" />Görsel/Logo</button>
                </div>
              </div>
              <div className={card}>
                <h3 className="mb-2 font-display font-semibold">Katmanlar</h3>
                <ul className="max-h-64 space-y-1 overflow-auto">
                  {[...design.layers].map((l, i) => ({ l, i })).reverse().map(({ l, i }) => (
                    <li key={l.id} className={`flex items-center gap-1 rounded px-1 text-sm ${sel === l.id ? "bg-accent" : ""}`}>
                      <button className="flex-1 truncate py-1 text-left" onClick={() => setSel(l.id)}>{l.type === "text" ? "T" : "▣"} {l.name}</button>
                      <button aria-label="Yukarı" onClick={() => move(i, 1)}><ChevronUp className="h-4 w-4" /></button>
                      <button aria-label="Aşağı" onClick={() => move(i, -1)}><ChevronDown className="h-4 w-4" /></button>
                      <button aria-label="Görünürlük" onClick={() => setLayers(design.layers.map((x) => (x.id === l.id ? { ...x, visible: !x.visible } : x)))}>{l.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
                      <button aria-label="Kilit" onClick={() => setLayers(design.layers.map((x) => (x.id === l.id ? { ...x, locked: !x.locked } : x)))}>{l.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}</button>
                    </li>
                  ))}
                </ul>
              </div>
              {layer && (
                <div className={`${card} space-y-3`}>
                  <div className="flex items-center gap-2">
                    <input className={inp} value={layer.name} onChange={(e) => patch({ name: e.target.value })} />
                    <button className={btn} aria-label="Çoğalt" onClick={() => add({ ...structuredClone(layer), id: uid(), x: layer.x + 0.02, y: layer.y + 0.02, locked: false })}><Copy className="h-4 w-4" /></button>
                    <button className={btn} aria-label="Sil" disabled={layer.locked} title={layer.locked ? "Kilitli katman silinemez" : "Katmanı sil"} onClick={() => { if (!layer.locked) { setLayers(design.layers.filter((l) => l.id !== layer.id)); setSel(null); } }}><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Num label="Sol %" step={0.5} value={layer.x * 100} onChange={(v) => patch({ x: v / 100 })} />
                    <Num label="Üst %" step={0.5} value={layer.y * 100} onChange={(v) => patch({ y: v / 100 })} />
                    <Num label="Genişlik %" step={0.5} value={layer.w * 100} onChange={(v) => patch({ w: Math.max(0.5, v) / 100 })} />
                    <Num label="Yükseklik %" step={0.5} value={layer.h * 100} onChange={(v) => patch({ h: Math.max(0.5, v) / 100 })} />
                    <Num label="Döndür °" value={layer.rotation} onChange={(v) => patch({ rotation: v })} />
                    <Num label="Opaklık %" value={layer.opacity * 100} onChange={(v) => patch({ opacity: Math.min(100, Math.max(0, v)) / 100 })} />
                  </div>
                  <div className="flex flex-wrap gap-1 text-xs">
                    {([["Sola", { x: 0 }], ["Ortala", { x: (1 - layer.w) / 2 }], ["Sağa", { x: 1 - layer.w }], ["Üste", { y: 0 }], ["Dikey orta", { y: (1 - layer.h) / 2 }], ["Alta", { y: 1 - layer.h }]] as const).map(([n, p]) => <button key={n} className={btn} onClick={() => patch(p)}>{n}</button>)}
                  </div>
                  {layer.type === "text" ? (
                    <>
                      {product && Array.from(new Set(Array.from(layer.text.matchAll(/\{([a-zA-Z]+)\}/g), (m) => m[1] as string))).filter((k) => k in product.info || k === "subtitle" || ["lot", "cert", "roast", "tett"].includes(k)).map((k) => {
                        const isInfo = k in product.info || k === "subtitle";
                        const isDate = k === "roast" || k === "tett";
                        const val = isInfo ? String(product.info[k as keyof typeof product.info] ?? "") : String(product[k as "lot" | "cert" | "roast" | "tett"] ?? "");
                        return (
                          <label key={k} className={lbl}>{TOKENS.find((x) => x.key === k)?.label ?? k} (bu ürün)
                            <input type={isDate ? "date" : "text"} className={inp} value={val} placeholder={k === "subtitle" ? `Otomatik: ${autoSubtitle(product.info)}` : undefined} onChange={(e) => s.updateProduct(product.info.slug, isInfo ? { info: { [k]: e.target.value } } : { [k]: e.target.value })} />
                          </label>
                        );
                      })}
                      <label className={lbl}>Metin şablonu ({"{alan}"} ürün bilgisinden gelir)
                      <textarea className={inp} rows={2} value={layer.text} onChange={(e) => patch({ text: e.target.value })} /></label>
                      <select className={inp} value="" onChange={(e) => e.target.value && patch({ text: `${layer.text}{${e.target.value}}` })}>
                        <option value="">+ Ürün alanı ekle</option>{TOKENS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
                      </select>
                      <div className="grid grid-cols-2 gap-2">
                        <label className={lbl}>Yazı tipi<select className={inp} value={layer.fontFamily} onChange={(e) => patch({ fontFamily: e.target.value })}>{LABEL_FONTS.map((f) => <option key={f}>{f}</option>)}</select></label>
                        <Num label="Boyut" step={0.1} value={layer.fontSize * 1000} onChange={(v) => patch({ fontSize: Math.max(1, v) / 1000 })} />
                        <label className={lbl}>Renk<input type="color" className="h-9 w-full" value={layer.color} onChange={(e) => patch({ color: e.target.value })} /></label>
                        <label className={lbl}>Hiza<select className={inp} value={layer.align} onChange={(e) => patch({ align: e.target.value as "left" })}><option value="left">Sol</option><option value="center">Orta</option><option value="right">Sağ</option></select></label>
                      </div>
                      <div className="flex gap-2">
                        <button className={btn} onClick={() => patch({ weight: layer.weight === "700" ? "400" : "700" })}><b>B</b> {layer.weight === "700" ? "açık" : "kapalı"}</button>
                        <button className={btn} onClick={() => patch({ italic: !layer.italic })}><i>I</i> {layer.italic ? "açık" : "kapalı"}</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <label className={lbl}>Görseli değiştir
                        <select className={inp} value="" onChange={(e) => e.target.value && patch({ src: e.target.value })}>
                          <option value="">Kütüphaneden seç…</option>
                          <option value="product:front">Ürünün ön etiketi</option>
                          {s.media.map((m) => <option key={m.id} value={`media:${m.id}`}>{m.name}</option>)}
                        </select></label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className={lbl}>Sığdır<select className={inp} value={layer.fit} onChange={(e) => patch({ fit: e.target.value as "cover" })}><option value="contain">İçine sığdır</option><option value="cover">Doldur (kırp)</option><option value="fill">Esnet</option></select></label>
                        <Num label="Yakınlaştır x" step={0.1} value={layer.zoom} onChange={(v) => patch({ zoom: Math.max(1, v) })} />
                        <Num label="Kaydır X (-1…1)" step={0.1} value={layer.panX} onChange={(v) => patch({ panX: Math.max(-1, Math.min(1, v)) })} />
                        <Num label="Kaydır Y (-1…1)" step={0.1} value={layer.panY} onChange={(v) => patch({ panY: Math.max(-1, Math.min(1, v)) })} />
                        {(["l", "t", "r", "b"] as const).map((k) => <Num key={k} label={`Kırp ${{ l: "sol", t: "üst", r: "sağ", b: "alt" }[k]} %`} value={layer.crop[k] * 100} onChange={(v) => patch({ crop: { ...layer.crop, [k]: Math.max(0, Math.min(45, v)) / 100 } })} />)}
                        <Num label="Parlaklık %" value={layer.brightness} onChange={(v) => patch({ brightness: v })} />
                        <Num label="Kontrast %" value={layer.contrast} onChange={(v) => patch({ contrast: v })} />
                        <Num label="Köşe" step={0.5} value={layer.radius * 1000} onChange={(v) => patch({ radius: Math.max(0, v) / 1000 })} />
                        <Num label="Gölge" step={0.5} value={layer.shadow * 1000} onChange={(v) => patch({ shadow: Math.max(0, v) / 1000 })} />
                        <Num label="Çerçeve" step={0.5} value={layer.borderWidth * 1000} onChange={(v) => patch({ borderWidth: Math.max(0, v) / 1000 })} />
                        <label className={lbl}>Çerçeve rengi<input type="color" className="h-9 w-full" value={layer.borderColor} onChange={(e) => patch({ borderColor: e.target.value })} /></label>
                        {layer.src.startsWith("icon:") && <label className={lbl}>İkon rengi<input type="color" className="h-9 w-full" value={layer.tint ?? "#9a7322"} onChange={(e) => patch({ tint: e.target.value })} /></label>}
                      </div>
                      <div className="flex gap-2">
                        <button className={btn} onClick={() => patch({ flipX: !layer.flipX })}>Yatay çevir</button>
                        <button className={btn} onClick={() => patch({ flipY: !layer.flipY })}>Dikey çevir</button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {tab === "passport" && product && (
            <div className={`${card} space-y-3`}>
              <h3 className="font-display font-semibold">Sabit ürün pasaportu</h3>
              <div className="grid grid-cols-2 gap-2">
                <button className={btn} onClick={exportProductCsv}><FileSpreadsheet className="h-4 w-4" />Tüm ürünleri CSV aktar</button>
                <button className={btn} onClick={exportProductBackup}><Download className="h-4 w-4" />Ürün yedeği indir</button>
              </div>
              <p className="text-[11px] text-muted-foreground">CSV dışa aktarımı bütün ürünlerin pasaport verilerini Excel'de açılabilir biçimde indirir.</p>
              <div className="rounded-lg border border-border p-3">
                <div className="mb-2 flex items-center justify-between gap-2"><span className="text-sm font-semibold">Baskı hazırlık kontrolü</span><span className={`text-sm font-bold ${readiness.length ? "text-amber-600" : "text-emerald-600"}`}>{readinessScore}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${readiness.length ? "bg-amber-500" : "bg-emerald-600"}`} style={{ width: `${readinessScore}%` }} /></div>
                {readiness.length ? <div className="mt-2 space-y-1 text-xs text-muted-foreground">{readiness.map((item) => <div key={item} className="flex items-center gap-1.5"><AlertCircle className="h-3.5 w-3.5 text-amber-600" />{item} eksik</div>)}</div> : <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" />Pasaport alanları baskıya hazır.</div>}
                <p className="mt-2 text-[10px] text-muted-foreground">Kontrol yalnızca veri doluluğunu ölçer; sertifika ve menşei belgelerinin doğruluğunu onaylamaz.</p>
              </div>
              <p className="text-sm text-muted-foreground">Bu şablon tüm kahvelerde aynıdır. Ürün seçildiğinde menşei, tat profili, öğütüm ve üretim bilgileri seçili üründen otomatik doldurulur.</p>
              <div className="space-y-2 text-sm">
                <div><span className="text-muted-foreground">Ürün</span><div className="font-semibold">{product.info.name}</div></div>
                <div className="grid grid-cols-2 gap-2">
                  <div><span className="text-muted-foreground">Kavurma tarihi</span><div className="font-medium">{product.roast || "Tarih seçilmedi"}</div></div>
                  <div><span className="text-muted-foreground">T.E.T.T.</span><div className="font-medium">{product.tett || "Kavurma tarihi bekleniyor"}</div></div>
                  <div><span className="text-muted-foreground">Lot / Parti</span><div className="break-all font-medium">{product.lot}</div></div>
                  <div><span className="text-muted-foreground">Ürün referansı</span><div className="break-all font-medium">{product.cert}</div></div>
                </div>
                <div><span className="text-muted-foreground">Menşei / Bölge</span><div>{product.info.origin} · {product.info.region || "Bölge belirtilmedi"}</div></div>
                <div><span className="text-muted-foreground">Rakım</span><div>{product.info.altitude || "—"}</div></div>
                <div><span className="text-muted-foreground">Çeşit / İşleme</span><div>{product.info.variety || "—"} · {product.info.process || "—"}</div></div>
                <div className="grid grid-cols-3 gap-2 rounded-md bg-muted/50 p-2">
                  <div><span className="text-muted-foreground">Gövde</span><div className="font-semibold">{product.info.body || "—"}</div></div>
                  <div><span className="text-muted-foreground">Asidite</span><div className="font-semibold">{product.info.acidity || "—"}</div></div>
                  <div><span className="text-muted-foreground">Kavrum</span><div className="font-semibold">{product.info.roastLevel || "—"}</div></div>
                </div>
                <div><span className="text-muted-foreground">Dört tadım notu</span><ol className="list-decimal space-y-1 pl-5">{tasteLines(product.info).map((note, index) => <li key={index}>{note || "—"}</li>)}</ol></div>
                <div><span className="text-muted-foreground">Öğütüm</span><div>{GRINDS.filter((g) => product.grinds.includes(g.key)).map((g) => g.label).join(", ") || "Seçilmedi"}</div></div>
              </div>
              <p className="text-xs text-muted-foreground">Kavurma tarihini ve diğer ürün bilgilerini “Ürün & Şablon” sekmesinden düzenleyin. T.E.T.T. kavurma tarihinden tam 12 ay sonrasına otomatik hesaplanır.</p>
              <button className={gold} onClick={() => setTab("product")}>Ürün bilgilerini düzenle</button>
            </div>
          )}

          {tab === "product" && product && (
            <>
              <div className={`${card} space-y-2`}>
                <h3 className="font-display font-semibold">{product.info.name}</h3>
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-border p-2">
                  <button className={btn} onClick={exportProductBackup}><Download className="h-4 w-4" />JSON yedeği indir</button>
                  <label className={btn + " cursor-pointer justify-center"}><Upload className="h-4 w-4" />Yedekten geri yükle<input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void importProductBackup(e.target.files?.[0]); e.currentTarget.value = ""; }} /></label>
                </div>
                {(["name", "subtitle", "category", "code", "origin", "region", "altitude", "variety", "process", "roastLevel", "body", "acidity", "aroma", "balance", "finish", "notes", "weight"] as const).map((k) => {
                  const multiline = k === "aroma" || k === "notes";
                  return (
                    <label key={k} className={lbl}>{TOKENS.find((x) => x.key === k)?.label ?? k}
                      {multiline ? (
                        <textarea className={inp} rows={k === "notes" ? 4 : 2} value={product.info[k] ?? ""} onChange={(e) => s.updateProduct(product.info.slug, { info: { [k]: e.target.value } })} />
                      ) : (
                        <input className={inp} value={product.info[k] ?? ""} placeholder={k === "subtitle" ? `Otomatik: ${autoSubtitle(product.info)}` : undefined} onChange={(e) => s.updateProduct(product.info.slug, { info: { [k]: e.target.value } })} />
                      )}
                    </label>
                  );
                })}
                <fieldset className="space-y-2 rounded-md border border-border p-2">
                  <legend className="px-1 text-sm font-semibold">Tat profili · satır satır</legend>
                  {TASTE_KEYS.map((k, n) => (
                    <label key={k} className={lbl}>{n + 1}. satır
                      <input className={inp} value={tasteLines(product.info)[n] ?? ""} onChange={(e) => s.updateProduct(product.info.slug, { info: { [k]: e.target.value } })} />
                    </label>
                  ))}
                </fieldset>
                <fieldset className="space-y-2 rounded-md border border-border p-2">
                  <legend className="px-1 text-sm font-semibold">Etiket puanları · 1–5</legend>
                  <div className="grid grid-cols-3 gap-2">
                    <label className={lbl}>Kavrum<select className={inp} value={product.levels?.roast ?? 3} onChange={(e) => s.updateProduct(product.info.slug, { levels: { ...(product.levels ?? { roast: 3, acidity: 3, body: 3 }), roast: Number(e.target.value) as 3 | 4 } })}><option value={3}>3 / 5</option><option value={4}>4 / 5</option></select></label>
                    <label className={lbl}>Asidite<select className={inp} value={product.levels?.acidity ?? 3} onChange={(e) => s.updateProduct(product.info.slug, { levels: { ...(product.levels ?? { roast: 3, acidity: 3, body: 3 }), acidity: Number(e.target.value) } })}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select></label>
                    <label className={lbl}>Gövde<select className={inp} value={product.levels?.body ?? 3} onChange={(e) => s.updateProduct(product.info.slug, { levels: { ...(product.levels ?? { roast: 3, acidity: 3, body: 3 }), body: Number(e.target.value) } })}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select></label>
                  </div>
                </fieldset>
                <label className={lbl}>Bayrak
                  <select className={inp} value={product.info.flag} onChange={(e) => s.updateProduct(product.info.slug, { info: { flag: e.target.value } })}>
                    <option value="">Bayrak yok</option>{Object.entries(FLAGS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </label>
                <p className="text-xs text-muted-foreground">Ön etiket görselinin üzerindeki yazılar resmin parçasıdır; değiştirmek için Görseller'den yeni görsel yükleyip "Ürün görseli yap" deyin.</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className={lbl}>Kavurma tarihi<input type="date" className={inp} value={product.roast} onChange={(e) => s.updateProduct(product.info.slug, { roast: e.target.value })} /></label>
                  <label className={lbl}>T.E.T.T. · otomatik<input type="date" className={inp} value={product.tett} readOnly aria-readonly="true" /><span className="text-[10px] font-normal">Seçilen kavurma tarihinden 1 yıl sonrası.</span></label>
                  <div className={lbl}><span>Raf ömrü</span><div className={`${inp} flex items-center`}>12 ay · sabit</div></div>
                  <label className={lbl}>Lot / Parti<input className={inp} value={product.lot} onChange={(e) => s.updateProduct(product.info.slug, { lot: e.target.value })} /></label>
                </div>
                <label className={lbl}>Sertifika<input className={inp} value={product.cert} onChange={(e) => s.updateProduct(product.info.slug, { cert: e.target.value })} /></label>
                <p className="text-xs text-muted-foreground">{product.info.slug === "espresso-african-gold" ? "Bu ürünün lot ve sertifika numaraları örnek kayıt numaralarıdır; gerçek üretim ve sertifika bilgileri baskıdan önce doğrulanmalıdır." : "Excel'deki FC-LT ve FC-CR kodları iç takip / referans kodlarıdır; resmi parti veya sertifika numarası değildir. * işaretli bilgiler ve organik, kafeinsiz, menşei iddiaları baskıdan önce tedarikçi belgeleriyle doğrulanmalıdır."}</p>
                <div className="flex flex-wrap gap-2 text-sm">{GRINDS.map((g) => (
                  <label key={g.key} className="flex items-center gap-1"><input type="checkbox" checked={product.grinds.includes(g.key)} onChange={(e) => s.updateProduct(product.info.slug, { grinds: e.target.checked ? [...product.grinds, g.key] : product.grinds.filter((x) => x !== g.key) })} />{g.label}</label>
                ))}</div>
              </div>
              <div className={`${card} space-y-2`}>
                <h3 className="font-display font-semibold">Şablonlar</h3>
                {s.state.templates.map((tp) => (
                  <div key={tp.id} className="flex flex-wrap items-center gap-1 text-sm">
                    <span className="flex-1 truncate">{tp.name}</span>
                    <button className={btn} onClick={() => { s.applyTemplate(tp.id, [product.info.slug]); toast.success("Şablon ürüne atandı."); }}>Ata</button>
                    <button className={btn} onClick={() => { if (confirm(`"${tp.name}" tüm ürünlere atansın mı?`)) s.applyTemplate(tp.id, s.state.order); }}>Tümüne</button>
                    <button className={btn} onClick={() => { s.setTarget({ kind: "template", id: tp.id }); setTab("design"); }}>Düzenle</button>
                    <button className={btn} aria-label="Çoğalt" onClick={() => s.duplicateTemplate(tp.id)}><Copy className="h-4 w-4" /></button>
                    {!tp.builtIn && <button className={btn} aria-label="Sil" onClick={() => s.deleteTemplate(tp.id)}><Trash2 className="h-4 w-4" /></button>}
                  </div>
                ))}
                <button className={gold} onClick={() => { const n = prompt("Şablon adı", `${product.info.name} tasarımı`); if (n) { s.saveAsTemplate(n, design); toast.success("Şablon kaydedildi."); } }}><Star className="h-4 w-4" />Bu tasarımı şablon olarak kaydet</button>
              </div>
            </>
          )}

          {tab === "video" && (
            <div className={card + " space-y-3"}>
              <h3 className="font-display font-semibold">Ürün videosunu Trendyol sistemine gönder</h3>
              <label className={lbl}>Trendyol Content ID<input className={inp} inputMode="numeric" value={videoContentId} onChange={(e) => setVideoContentId(e.target.value.replace(/[^0-9]/g, ""))} placeholder="Ürün Content ID" /></label>
              <label className={lbl}>Video başlığı<input className={inp} maxLength={50} value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)} placeholder={product?.info.name || "Ürün video başlığı"} /></label>
              <label className={lbl}>Video URL<input className={inp} type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://..." /></label>
              <label className={lbl}>Açıklama · isteğe bağlı<textarea className={inp} rows={3} maxLength={500} value={videoDescription} onChange={(e) => setVideoDescription(e.target.value)} placeholder="Ürün video açıklaması" /></label>
              <button className={gold} disabled={videoBusy || !videoContentId || !videoUrl.trim()} onClick={submitVideo}>{videoBusy ? "Gönderiliyor…" : "Videoyu gönder"}</button>
              <p className="text-xs text-muted-foreground">Gönderim öncesi açık onay istenir. API 3–50 karakter başlık ve erişilebilir video URL bekler.</p>
            </div>
          )}
          {tab === "media" && (
            <div className={`${card} space-y-3`}>
              <div className="flex items-center justify-between gap-2"><h3 className="font-display font-semibold">Görsel kütüphanesi</h3><span className="text-xs text-muted-foreground">{s.media.length} dosya</span></div>
              <label className={lbl}>Kütüphanede ara<input className={inp} value={mediaQuery} onChange={(e) => setMediaQuery(e.target.value)} placeholder="Dosya adına göre filtrele…" /></label>
              <label className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-primary/60 p-5 text-center text-sm" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void s.addFiles(e.dataTransfer.files); }}>
                <Plus className="h-6 w-6 text-primary" /><strong>Görselleri buraya bırakın veya seçin</strong><span className="text-xs text-muted-foreground">PNG, JPG, WEBP, SVG · çoklu · telefon kamerası</span>
                <input type="file" multiple accept={ACCEPT_ATTR} className="hidden" onChange={(e) => { if (e.target.files) void s.addFiles(e.target.files); e.target.value = ""; }} />
              </label>
              {!s.media.length && <p className="text-sm text-muted-foreground">Kütüphane boş.</p>}
              <div className="grid grid-cols-2 gap-2">
                {s.media.filter((m) => m.name.toLocaleLowerCase("tr").includes(mediaQuery.toLocaleLowerCase("tr"))).map((m) => (
                  <div key={m.id} className="rounded-md border border-border p-1 text-xs">
                    <img src={s.mediaUrls[m.id]} alt={m.name} className="h-20 w-full rounded object-contain" />
                    <div className="truncate">{m.name}</div>
                    <div className="text-muted-foreground">{m.width}×{m.height}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <button className="underline" onClick={() => { add(imageLayer({ name: m.name, src: `media:${m.id}`, x: 0.3, y: 0.3, w: 0.4, h: Math.min(0.6, 0.4 * (m.height / m.width) * design.aspect) })); setTab("design"); }}>Etikete ekle</button>
                      {layer?.type === "image" && <button className="underline" onClick={() => patch({ src: `media:${m.id}` })}>Seçiliyle değiştir</button>}
                      {product && <button className="underline" onClick={() => { s.updateProduct(product.info.slug, { frontOverride: `media:${m.id}` }); toast.success("Ürün ön görseli atandı."); }}>Ürün görseli yap</button>}
                      <button className="text-destructive underline" onClick={() => void s.removeMedia(m.id)}>Sil</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "print" && (
            <div className={`${card} space-y-3`}>
              <LabelTemplateBatchImport />
              <div className="flex flex-wrap gap-1">{(["4", "8", "custom"] as const).map((k) => <button key={k} className={P.layout === k ? gold : btn} onClick={() => s.updatePrint({ layout: k })}>{k === "4" ? "4'lü A4 dikey" : k === "8" ? "8'li A4 yatay" : "Özel ölçü"}</button>)}</div>
              {P.layout === "custom" && (
                <div className="grid grid-cols-3 gap-2">
                  <Num label="En mm" value={P.customW} onChange={(v) => s.updatePrint({ customW: v })} />
                  <Num label="Boy mm" value={P.customH} onChange={(v) => s.updatePrint({ customH: v })} />
                  <label className={lbl}>Sayfa<select className={inp} value={P.customOrientation} onChange={(e) => s.updatePrint({ customOrientation: e.target.value as "portrait" })}><option value="portrait">Dikey</option><option value="landscape">Yatay</option></select></label>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Num label="Kenar boşluğu mm" step={0.5} value={P.margin} onChange={(v) => s.updatePrint({ margin: Math.max(0, v) })} />
                <Num label="Kesim aralığı mm" step={0.5} value={P.gap} onChange={(v) => s.updatePrint({ gap: Math.max(0, v) })} />
                <label className={lbl}>Çözünürlük<select className={inp} value={P.dpi} onChange={(e) => s.updatePrint({ dpi: Number(e.target.value) })}>{DPIS.map((d) => <option key={d} value={d}>{d} DPI</option>)}</select></label>
                <label className={lbl}>Yerleşim<select className={inp} value={P.mode} onChange={(e) => { s.updatePrint({ mode: e.target.value as typeof P.mode }); setPageIndex(0); }}><option value="same">Aynı ürünle doldur</option><option value="each">Her konum ayrı</option><option value="batch">Seçili ürünler · sıralı baskı</option></select></label>
              </div>
              {P.mode === "batch" && <BatchSelection />}
              {P.mode === "each" && sheet.layout.cells.map((_, i) => (
                <label key={i} className={lbl}>Konum {i + 1}<select className={inp} value={P.slots[i] ?? P.main} onChange={(e) => { const sl = [...P.slots]; sl[i] = e.target.value; s.updatePrint({ slots: sl }); }}><option value="">— Boş —</option>{products.map((p) => <option key={p.info.slug} value={p.info.slug}>{p.info.name}</option>)}</select></label>
              ))}
              <div className="flex gap-3 text-sm">
                <label className="flex items-center gap-1"><input type="checkbox" checked={P.guides} onChange={(e) => s.updatePrint({ guides: e.target.checked })} />Tarih alanlarını göster</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={P.cropMarks} onChange={(e) => s.updatePrint({ cropMarks: e.target.checked })} />Kesim işaretleri</label>
              </div>
              {product && t.kind === "product" && (
                <details><summary className="cursor-pointer text-sm font-semibold">Tarih alanı koordinatları</summary>
                  {design.layers.filter((l) => l.role).map((l) => (
                    <div key={l.id} className="mt-2 grid grid-cols-2 gap-2"><span className="col-span-2 text-xs font-semibold">{l.name}</span>
                      <Num label="Sol %" step={0.25} value={l.x * 100} onChange={(v) => setLayers(design.layers.map((x) => (x.id === l.id ? { ...x, x: v / 100 } : x)))} />
                      <Num label="Üst %" step={0.25} value={l.y * 100} onChange={(v) => setLayers(design.layers.map((x) => (x.id === l.id ? { ...x, y: v / 100 } : x)))} />
                    </div>
                  ))}
                </details>
              )}
              {missingRoastProducts.length > 0 && <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">Baskıdan önce kavurma tarihi seçin: {missingRoastProducts.join(", ")}. Ürünü soldan seçip “Ürün & Şablon” bölümünden tarihi girin. T.E.T.T. otomatik hesaplanır.</div>}
              {lowResWarnings(s.state, s.mediaUrls).map((x) => <p key={x} className="text-xs text-destructive">Düşük çözünürlük: {x}</p>)}
              <div className="grid grid-cols-2 gap-2">
                <Button className="h-auto whitespace-normal" disabled={busy || !printable || missingRoastProducts.length > 0} onClick={() => run(async () => { if (P.mode === "batch") setPreparedPdf(await createPdf(s.state, s.mediaUrls)); else await exportPdf(s.state, s.mediaUrls); })}><FileDown />{busy ? "Hazırlanıyor…" : P.mode === "batch" ? "PDF hazırla" : "PDF"}</Button>
                <Button variant="outline" disabled={busy || !printable || missingRoastProducts.length > 0} onClick={() => run(() => printSheet(s.state, s.mediaUrls))}><Printer />Yazdır</Button>
                {P.mode !== "batch" && <Button variant="outline" disabled={busy || !printable || missingRoastProducts.length > 0} onClick={() => run(() => exportSheetPng(s.state, s.mediaUrls))}><ImageDown />A4 PNG</Button>}
                <Button className="h-auto whitespace-normal" variant="outline" disabled={busy || !product || !sheet.layout.cells.length || !product.roast || !product.tett} onClick={() => product && run(() => exportSinglePng(s.state, product, s.mediaUrls))}><Flag />Tek etiket PNG</Button>
                {P.mode === "batch" && preparedPdf && <Button className="col-span-2" onClick={() => void deliverPdf(preparedPdf).catch((e: unknown) => toast.error(e instanceof Error ? e.message : String(e)))}><FileDown />PDF indir · {printPages.length} sayfa</Button>}
              </div>
              <p className="text-xs text-muted-foreground">Yazdırırken ölçeği %100 (gerçek boyut) seçin.</p>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
