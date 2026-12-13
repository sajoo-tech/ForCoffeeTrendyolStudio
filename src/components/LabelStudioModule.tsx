"use client";

import { useState } from "react";

import { StudioProvider } from "../label-studio/store";
import FullLabelStudio from "./FullLabelStudio";
import LabelPrintCenter from "./LabelPrintCenter";
import { Toaster } from "sonner";

export default function LabelStudioModule({ products = [], initialTab = "design", onLoadProducts = () => {}, busy = false }: { products?: any[]; initialTab?: "design" | "print"; onLoadProducts?: () => void; busy?: boolean }) {
  const [workspace, setWorkspace] = useState<"editor" | "quick-print">("editor");
  return (
    <StudioProvider products={products}>
      <div className="labelStudioModule">
        <Toaster position="top-right" richColors />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background p-3">
          <div><b className="text-sm">ETİKET & TASARIM ÇALIŞMA ALANI</b><p className="text-xs text-muted-foreground">Tüm etiket ve baskı araçları aynı merkezde.</p></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setWorkspace("editor")} className={workspace === "editor" ? "rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" : "rounded-md border border-border px-3 py-2 text-sm"}>Gelişmiş Etiket Stüdyosu</button>
            <button type="button" onClick={() => setWorkspace("quick-print")} className={workspace === "quick-print" ? "rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" : "rounded-md border border-border px-3 py-2 text-sm"}>Hızlı Baskı Merkezi</button>
          </div>
        </div>
        <div className={workspace === "editor" ? "" : "hidden"}><FullLabelStudio initialTab={initialTab} /></div>
        <div className={workspace === "quick-print" ? "p-4" : "hidden"}><LabelPrintCenter products={products} onLoadProducts={onLoadProducts} busy={busy} /></div>
      </div>
    </StudioProvider>
  );
}
