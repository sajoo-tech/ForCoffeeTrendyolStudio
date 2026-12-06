# For Coffee Trendyol Store Studio

Independent store operations and creative management studio for For Coffee.

## Project boundaries
- This repository is independent from `ForCoffeeWeb`.
- Supabase project: `ForCoffeeTrendyolStudio` (`wzbblmshtdfyvnfjeedi`, Frankfurt region).
- Deployment platform: Vercel.

## Planned capabilities
- Trendyol product and order synchronization through server-side API routes.
- Product content, pricing, stock and asset management.
- AI command workflow: inspect, preview proposed changes, then apply only after explicit approval.
- Audit logs for operational changes.

## Environment variables
Configure secrets in Vercel Project Settings → Environment Variables. Never commit API credentials.

Required Trendyol variables:
- `TRENDYOL_SUPPLIER_ID`
- `TRENDYOL_API_KEY`
- `TRENDYOL_API_SECRET`

Supabase variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
