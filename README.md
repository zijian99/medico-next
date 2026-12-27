# MediCo Next

Accessible Singapore online clinic web app built with **Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + Leaflet + Firebase SDK v11**.

## Quick Start (Local)

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## Deploy Pure-Frontend Interactive Demo to Vercel

This repo ships with [`vercel.json`](./vercel.json) and `.env.production` (`VITE_DEMO_MODE=true`) so you can deploy directly to **Vercel** without setting up Firebase first:

1. Import `zijian99/medico-next` in Vercel Dashboard.
2. Keep defaults (`pnpm install --frozen-lockfile` / `pnpm build` / `dist`) and click **Deploy**.
3. Visitors can try the full Patient + Doctor workflows (with **Auto-fill Demo** and top-bar **Reset**) using isolated browser `sessionStorage` state.

## Switching to Your Own Firebase Project

In `.env.local` (for local) or Vercel Project Environment Variables (for production):

- Set `VITE_DEMO_MODE=false` and `VITE_USE_MOCK=false`
- Fill all 6 `VITE_FIREBASE_*` keys from your Firebase Console Web App
- Deploy Firestore rules and indexes:
  ```bash
  firebase deploy --only firestore:rules,firestore:indexes
  ```

## Demo Credentials (Interactive Demo / Emulator)

- **Patient**: `patient@medico.local` / `Demo1234!`
- **Doctor**: `doctor@medico.local` / `Demo1234!`
