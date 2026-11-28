# AirWise AI

**AirWise AI** is an urban air-pollution and winter-smog decision assistant built for **PromptWars Virtual Challenge 6**. It helps households answer a practical everyday question:

> **What should my family and I do right now to reduce exposure to air pollution?**

AirWise AI combines **modelled air-quality estimates (Open-Meteo CAMS)**, **official measured ground-station observations (CPCB via data.gov.in)**, **household-specific daily action plans**, **indoor air-quality guidance**, and a **privacy-first bilingual AI assistant** (English, Hindi, and Hinglish).

---

## Key Features

- **Live / Modelled Air-Quality Dashboard:** Displays current US AQI, severity category, colour-coded scale, and 6 pollutant cards (`PM2.5`, `PM10`, `O₃`, `NO₂`, `CO`, `SO₂`) with educational info popovers.
- **Interactive Open-Meteo CAMS Forecasts:** Hourly modelled US AQI trend chart with a readable Y-axis, `CURRENT AQI` vs `END OF FORECAST` comparison, trend indicator, keyboard/touch tooltips, and screen-reader summary.
- **Official CPCB Station Observations (Separate Card):** Queries nearby official CAAQMS monitoring stations in India via `data.gov.in`, showing station name, distance, observation timestamp, stale status, and measured pollutant concentrations.
- **Household Profiles & Personalized Action Plans:** Add, edit, and delete household members (`You`, `Mother`, `Child`, `Elderly parent`, or custom members) with tailored 3-step plans driven by role, daily routine, travel mode, outdoor activity level, indoor equipment (`HEPA purifier`, `Air conditioner`, `Window fan`, `No purifier`), and optional health sensitivities.
- **Daily Progress Tracking:** Interactive action-completion checkboxes with percentage bar (`Your daily progress`), explicitly framed as personal action completion tracking rather than measured pollution reduction.
- **Indoor Air Guidance & Smart Choice Comparison:** Interactive Home Air Assessment, low-budget indoor air improvements, and illustrative comparisons (`Metro vs motorbike`, `Outdoor vs indoor exercise`).
- **Bilingual AI Assistant (English, Hindi & Hinglish):** Server-side OpenRouter proxy (`google/gemini-2.5-flash` primary with `google/gemini-2.5-flash-lite` fallback and local safety engine fallback), deterministic query normalization, and conversation history in `localStorage`.
- **Privacy Controls & Opt-In Health Sharing:** Household data and health sensitivities stay local in the browser; health details are excluded from AI requests (including prior health-shared chat turns) unless explicitly opted in per member. Includes confirmation-gated local data resets.
- **Evaluator Demo Mode:** One-click `"Try Evaluator Demo"` loads fictional sample household profiles in memory without modifying or overwriting saved user profiles.
- **Optional 9-Step Guided Onboarding Tour:** Non-blocking, dismissible, and replayable from the Profile & Demo menu; AI assistant stays minimized by default for first-time users.
- **Themes & Responsive Layout:** Light, Eye Comfort Dark (Soft Midnight Lavender), and System themes, verified down to `320px` mobile viewports.

---

## Technology Stack

- **Frontend:** React `19.3.1`, Vite `8.3.6`, `lucide-react` `1.78.0`, CSS custom properties
- **Backend Proxy:** Node.js (ESM), Express `5.3.0`, `dotenv` `18.0.10`
- **Dev & Linting:** `oxlint` `1.90.0`, `concurrently` `9.2.5`
- **External APIs:**
  - Open-Meteo Air Quality & Geocoding APIs (client-side modelled US AQI, pollutants, hourly forecast)
  - `api.data.gov.in` resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` (server-side CPCB CAAQMS observations)
  - OpenRouter Chat Completions API (server-side Gemini 2.5 Flash / Flash Lite proxy)

---

## Architecture & Data Flow

```text
Browser (React + Vite on :5173)
  ├── Open-Meteo Geocoding & CAMS Air Quality API  ──▶ Modelled US AQI + Hourly Forecast
  ├── localStorage (profiles, progress, chats, UI)  ──▶ Local Action Engine (actionEngine.js)
  └── /api/* (Vite dev proxy -> Express on :3001)
        ├── GET  /api/health     ──▶ Provider & API key readiness status
        ├── GET  /api/cpcb       ──▶ cpcbEngine.mjs (10-min cache + in-flight dedup) ──▶ data.gov.in CPCB API
        └── POST /api/assistant  ──▶ assistantEngine.mjs (normalizeUserQuery + JSON guard) ──▶ OpenRouter LLM
```

---

## Data Sources & Scientific Limitations

AirWise AI strictly separates **modelled estimates** from **measured ground observations**:

1. **Open-Meteo CAMS (Modelled):** Current US AQI, hourly forecast trends, and dashboard pollutant cards are atmospheric model estimates (`US AQI (modelled) · Open-Meteo CAMS`). They are **not** direct ground-station measurements.
2. **CPCB CAAQMS via `data.gov.in` (Measured):** Displayed in a separate `Official CPCB Station Observation (Measured)` card when a station is within 50 km in India.
3. **No Official Indian National AQI from Snapshots:** Official Indian NAQI requires 16–24 hours of continuous hourly averaging history. Because the `data.gov.in` endpoint returns snapshot pollutant values (`min`, `max`, `avg`), AirWise AI **does not fabricate an Indian National AQI** from incomplete data.
4. **No Indoor Air Sensors:** Indoor air guidance is based on user-entered home assessment and equipment choices, not live indoor sensor readings.
5. **Action Completion ≠ Measured Reduction:** `Your daily progress` tracks whether you checked off recommended steps; it does not claim measured PM2.5 or emissions reductions.
6. **Not Medical Advice:** Health sensitivity options and AI responses provide general exposure-reduction precautions only and are not a substitute for professional medical diagnosis or treatment.

---

## Installation & Local Development

### Prerequisites
- **Node.js** `20+` and **npm**
- API keys (stored server-side only in `.env.local`):
  - `OPENROUTER_API_KEY` (for live Gemini AI Assistant responses; without it, the local safety fallback engine still works)
  - `DATA_GOV_IN_API_KEY` (for official CPCB station observations in India)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` in the project root and add your keys:
```bash
cp .env.example .env.local
```
*(On Windows PowerShell: `Copy-Item .env.example .env.local`)*

### 3. Run the application
Start both the Express backend (`http://localhost:3001`) and the Vite frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```
Or run them in two separate terminals:
```bash
# Terminal 1 — Backend API (:3001)
npm run server

# Terminal 2 — Frontend Dev Server (:5173, proxies /api to :3001)
npx vite --host 0.0.0.0
```
Open `http://localhost:5173/` in your browser.

---

## Environment Variables

See [`.env.example`](.env.example) for placeholders. All variables are read server-side by `server.mjs` from `.env` and `.env.local` (`.env.local` overrides `.env`):

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `OPENROUTER_API_KEY` | Yes (for live LLM) | `""` | Server-side OpenRouter API key |
| `OPENROUTER_MODEL` | No | `google/gemini-2.5-flash` | Primary OpenRouter model |
| `OPENROUTER_FALLBACK_MODEL` | No | `""` (e.g. `google/gemini-2.5-flash-lite`) | Secondary fallback model on transient failure |
| `OPENROUTER_REFERER` | No | `http://localhost:5173` | `HTTP-Referer` header sent to OpenRouter |
| `DATA_GOV_IN_API_KEY` | Yes (for CPCB) | `""` | Official `data.gov.in` API key for CPCB CAAQMS |

---

## Available npm Scripts

- `npm run dev` — Starts `node --watch server.mjs` (`:3001`) and `vite --host 0.0.0.0` (`:5173`) together via `concurrently`.
- `npm run server` — Starts only the Express API server (`node server.mjs` on port `3001`).
- `npm run build` — Builds the production frontend bundle into `dist/` via Vite.
- `npm run lint` — Runs `oxlint` across the codebase.
- `npm run preview` — Previews the built `dist/` bundle locally via Vite.
- `npm test` — Runs automated unit and API proxy regression tests (`node --test tests`).

---

## Backend API Endpoints

- **`GET /api/health`**
  - Returns backend readiness without exposing secrets: `{ status, provider, configured, model, fallbackModel, cpcbConfigured }`.
- **`GET /api/cpcb?lat=<num>&lon=<num>&city=<str>&country=<str>`**
  - Validates coordinates (`400 INVALID_COORDS` if non-finite) and queries `data.gov.in` for the nearest CPCB station within 50 km (`cpcbEngine.mjs`), with 10-minute caching and in-flight request deduplication. Returns `{ available, errorCode, station, pollutants, indianAqi }` (with `indianAqi.valid: false` when 16–24h history is unavailable).
- **`POST /api/assistant`**
  - Accepts JSON (`30kb` limit) with `{ message, history, aqi, profile, location, action, preferences, language, householdMember, homeAssessment, dataStatus, decisionChoice, forecast, cpcb, air }`.
  - Runs deterministic query normalization (`normalizeUserQuery`), enforces structured JSON output with Gemini 2.5 Flash → optional fallback model → local safety fallback (`getLocalAnswer`), and returns `{ answer, recommendations, data_status, model, source, tier, tokenMetrics }`.

---

## Privacy & Security

- **Server-Side Credentials:** `OPENROUTER_API_KEY` and `DATA_GOV_IN_API_KEY` are never bundled into frontend code or committed to Git (`.env.local` is ignored via `.gitignore`).
- **Local-First Household Storage:** Profiles, home assessments, progress, and conversations are stored in browser `localStorage`.
- **Opt-In AI Health Sharing:** Health sensitivity selections are disabled from AI sharing by default (`sensitivity: "Not shared"` in `/api/assistant` payloads). When sharing is turned off after earlier health-shared turns, those prior `healthShared` turns are excluded from future `history` payloads without deleting the user's local chat view.
- **Confirmation-Gated Resets:** Clearing conversations, household profiles, or preferences requires an explicit two-step `Clear / Reset` → `Confirm`.

---

## Known Limitations

- Official CPCB observations cover Indian locations within 50 km of a reporting `data.gov.in` CAAQMS station; locations outside India or without nearby stations fall back to Open-Meteo CAMS modelled estimates.
- Official Indian National AQI is not computed because `data.gov.in` provides snapshot readings rather than 16–24h hourly averaging series.
- Automated unit tests cover core engines and rate-limit proxy handling (`npm test`); full UI and visual flows are verified via end-to-end browser QA across desktop and mobile viewports.

---

## PromptWars Virtual Challenge 6 Alignment

- **Code Quality:** Modular pure-JS engines (`actionEngine.js`, `forecastHelpers.js`, `cpcbEngine.mjs`, `assistantEngine.mjs`), `0` `oxlint` warnings/errors, clean Vite production build.
- **Security:** Server-side API keys, `.gitignore` protection, `30kb` payload limit, opt-in health privacy.
- **Efficiency:** CPCB 10-min cache + deduplication, deterministic query normalization, compact system prompts, `~0.55 MB` source footprint.
- **Testing:** Verified via `oxlint`, `vite build`, backend endpoint checks, Node engine tests, and multi-viewport (`320px`, `375px`, `768px`, `1280px`) browser QA.
- **Accessibility:** Keyboard-navigable menus/charts, ARIA roles (`menu`, `checkbox`, `dialog`, `status`, `progressbar`), `:focus-visible` rings, Light/Dark themes, English/Hindi UI.
- **Problem Statement Alignment:** Directly addresses urban air pollution and winter smog with scientifically honest data attribution and actionable household guidance.

---

## Author

**Kush**
