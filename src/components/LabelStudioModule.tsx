"use client";

import { StudioProvider } from "../label-studio/store";
import FullLabelStudio from "./FullLabelStudio";
import { Toaster } from "sonner";

export default function LabelStudioModule({ products = [], initialTab = "design" }: { products?: any[]; initialTab?: "design" | "print" }) {
  return (
    <StudioProvider products={products}>
      <div className="labelStudioModule">
        <Toaster position="top-right" richColors />
        <FullLabelStudio initialTab={initialTab} />
      </div>
    </StudioProvider>
  );
}
