<div align="center">

# MediCo — Accessible Singapore Online Clinic

**A full-stack-ready telehealth web application featuring AI-assisted symptom triage, interactive front/back body mapping, a 4-tab doctor clinical workbench, real-time drug-allergy conflict guards, printable Digital Medical Certificates (e-MC), and an interactive Singapore polyclinic map.**

![React 19](https://img.shields.io/badge/React-19-0fa098?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0b7e78?style=flat-square&logo=typescript&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-0fa098?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-0b7e78?style=flat-square&logo=tailwindcss&logoColor=white)
![Firebase SDK v11](https://img.shields.io/badge/Firebase-v11-0fa098?style=flat-square&logo=firebase&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-Interactive_Map-0b7e78?style=flat-square&logo=leaflet&logoColor=white)

</div>

---

## Visual Tour

### Landing Page & Clinic Overview
Modern Tiffany Blue clinical aesthetic with custom anime chibi medical illustrations, transparent pricing, on-duty doctors, and an always-accessible top-bar **A11y** control panel.

![MediCo Landing Page](./docs/screenshots/home.png)

### Patient Pre-Consultation Triage & AI Symptom Body Map
Patients clear a mandatory **995 emergency red-flag gate**, describe symptoms naturally for **AI one-sentence auto-fill**, and refine discomfort areas on a keyboard-accessible **front/back SVG body diagram** with pain severity (1–10) and temperature.

![AI Symptom Triage and Body Map](./docs/screenshots/triage-ai.png)

### Doctor Clinical Workbench (Live Chat + 4-Tab Clinical Workspace)
Spacious 2-column clinician workspace combining real-time patient chat, live elapsed timer, prominent **red allergy alert banners**, AI clinical handoff briefs, **1-click clinical order sets**, a searchable **Singapore formulary with drug-allergy cross-reactivity blocking**, and live **Digital e-MC** preview.

![Doctor Clinical Workbench](./docs/screenshots/doctor-workbench.png)

### Health Records, Printable e-MC & AI Plain-Language Guide
Patients access structured clinical advice, e-Prescriptions, printable **Digital Medical Certificates (`@media print`)**, itemized receipts, and one-click **AI Plain-Language Care Guides** that translate medical jargon into simple daily medication schedules.

![Patient Health Records and Plain-Language AI Guide](./docs/screenshots/records-ai.png)

### Interactive Singapore Polyclinic & GP Locator
Interactive Leaflet map covering all **18 NHG & SingHealth polyclinics** with GPS geolocation, lazy-loaded 121k-entry Singapore 6-digit postal code index, cluster filtering, distance ranking, and one-click directions.

![Interactive Singapore Polyclinic Map](./docs/screenshots/find-gp.png)

---

## Key Capabilities

### Patient Portal
- **Health & Safety Profile**: Manage drug/food allergies, chronic conditions, current medications, blood type, and emergency contacts — synced directly to the doctor's chart.
- **Red-Flag Emergency Triage**: Hard-stop screening for acute chest pain, breathing difficulty, neurological symptoms, and severe bleeding with immediate Singapore **995 / A&E** guidance.
- **On-Demand Queue & Scheduled Appointments**: Join a doctor's live queue with estimated wait times or reserve a 30-minute SGT consultation slot.
- **Live Consultation Room**: Real-time chat, browser speech-to-text dictation, quick symptom replies, and attached triage summary card.
- **Records, e-MC & Fulfillment Billing**: View past diagnoses, print signed Digital MCs, choose same-day doorstep delivery vs. clinic self-pickup, and print itemized receipts.

### Doctor Workbench
- **Priority Queue & Appointments**: Filterable Waiting / Active / Scheduled / Completed views, availability toggle (`Online` / `Busy`), and one-click appointment launch.
- **Chart & Past Visit History**: Allergy banners, vitals/body map, AI clinical handoff brief, and the patient's previous clinic visits and prescriptions.
- **1-Click Order Sets & AI SOAP Drafting**: Apply evidence-based primary-care templates (URTI, AGE, Tension Headache, Allergic Rhinitis) that auto-skip conflicting allergies, or draft editable SOAP notes from chat.
- **Deterministic Allergy-Rx Safety Guard**: Real-time cross-reactivity checks (e.g., Penicillin ↔ Amoxicillin/Augmentin, NSAIDs ↔ Ibuprofen/Naproxen/Aspirin) warn before selection and block unsafe publishing.

### Accessibility & Engineering Highlights
- **Always-On A11y Controls**: Switch text scale (`Standard` / `Large` / `XL`), `High Contrast Mode`, and `Reduce Motion` globally from the top bar.
- **Dual-Mode Data Architecture**: Clean `MedicoDataProvider` abstraction supporting **Interactive Frontend Demo**, **Firebase Local Emulator**, and **Production Firebase** with zero UI code changes.
- **Security by Design**: Strict TypeScript, zero `innerHTML`/`eval` sinks, `sourcemap: false` in production, role-scoped `firestore.rules`, and server-side-only AI proxy (`/api/ai`) so API keys never enter browser bundles.

---

## Try the Interactive Demo

No backend or Firebase setup is required to try the full Patient ↔ Doctor loop in Demo Mode:

| Role | Email | Password | Quick Tip |
|---|---|---|---|
| **Patient** | `patient@medico.local` | `Demo1234!` | Click **Auto-fill Demo** on `/login` |
| **Doctor** | `doctor@medico.local` | `Demo1234!` | Switch to **Doctor** tab → **Auto-fill Demo** |

> Demo state persists cleanly in your browser's `sessionStorage` and can be restored anytime via the **Reset** button in the top navigation bar.

---

## Local Development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Available scripts:

```bash
pnpm dev            # Start Vite dev server (http://localhost:5173)
pnpm typecheck      # Strict TypeScript check (tsc -b --noEmit)
pnpm build          # Production build to dist/
pnpm emulators      # Start Firebase Auth + Firestore Emulators (requires JDK 21+)
pnpm seed:emulator  # Seed demo patient & doctor into Firebase Emulators
```

---

## Deployment

### 1. One-Click Interactive Demo on Vercel (Zero Firebase Required)
This repository includes [`vercel.json`](./vercel.json) (SPA rewrites + security headers) and [`.env.production`](./.env.production) (`VITE_DEMO_MODE=true`).

1. Import `zijian99/medico-next` into [Vercel](https://vercel.com/new).
2. Keep defaults (`pnpm install --frozen-lockfile` / `pnpm build` / `dist`) and click **Deploy**.

### 2. Connecting Your Own Firebase Project
When ready for a live Firebase backend, configure these environment variables in `.env.local` (local) or Vercel Project Settings (production):

```env
VITE_DEMO_MODE=false
VITE_USE_MOCK=false
VITE_USE_FIREBASE_EMULATOR=false
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Then deploy the included security rules and composite indexes:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### 3. Optional Live Gemini AI Backend
For local development with real `gemini-2.5-flash`, add `GEMINI_API_KEY=...` (without the `VITE_` prefix — read strictly by the Node dev-server middleware in [`vite.config.ts`](./vite.config.ts)) to `.env.local`. For production, deploy a Firebase Cloud Function serving `/api/ai`.

---

## Project Structure

```text
medico-next/
├── docs/screenshots/        # Clean headless viewport screenshots
├── public/
│   ├── data/postal-index.json   # Lazy-loaded SG 6-digit postal index
│   └── illustrations/           # Custom Tiffany Blue chibi WebP assets
├── scripts/seed-emulator.mjs    # Firebase Emulator seed script
├── src/
│   ├── components/          # AppShell, BodyMap, PageTransition, ProtectedRoute
│   ├── contexts/            # AuthContext, AccessibilityContext, ToastContext
│   ├── data/polyclinics.json    # 18 Singapore NHG & SingHealth polyclinics
│   ├── lib/                 # firebase.ts, illustrations.ts
│   ├── pages/               # Home, About, Login, Register, Dashboard, Triage,
│   │                        # Appointments, DoctorChat, DoctorDashboard,
│   │                        # DoctorWorkbench, Records, McCertificate, Billing, FindGP, Profile
│   ├── services/            # dataProvider, firebaseProvider, mockProvider, aiProvider, gpService
│   └── types/models.ts      # Shared domain interfaces
├── firestore.rules          # Role & owner-isolated Firestore security rules
├── firestore.indexes.json   # Composite Firestore query indexes
└── vercel.json              # Vercel SPA rewrites & security headers
```
