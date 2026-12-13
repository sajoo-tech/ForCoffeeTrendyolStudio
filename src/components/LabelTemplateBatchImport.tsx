"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import JSZip from "jszip";
import { useStudio } from "../label-studio/store";
import { frontLabelDesign } from "../label-studio/lib/design";

const MATCHERS: Array<{ slug: string; terms: string[]; label: string }> = [
  { slug: "nicaragua-gold", terms: ["nicaragua", "nikaragua"], label: "Nicaragua Gold" },
  { slug: "uganda-bigusi", terms: ["uganda", "bigusi"], label: "Uganda Bigusi" },
  { slug: "sumatra-blue-batak", terms: ["sumatra", "batak"], label: "Sumatra Blue Batak" },
  { slug: "special-filter-blend", terms: ["filtreblend", "filterblend", "specialfilter", "special-filter"], label: "Special Filter Blend" },
  { slug: "moka-pot-blend", terms: ["mokapot", "moka-pot"], label: "Moka Pot Blend" },
  { slug: "colombia-supremo", terms: ["colombia", "kolombiya"], label: "Colombia Supremo" },
  { slug: "peru-papagayo-grade-1", terms: ["peru", "papagayo"], label: "Peru Papagayo" },
];

function normalize(value: string) {
  return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "");
}

export default function LabelTemplateBatchImport() {
  const { addFiles, updateProduct, state, saveAsTemplate } = useStudio();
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
            if (entry.dir || !/\\.(png|jpe?g|webp|svg)$/i.test(entry.name)) continue;
            const blob = await entry.async("blob");
            expanded.push(new File([blob], entry.name.split("/").pop() || "etiket.webp", { type: blob.type || "image/webp" }));
          }
        }
        selectedFiles = [...selectedFiles.filter((file) => !zipFiles.includes(file)), ...expanded];
      }
      const imported = await addFiles(selectedFiles);
      let assigned = 0;
      const unmatched: string[] = [];
      for (const media of imported) {
        const filename = normalize(media.name);
        const match = MATCHERS.find((item) => item.terms.some((term) => filename.includes(normalize(term))));
        if (!match) { unmatched.push(media.name); continue; }
        const current = state.products[match.slug];
        const backupName = match.label + " — Arka Etiket Yedeği";
        if (current && !state.templates.some((template) => template.name === backupName)) saveAsTemplate(backupName, current.design);
        updateProduct(match.slug, { frontOverride: `media:${media.id}`, design: frontLabelDesign(), templateId: "tpl-front" });
        assigned += 1;
      }
      if (assigned) toast.success(`${assigned} ön etiket ürünüyle eşleştirildi. Önceki tasarımlar yedek şablon olarak korundu.`);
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
      <p className="text-xs text-muted-foreground">Yedi etiketi tek ZIP dosyasıyla veya ayrı görseller halinde seçin. Dosya adlarına göre ürünlerle otomatik eşleştirilir; görseller medya kütüphanesine kaydedilip bulutla senkronize edilir.</p>
      <button type="button" className="w-full rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Etiketler aktarılıyor…" : "7 etiket ZIP dosyasını veya görselleri seç"}
      </button>
      <input ref={input} type="file" accept=".zip,image/png,image/jpeg,image/webp" multiple className="hidden" onChange={(event) => void importTemplates(event.target.files)} />
      <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
        {MATCHERS.map((item) => <span key={item.slug}>• {item.label}</span>)}
      </div>
    </section>
  );
}
