"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import JSZip from "jszip";
import { useStudio } from "../label-studio/store";

const MATCHERS: Array<{ slug: string; terms: string[]; label: string }> = [
  { slug: "kolombiya-huila", terms: ["kolombiyahuila", "colombiahuila", "huila"], label: "Kolombiya Huila" },
  { slug: "colombia-supremo", terms: ["colombiasupremo", "kolombiyasupremo", "colombia", "kolombiya"], label: "Colombia Supremo" },
  { slug: "costa-rica-tarrazu", terms: ["costa-rica", "costarica", "tarrazu"], label: "Costa Rica Tarrazú" },
  { slug: "decaf-kafeinsiz-turk-kahvesi", terms: ["turkdecaf", "kafeinsizturk", "turkkahvesi"], label: "Decaf Kafeinsiz Türk Kahvesi" },
  { slug: "ethiopian-sidamo", terms: ["ethiopia", "ethiopian", "sidamo", "etiyopya"], label: "Ethiopian Sidamo" },
  { slug: "guatemala-antigua", terms: ["guatemala", "antigua"], label: "Guatemala Antigua" },
  { slug: "jamaica-blue-mountain", terms: ["jamaica", "bluemountain"], label: "Jamaica Blue Mountain" },
  { slug: "kenya-aa", terms: ["kenya", "kenyaa"], label: "Kenya AA" },
  { slug: "moka-pot-blend", terms: ["mokapot", "moka-pot"], label: "Moka Pot Blend" },
  { slug: "nicaragua-gold", terms: ["nicaragua", "nikaragua"], label: "Nicaragua Gold" },
  { slug: "peru-ecoforest", terms: ["ecoforest", "perueco"], label: "Peru Ecoforest" },
  { slug: "peru-organic-decaf", terms: ["perudecaf", "peruorganic", "organicdecaf"], label: "Peru Organic Decaf" },
  { slug: "peru-papagayo-grade-1", terms: ["papagayo", "perupapagayo"], label: "Peru Papagayo Grade 1" },
  { slug: "special-espresso-blend", terms: ["specialespresso", "espresso-blend"], label: "Special Espresso Blend" },
  { slug: "special-filter-blend", terms: ["specialfilter", "filterblend"], label: "Special Filter Blend" },
  { slug: "sumatra-blue-batak", terms: ["sumatra", "batak"], label: "Sumatra Blue Batak" },
  { slug: "uganda-bigusi", terms: ["uganda", "bigusi"], label: "Uganda Bigusi" },
  { slug: "honduras", terms: ["honduras"], label: "Honduras" },
  { slug: "espresso-african-gold", terms: ["africangold", "espressoafrican"], label: "Espresso African Gold" },
];

function normalize(value: string) {
  return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "");
}

export default function LabelTemplateBatchImport() {
  const { addFiles, updateProduct } = useStudio();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function importTemplates(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      let selectedFiles: File[] = Array.from(files);
      const zipFiles = selectedFiles.filter((file) => file.name.toLowerCase().endsWith(".zip"));
      if (zipFiles.length) {
        const expanded: File[] = [];
        for (const zipFile of zipFiles) {
          const archive = await JSZip.loadAsync(zipFile);
          for (const entry of Object.values(archive.files)) {
            if (entry.dir || !/\.(png|jpe?g|webp|svg)$/i.test(entry.name)) continue;
            const blob = await entry.async("blob");
            expanded.push(new File([blob], entry.name.split("/").pop() || "etiket.webp", { type: blob.type || "image/webp" }));
          }
        }
        selectedFiles = [...selectedFiles.filter((file) => !zipFiles.includes(file)), ...expanded];
      }
      const imported = await addFiles(selectedFiles);
      let assigned = 0;
      const unmatched: string[] = [];
      const assignedSlugs = new Set<string>();
      for (const media of imported) {
        const filename = normalize(media.name);
        const candidates = MATCHERS.flatMap((item) => item.terms
          .map((term) => normalize(term))
          .filter((term) => term.length > 0 && filename.includes(term))
          .map((term) => ({ item, score: term.length })))
          .sort((a, b) => b.score - a.score);
        const best = candidates[0];
        if (!best) { unmatched.push(media.name); continue; }
        if (candidates[1]?.score === best.score && candidates[1]?.item.slug !== best.item.slug) {
          unmatched.push(`${media.name} (birden fazla ürünle eşleşiyor)`);
          continue;
        }
        if (assignedSlugs.has(best.item.slug)) {
          unmatched.push(`${media.name} (aynı ürün için birden fazla görsel)`);
          continue;
        }
        // Import the front artwork only. Preserve the existing product back-passport design and its layers.
        updateProduct(best.item.slug, { frontOverride: `media:${media.id}` });
        assignedSlugs.add(best.item.slug);
        assigned += 1;
      }
      if (assigned) toast.success(`${assigned} ürünün ön pasaport görseli güncellendi. Arka pasaport tasarımları korundu.`);
      if (unmatched.length) toast.warning(`Eşleşmeyen dosyalar medya kütüphanesine eklendi: ${unmatched.join(", ")}`);
      if (!assigned) toast.info("Dosyalar medya kütüphanesine eklendi. Eşleşme için dosya adlarında ürün adı bulunmalı.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Etiketler içe aktarılamadı.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <section className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
      <div className="text-sm font-semibold">Hazır ürün etiketlerini içe aktar</div>
      <p className="text-xs text-muted-foreground">Tüm ürün pasaportlarını tek ZIP dosyasıyla veya ayrı görseller halinde seçin. Dosya adlarına göre ürünlerle otomatik eşleştirilir; yalnızca ön pasaport görseli güncellenir. Mevcut arka pasaport tasarımı ve katmanları korunur; görseller medya kütüphanesine kaydedilip bulutla senkronize edilir.</p>
      <button type="button" className="w-full rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Etiketler aktarılıyor…" : "Tüm ürünlerin ZIP dosyasını veya görselleri seç"}
      </button>
      <input ref={input} type="file" accept=".zip,image/png,image/jpeg,image/webp,image/svg+xml" multiple className="hidden" onChange={(event) => void importTemplates(event.target.files)} />
      <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
        {MATCHERS.map((item) => <span key={item.slug}>• {item.label}</span>)}
      </div>
    </section>
  );
}
