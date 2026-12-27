<p align="center">
  <img src="public/kita-logo.svg" width="88" height="88" alt="KITA garden ledger logo" />
</p>

<h1 align="center">KITA · School Garden &amp; GPP Ledger</h1>

<p align="center">
  A thoughtful digital ledger for school garden operations and Gulayan sa Paaralan Program coordination.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" />
  <img alt="React Router" src="https://img.shields.io/badge/React_Router-8-ca4245?logo=reactrouter&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white" />
</p>

> **A personal project, made with care.** I built KITA for my mom, who serves as a Gulayan sa Paaralan Program (GPP) Coordinator at her school. It is intended to make everyday garden records easier to organize, review, and present—from planting progress to school-year income and expenses.

<p align="center">
  <img src="public/preview.png" width="720" alt="KITA application preview" />
</p>

KITA is an independent project for school garden coordination. It is not an official government or Department of Education system.

## What it does

- Brings school-year balances, garden activity, and financial summaries into one dashboard.
- Records vegetable sales, other income, expenses, and planting progress with detailed view pages showing status history, growth timeline, and associated sales. Plantings track quantity per stage: split 10 planted plots into 5 growing and 5 failed, then move 2 of those to harvesting, all through a "Move plants" modal with live reconciliation. Status moves forward only (planted → growing → harvesting → finished, never backwards), failed is allowed at any stage and requires a note. Adding a planting is always "Planted" automatically; the edit modal handles details only. Planting quantities use "pc" (piece) or "plot" units, and the status-history log is a paginated table showing the quantity at each stage. The planting ledger filters by planted year, month, and status, with a live count of what is shown.
- Manages the vegetable reference list with times planted, date created, and edit/delete actions (used vegetables are protected).
- Manages the vegetable reference list used by the sales and planting forms, with a paginated ledger and quick-add.
- Keeps computed totals derived from ledger entries rather than stored separately.
- Supports harvesting-only sales entry and notes for failed plantings.
- Provides paginated ledgers and branded, print-ready reports with full-row views, plus Excel (.xlsx) and Word (.docx) exports styled as formal monochrome school forms. The NGP income report regenerates the hand-kept income ledger from recorded sales: every sale in date order with a "Monthly Total" row at each month boundary, a prepared-by signature block, and Word exports that carry the school letterhead (seal and KITA mark).
- Two-factor sign-in: after entering the correct password, a 6-digit code is emailed and must be entered in a premium OTP input to complete the login. A security notification email is sent after each successful sign-in, showing device, browser, IP address, and timestamp.
- Password changes verify identity first: clicking "Change password" emails a 6-digit code, and only after it verifies in a two-stage modal can a new password be set. The old current-password form is retired.
- Offers a responsive interface designed for desktop, tablet, and mobile use. On desktop the sidebar folds to an icon rail from an edge toggle (the choice is remembered between visits), and the page content — dashboard included — scrolls in its own region while the header and sidebar stay put.
- Shows actual internet reachability in the profile status, including when Wi-Fi is connected without internet access.

## Technology

| Area | Technologies |
| --- | --- |
| UI | React 19, TypeScript 5, React Router 8 |
| Styling | Tailwind CSS 4 |
| Build | Vite 8 |
| Data and forms | TanStack Query, Axios, React Hook Form, Zod |
| Reporting | `@e965/xlsx` (Excel), `docx` (Word), browser print styles |
| API | ASP.NET Core backend (see [`KitaBackend`](../KitaBackend/README.md)) |

The badges above display each technology’s logo through Shields.io. No extra badge or icon package is required by the application.

## Run locally

### Requirements

- Node.js 24 (the included Dockerfile uses Node 24)
- npm
- The KITA API running locally; see the [backend setup guide](../KitaBackend/README.md)

### Install and configure

From this directory:

```bash
npm ci
```

The frontend reads the API address from `VITE_API_URL`. Copy the example file to a local environment file and adjust it only if the API is hosted elsewhere:

```bash
cp .env.example .env
```

PowerShell equivalent:

```powershell
Copy-Item .env.example .env
```

The default value is `http://localhost:5081/api`. Vite exposes `VITE_` variables to browser code, so do not put passwords, signing keys, or other secrets in this file.

### Start the development server

```bash
npm run dev
```

Open <http://localhost:5173>. Keep the backend running in a separate terminal; its development CORS configuration allows this origin.

### Quality checks

```bash
npm run typecheck
npm run build
npm audit --omit=dev
```

### Production build

```bash
npm run build
npm run start
```

The React Router production build is written to `build/`. The included Dockerfile also builds and serves the production application.

## Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5081/api` | Base URL for the KITA backend API |

The committed [`.env.example`](.env.example) contains the local default. `.env` is ignored by Git. The online/offline indicator combines browser network events with a lightweight reachability check to Google's public connectivity-check endpoint every three seconds; the check sends no application data and times out after two seconds.

## Repository notes

- Application code lives in `app/`; shared UI and layout components live in `app/components/`.
- Routes are declared in `app/routes.ts` and implemented in `app/routes/`.
- API client configuration is in `app/lib/api.ts`.
- The backend is maintained in its own repository at `../KitaBackend`.

---

Built as a practical, personal tool to support school garden coordination and careful record-keeping.
