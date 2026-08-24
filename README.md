<<<<<<< HEAD
# arsPOS V0.4 — Deploy Ready

Mobile-first POS for Street Coffee.

## Current
- Real transaction records in browser storage
- Automatic recipe HPP and stock deduction
- Inventory + low-stock status
- 7/30 day reports and Top 5 based on actual transactions
- Settings screens
- PWA/installable shell
- Vite/Vercel/GitHub-ready

## Run
```bash
npm install
npm run dev -- --host
```

## Build
```bash
npm run build
```

## GitHub
```bash
git init
git add .
git commit -m "feat: arsPOS deploy-ready v0.4"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/arspOS.git
git push -u origin main
```

## Important
This deploy candidate still stores data in the browser (localStorage). It is suitable for UI/operational testing and one-device use. It is NOT yet cloud-synced across phones/laptops. Cloud database/sync is the next production step.
=======
# arsPOS
POS MANTAP
>>>>>>> 8171a247036521b0958ed2fd60888ce3f4fec4f0


## PIN cloud fix (v0.6.8)

`pos_state` is the single source of truth for the arsPOS login PIN. The `businesses.settings` / `businesses.pin_hash` fields are no longer allowed to overwrite the PIN loaded from `pos_state`. This prevents an old/default business record from causing the app to show “PIN cloud belum dikonfigurasi” or accept a stale PIN.

For the current test PIN, configure `pos_state.appSettings.security.pinHash` using the Supabase SQL setup previously provided. PIN `4444` hashes to the value stored by that script.
