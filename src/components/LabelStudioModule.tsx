"use client";

import { StudioProvider } from "../label-studio/store";
import FullLabelStudio from "./FullLabelStudio";
import { Toaster } from "sonner";

export default function LabelStudioModule({ products = [] }: { products?: any[] }) {
  return (
    <StudioProvider products={products}>
      <div className="labelStudioModule">
        <Toaster position="top-right" richColors />
        <FullLabelStudio />
      </div>
    </StudioProvider>
  );
}
