# arsPOS 0.7.0 — FINAL DEPLOY

## What this build fixes

- Cloud PIN is the only login source; no local/default PIN fallback.
- Opening cash is the exact amount entered on Open Shift and is separate from Default Opening Cash.
- Cashier and business date are synced with the active cloud shift.
- Cash In / Cash Out and daily expenses keep history and notes.
- Close Shift calculates Expected Cash, Actual Cash, and Difference (+ / -), with a required note when different.
- Settlement reports keep the reconciliation status and note.
- Transaction history includes item options, payment notes, cashier, cash received, change, and printable receipts.
- QRIS/Transfer remain PENDING until the gateway reports PAID; a manual confirmation path is clearly marked for gateway-unavailable testing.
- Pending payment state is also saved to cloud so another device can see the pending notification.
- Ingredients can be added, edited, and deleted.
- Recipes can be added, edited, saved, and deleted without deleting ingredients.
- Products can be added, edited, archived/deleted, categorized, priced, and given a photo upload or startup image.
- HPP is calculated from recipe quantity × ingredient cost.
- English/Indonesian switching covers the major UI labels and dynamic settings/forms.
- Dark mode and gray-blue tie-dye light mode are included.
- Old service workers are unregistered to prevent stale blank mobile/Vercel pages.

## Supabase — one time

1. Open Supabase → SQL Editor.
2. Run `supabase/final_setup.sql`.
3. Keep the existing cloud PIN. Do not run a new PIN script unless you intentionally want to change it.
4. Verify the final SELECT returns `street-coffee-main` and a non-empty `pin_hash`.

## Vercel environment variables

Set these in Vercel → Project Settings → Environment Variables:

### Frontend

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_STORE_KEY=street-coffee-main`
- `VITE_BUSINESS_ID=48284814-3993-4719-8dcd-f8d80101250a`

### Server-only

- `MIDTRANS_SERVER_KEY`
- `MIDTRANS_IS_PRODUCTION=false` for Midtrans Sandbox

Never expose `MIDTRANS_SERVER_KEY` as a `VITE_*` variable.

## Local final test

```powershell
npm install
npm run build
npm run dev -- --host
```

Test in this order:

1. Login with the current cloud PIN.
2. Open a shift with a deliberately obvious opening cash such as `10000`.
3. Refresh the laptop. Confirm the active shift still shows `10000`.
4. Open the Network URL on the phone. Confirm the same PIN opens the same active shift and the same opening cash/date/cashier appear.
5. Add an ingredient.
6. Add/edit a product and attach a photo.
7. Add a recipe and verify HPP.
8. Create a Cash order with customer cash `100000` and a `45000` total; verify change is `55000`.
9. Print the transaction receipt from Reports.
10. Add Cash In/Cash Out and verify history/notes.
11. Close Shift and verify Expected vs Actual and +/- difference.
12. Change language to English and verify Settings, Order, Reports, Inventory, and payment screens.
13. Toggle dark mode.
14. On Vercel, test QRIS/Transfer only after the Midtrans server key is configured.

## Important

The app is cloud-first when the Vercel Supabase variables are present. Browser localStorage remains only as a local cache/fallback; it is not the login PIN source.

The final package intentionally does not contain `.env.local`, `node_modules`, `.git`, or build output. Configure secrets in Vercel.


## Smoothness / cache final pass
- The app removes legacy service workers and origin caches once for this final version.
- `index.html` is served without browser/Vercel caching so a deployment update is picked up immediately.
- Hashed Vite assets are long-cacheable for faster repeat visits.
- Vite dependency prebundling is no longer forcibly rebuilt on every local start.
- Production build uses vendor chunks for React, Supabase, icons, and QR generation.
- The UI waits for the first cloud hydration before showing the POS, preventing stale local data from flashing on screen.
- Realtime cloud echoes are deduplicated to reduce unnecessary state updates and saves.

After deployment, on each phone that previously opened an older arsPOS version, open the new Vercel URL once and refresh once if the browser shows an old tab. The final build will clear the old origin cache automatically.
