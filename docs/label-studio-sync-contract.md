# For Coffee Label Studio ↔ Trendyol Studio sync contract

The Trendyol Studio embeds `https://project-setup-finch.lovable.app/` and accepts messages only from that exact origin and the iframe window. The parent sends `SYNC_INIT` with schemaVersion 1, selectedProduct, products, savedDocuments, savedTemplates, and updatedAt.

The Lovable app must install the receiver below in its root client component. This is required because cross-origin iframe localStorage is isolated; the parent cannot read or write the Lovable app's storage directly.

```tsx
import { useEffect } from "react";

const PARENT_ORIGIN = "https://for-coffee-trendyol-studio-seckinyalcings-9111s-projects.vercel.app";
const CHANNEL = "FORCOFFEE_LABEL_STUDIO";

export function useForCoffeeStudioBridge({
  loadProductContext,
  importDocuments,
  importTemplates,
  exportCurrentDocument,
}: {
  loadProductContext: (payload: any) => void;
  importDocuments: (items: any[]) => void;
  importTemplates: (items: any[]) => void;
  exportCurrentDocument: () => any;
}) {
  useEffect(() => {
    const send = (type: string, payload?: any) => {
      window.parent.postMessage({ channel: CHANNEL, type, payload }, PARENT_ORIGIN);
    };

    const receive = (event: MessageEvent) => {
      if (event.origin !== PARENT_ORIGIN || event.source !== window.parent) return;
      const message = event.data;
      if (!message || message.channel !== CHANNEL) return;

      if (message.type === "SYNC_INIT") {
        const payload = message.payload || {};
        loadProductContext(payload);
        if (Array.isArray(payload.savedDocuments)) importDocuments(payload.savedDocuments);
        if (Array.isArray(payload.savedTemplates)) importTemplates(payload.savedTemplates);
        send("SYNC_ACK", { schemaVersion: 1, receivedAt: new Date().toISOString() });
      }
    };

    window.addEventListener("message", receive);
    send("STUDIO_READY", { schemaVersion: 1 });
    return () => window.removeEventListener("message", receive);
  }, [loadProductContext, importDocuments, importTemplates]);

  return {
    saveDocument: (document: any) => {
      window.parent.postMessage({ channel: CHANNEL, type: "DOCUMENT_SAVED", payload: document }, PARENT_ORIGIN);
    },
    updateProductMeta: (payload: { groupId: string; roastDate?: string; lot?: string; certificate?: string }) => {
      window.parent.postMessage({ channel: CHANNEL, type: "PRODUCT_META_UPDATED", payload }, PARENT_ORIGIN);
    },
    updateTemplates: (templates: any[]) => {
      window.parent.postMessage({ channel: CHANNEL, type: "TEMPLATE_LIBRARY_UPDATED", payload: templates }, PARENT_ORIGIN);
    },
  };
}
```

## Required event mapping

- On editor mount, send `STUDIO_READY`.
- On `SYNC_INIT`, hydrate the editor's product fields and import the document/template arrays.
- On template/document save, call `saveDocument` or `updateTemplates`.
- When roast date, lot, or certificate changes in the editor, call `updateProductMeta`.
- Preserve the editor's existing canvas/layers, print layout, and template schema. Map them into the message payload; do not replace the editor state with the Trendyol product object.
- Validate every inbound message by both origin and `event.source`. Never use wildcard target origin.

The parent-side bridge is committed in `src/components/ProductPassportCenter.tsx`. Until this receiver is added to the Lovable app's source, the iframe can display the editor but cannot exchange data. A Lovable preview URL alone does not grant source-code write access.
