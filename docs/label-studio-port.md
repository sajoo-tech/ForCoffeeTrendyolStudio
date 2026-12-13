# Embedded Label Studio

The original layered editor from `sajoo-tech/project-setup-finch` is ported into `src/label-studio` and mounted in the Next.js Trendyol Studio app through the dedicated **Etiket Stüdyosu** navigation item.

The editor retains the original layer model, canvas renderer, product-specific designs, reusable templates, IndexedDB media library, history controls, batch selection, and A4/PDF/PNG export pipeline.

The module uses the existing `/api/studio-sync` endpoints for shared Supabase state and media persistence. Trendyol catalog records are passed from the main application into the editor context.

This integration is isolated from the existing order, product, customer-question, and operations modules.