# arsPOS 0.6.1 — current checkpoint

## Fixed in this build
- Vite dev server listens on LAN (`0.0.0.0`) for Android/tablet testing.
- Vite forces dependency optimization in development to avoid stale `504 Outdated Optimize Dep`.
- Development service workers are unregistered so an old production cache cannot blank the dev app.
- Production service worker cache is versioned and does not intercept `/api/*` or non-GET requests.
- Cloud save includes `appSettings`, `cashStart`, and `shiftOpen`.
- Cloud initialization failures do not overwrite remote state with local defaults.
- Business settings, PIN hash, language and app settings sync through Supabase.
- Midtrans serverless routes are included for create/status/cancel/webhook.
- QRIS response handling prefers Midtrans's QR image URL when available.
- Transfer UI is limited to the banks handled by the current `bank_transfer` implementation.
- `.env.local`, `node_modules`, `.git`, and `dist` are intentionally excluded.

## Vercel variables
Frontend:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_STORE_KEY`
- `VITE_BUSINESS_ID`

Server-only:
- `MIDTRANS_SERVER_KEY`
- `MIDTRANS_IS_PRODUCTION=false` for Sandbox

Never put `MIDTRANS_SERVER_KEY` in a `VITE_*` variable.

## Current architecture
The app keeps `pos_state` as the compatibility cloud-state layer. The existing relational Supabase tables (`orders`, `order_items`, `payments`, `inventory_movements`, `cash_movements`, `shifts`) are present and ready for audited transaction writes. Do not remove `pos_state` until relational writes are verified end-to-end.

Printer Bluetooth/USB/LAN is configuration-ready but not hardware-tested.
