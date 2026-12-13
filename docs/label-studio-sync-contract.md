# For Coffee Etiket Stüdyosu ↔ Trendyol Studio data sync

The source editor is `sajoo-tech/project-setup-finch` and is embedded at `https://project-setup-finch.lovable.app/`. The Trendyol Studio parent authenticates the administrator, reads/writes the shared state through its same-origin API, and stores the canonical data in the existing FOR COFFEE Supabase project.

## Shared storage

- `public.studio_sync_state`: full editor state JSON, including products, per-product layer designs, templates, and print settings.
- `public.studio_sync_media`: media metadata and storage paths.
- Private Storage bucket `forcoffee-studio-media`: original image blobs.
- Both tables have RLS enabled and no grants for `anon` or `authenticated`. The service-role key is only used by server-side Trendyol Studio API routes.
- The parent API is protected by the existing Trendyol Studio admin-session middleware.

## Message protocol

All messages use channel `FORCOFFEE_LABEL_STUDIO`. The parent accepts messages only from `https://project-setup-finch.lovable.app` and only from the active iframe window. The editor accepts messages only from the configured Trendyol Studio production origin and only from `window.parent`.

- `STUDIO_READY`: emitted after the editor has hydrated its existing IndexedDB/localStorage data.
- `SYNC_INIT`: parent sends shared cloud state, signed media URLs, and the selected Trendyol product context.
- `SYNC_ACK`: editor confirms hydration and reports the media count.
- `STUDIO_STATE_UPDATED`: editor sends the complete current `StudioState`; parent persists it through `PUT /api/studio-sync`.
- `MEDIA_FILE_UPSERT`: editor sends a Blob and metadata; parent uploads it through `POST /api/studio-sync/media`.
- `MEDIA_FILE_DELETE`: parent deletes the private storage object and metadata row.
- `MEDIA_META_UPDATE`: parent updates a media file name.
- `PRODUCT_CONTEXT_UPDATED`: parent sends the currently selected Trendyol product and its roast/lot/certificate values.
- `PRODUCT_META_UPDATED`: editor can send roast date, lot, and certificate changes back to the Trendyol panel.

## Data-preservation behavior

The first cloud sync starts from the editor's existing local state and uploads its media; it does not replace the local design with an empty template. When cloud state already exists, product records and templates are merged by IDs and their update timestamps. Product matching uses normalized coffee names, while the original editor's layer geometry, image transforms, template designs, print settings, A4 layouts, PDF/PNG rendering and batch-print logic remain in the source editor.

## Operational note

The Lovable app is the original editor and receives its changes from the connected GitHub repository. The Trendyol Studio iframe is only the presentation surface; the actual persistence is the shared Supabase database and private Storage bucket. Never move the service-role key into the Lovable/browser project.
