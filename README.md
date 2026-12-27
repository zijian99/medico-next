# MediCo Next

Modernized medical consultation web app migrated from `CZ3002-MediCo` to **Vite + React 19 + TypeScript + Tailwind CSS v4 + Firebase SDK v11**.

## Quick Start

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## Backend Modes (`.env.local`)

1. **Local Mock (`VITE_USE_MOCK=true`, default in dev)**
   - Works out of the box with zero external dependencies (no Java or cloud Firebase needed).
   - Demo patient: `patient@medico.local` / `Demo1234!`
   - Demo doctor: `doctor@medico.local` / `Demo1234!`

2. **Firebase Local Emulator (`VITE_USE_MOCK=false`, `VITE_USE_FIREBASE_EMULATOR=true`)**
   - Requires JDK 21+ (for Firestore Emulator) and `firebase-tools`.
   - Start emulators: `pnpm emulators`
   - Seed demo accounts & doctor catalog: `pnpm seed:emulator`

3. **Your Own Firebase Project (`VITE_USE_MOCK=false`, `VITE_USE_FIREBASE_EMULATOR=false`)**
   - Fill `VITE_FIREBASE_*` in `.env.local` from your Firebase Console Web App config.
   - Deploy rules: `firebase deploy --only firestore:rules`
