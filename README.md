<div align="center">

<!-- Minimalist Atmospheric Banner Header -->
<h1>AirWise AI</h1>
<p><strong>Personalized, Scientifically Honest Air-Quality Intelligence &amp; Household Action Coach</strong></p>

<p>
  Modelled global AQI forecasts, separate official CPCB station observations, household-aware action plans, low-budget indoor air guidance, and bilingual English / Hindi AI coaching — without fabricating metrics or hiding uncertainty.
</p>

<p>
  <a href="https://airwise-ai-r39n.onrender.com">
    <img src="https://img.shields.io/badge/Live_Demo-Render-2F6F62?style=for-the-badge" alt="Live Demo on Render" />
  </a>
  <a href="https://github.com/codingkush/AirWise-AI">
    <img src="https://img.shields.io/badge/GitHub-codingkush%2FAirWise--AI-1F2937?style=for-the-badge&logo=github" alt="GitHub Repository" />
  </a>
  <img src="https://img.shields.io/badge/React-19.3.1-3B82A6?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Express-5.3.0-4B5563?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/Node_Tests-31%2F31_Passing-2E7D32?style=for-the-badge" alt="31/31 Node Tests Passing" />
  <img src="https://img.shields.io/badge/Bilingual-English_%7C_%E0%A4%B9%E0%A4%BF%E0%A4%82%E0%A4%A6%E0%A5%80-5A7D7C?style=for-the-badge" alt="Bilingual English and Hindi" />
</p>

<p>
  <a href="https://airwise-ai-r39n.onrender.com">Live App</a> •
  <a href="#-the-problem">The Problem</a> •
  <a href="#-how-airwise-ai-helps">Key Capabilities</a> •
  <a href="#-architecture--data-flow">Architecture</a> •
  <a href="#-local-development">Local Setup</a> •
  <a href="#-scientific-honesty--limitations">Scientific Integrity</a>
</p>

</div>

---

## 🌫️ The Problem

Most air-quality dashboards stop at a single city-wide number. In practice, that leaves households guessing:

- **One number doesn't fit every person:** A healthy adult commuting by metro faces different risks than a child, an elderly parent, or someone with asthma.
- **Modelled feeds and ground sensors get blurred together:** Many apps mix forecast grids with local monitoring stations without explaining what is modelled versus measured.
- **Action advice often assumes expensive hardware:** Telling families to "buy a HEPA purifier" ignores renters and budget-conscious households who need practical ventilation, sealing, and timing habits.
- **Language & jargon barriers:** Technical terms (`PM2.5`, `PM10`, `O₃`, `NO₂`, `CO`, `SO₂`, US AQI vs. station readings) often exclude everyday users, especially across bilingual English and Hindi households.

---

## ✨ How AirWise AI Helps

AirWise AI translates live environmental data into calm, actionable, household-specific guidance while staying transparent about data provenance and scientific limits:

- **Clear AQI & Pollutant Breakdown:** Displays Open-Meteo CAMS modelled **US AQI**, an interactive **hourly forecast SVG chart** with hover/focus tooltips, and six pollutant cards (`PM2.5`, `PM10`, `O₃`, `NO₂`, `CO`, `SO₂`) paired with a contextual *"What do these numbers mean?"* link to the built-in glossary.
- **Separate Official CPCB Observations:** Queries India's `data.gov.in` CPCB feed via a dedicated backend route for stations within **50 km** of the selected coordinates, rendering measured observations separately—and handling upstream unavailability honestly without fabricating Indian NAQI values from snapshots.
- **Household Member Profiles & Daily Action Plan:** Switch between the default `You`, `Mother`, `Child`, and `Elderly parent` profiles or add custom members. A separate profile-role menu offers `Family`, `Student`, `Mother`, `Office`, and `Senior`. Each selection generates a **3-step Action Plan** with a **0%–100% Daily Progress** tracker that resets on each local calendar day while preserving dated history.
- **Practical Indoor Air Guidance (`Improve your indoor air`):**
-  - **Assess my home:** A 7-field home assessment covering room count, ventilation, cooking fuel, exhaust, kitchen layout, purifier, and indoor smoke (based on user input, not physical indoor sensors).
  - **Low-budget options:** Recommendations grouped into free, low-cost, and longer-term steps, with All/Saved filters and controls to mark items complete or save them.
- **Smart Choice Comparison:** Side-by-side decision support comparing any two of six transport modes (**Car**, **Bus**, **Metro**, **Motorbike**, **Cycling**, **Walking**) across a configurable distance, plus a separate **Outdoor vs. indoor exercise** guide covering five activities (**Walking**, **Running / jogging**, **Cycling**, **Indoor workouts**, **Yoga / stretching**) with forecast-based cleaner time windows.
- **Bilingual AI Coach & Conversation History:** Powered server-side via OpenRouter, using **Gemini 2.5 Flash** by default. An optional secondary model is configured through `OPENROUTER_FALLBACK_MODEL` (the included environment template sets Gemini 2.5 Flash Lite); the deterministic local fallback is used if no secondary model is configured or the model requests fail. Supports **English**, **Hindi (`हिंदी`)**, and **Hinglish** query normalization, plus browser-local **Recent conversations** and **View all** history.
- **Accessible, Calm UI:** Features a sticky header, Light (warm mineral-stone `#f5f6f3`), **Eye Comfort Dark (`#22243A`)**, and System themes, a subtle hero-only `<AtmosphericParticles />` canvas (`prefers-reduced-motion` and `document.hidden` aware), an in-app notification center with read/unread controls, a **9-step Guided Product Tour**, **Evaluator Demo Mode**, and confirmation-gated **Privacy & data** controls.

---

## 🎯 Target Users & Use Cases

| Persona | Primary Need | How AirWise AI Supports Them |
| :--- | :--- | :--- |
| **Daily Commuters** | Decide when and how to travel on polluted days | Hourly forecast chart + 6-mode transport comparison + mask/route checklist |
| **Parents & Caregivers** | Protect children and elderly family members | Dedicated `Child` and `Elderly parent` member profiles with tailored exposure guidance |
| **Budget-Conscious Households** | Lower indoor exposure with practical options | 7-field *Assess my home* flow + *Low-budget options* with free, low-cost, and longer-term recommendations |
| **Bilingual Households** | Read guidance comfortably in English or Hindi | Instant English / `हिंदी` UI switch + Hinglish-aware AI coach |
| **Evaluators & Reviewers** | Inspect end-to-end flows quickly | Built-in **Evaluator Demo Mode**, **9-step Guided Tour**, and transparent provenance cards |

---

## 🧠 Feature Deep Dive

### 1. Environmental Data & Education
- **US AQI + Hourly Forecast:** Fetches Open-Meteo air-quality forecasts and plots hourly trends in an accessible custom SVG chart with interactive tooltips.
- **Six Pollutant Cards:** Tracks `PM2.5`, `PM10`, `O₃`, `NO₂`, `CO`, and `SO₂`, linked directly to **Understanding your air-quality numbers** and **Air Quality 101 (Sections A–F)**.
- **CPCB Ground Station Card:** Queries `/api/cpcb` to display the nearest `data.gov.in` station within 50 km as an independent, clearly labelled measured observation.

### 2. Household Personalization & Decision Support
- **Member Profiles (`localStorage`):** Switch between the default `You`, `Mother`, `Child`, and `Elderly parent` members or add custom profiles. The separate profile-role menu offers `Family`, `Student`, `Mother`, `Office`, and `Senior`; member selection adapts the **3-step Action Plan** and daily progress bar (`0%–100%`).
- **Smart Choice Comparison:** Evaluates practical daily trade-offs across six transport modes (*Car*, *Bus*, *Metro*, *Motorbike*, *Cycling*, *Walking*) and a separate *Outdoor vs. indoor exercise* guide against current AQI and forecast windows.
- **Indoor Air Advisor:** Pairs a 7-field home assessment with recommendations grouped as free, low-cost, and longer-term. The recommendation view supports All/Saved filtering and per-item completion and saving.

### 3. AI Assistant, Safety & Resilience
- **Opt-In Health Context Sharing:** Health sensitivity context is only shared with the AI assistant when explicitly enabled, with confirmation-gated reset/clear options in **Privacy & data**.
- **Configurable Fallback:** Calls OpenRouter using `google/gemini-2.5-flash` by default. If `OPENROUTER_FALLBACK_MODEL` is configured, it is tried after eligible primary-model failures; the supplied `.env.example` sets `google/gemini-2.5-flash-lite`. The deterministic local engine (`getLocalAnswer` in [`assistantEngine.mjs`](assistantEngine.mjs)) handles missing API keys or unsuccessful model requests.
- **Error Resilience:** Top-level React [`ErrorBoundary`](src/components/ErrorBoundary.jsx) protects the UI from unexpected runtime errors.

---

## 🏗 Architecture & Data Flow

AirWise AI uses a **React 19 + Vite** single-page frontend backed by a lightweight **Express 5** server (`server.mjs`) that proxies AI and CPCB requests so API keys never reach the browser.

```mermaid
flowchart LR
    User["Browser UI (React 19 + Vite)"]
    LS[("localStorage\nProfiles, History, Preferences")]
    OpenMeteo["Open-Meteo CAMS API\n(Modelled US AQI & Hourly Forecast)"]
    Express["Express 5 Backend (server.mjs)\ntrust proxy: 1 • Rate Limiter • Input Validation"]
    CPCBEngine["cpcbEngine.mjs\n10m Cache • In-Flight Dedup • 50km Match"]
    AssistantEngine["assistantEngine.mjs\nHinglish Normalization • Local Fallback"]
    DataGov["data.gov.in CPCB Feed\n(Measured Station Observations)"]
    OpenRouter["OpenRouter API\nGemini 2.5 Flash -> optional configured fallback"]

    User <--> LS
    User -->|Client Forecast Fetch| OpenMeteo
    User -->|GET /api/cpcb| Express
    User -->|POST /api/assistant| Express
    Express --> CPCBEngine --> DataGov
    Express --> AssistantEngine
    AssistantEngine -->|Primary / Fallback LLM| OpenRouter
    AssistantEngine -.->|Offline / Quota Fallback| Express
```

### Repository Structure

```text
promptwarrior/
├── server.mjs                    # Express 5 server, rate limiting, static dist serving & API routes
├── cpcbEngine.mjs                # CPCB station lookup (<=50 km), 10-min cache, in-flight deduplication
├── assistantEngine.mjs           # Query normalization (incl. Hinglish), prompt guardrails & local fallback
├── index.html                    # App shell entry point
├── package.json                  # Dependencies & npm scripts
├── .env.example                  # Environment variable template
├── public/                       # Static icons (favicon.svg, icons.svg)
├── src/
│   ├── App.jsx                   # Main dashboard, sticky header, guided tour, AI drawer & theme state
│   ├── App.css                   # Light (#f5f6f3) & Eye Comfort Dark (#22243A) styling
│   ├── index.css                 # Base typography and design tokens
│   ├── main.jsx                  # React 19 root mount with ErrorBoundary
│   ├── components/
│   │   ├── AtmosphericParticles.jsx  # Subtle hero-only canvas animation
│   │   ├── CustomSelect.jsx          # Accessible custom dropdown control
│   │   └── ErrorBoundary.jsx         # Top-level UI error boundary
│   └── data/
│       ├── actionEngine.js           # Household-aware 3-step action recommendations
│       ├── airQualityEducation.js    # Pollutant glossary & Air Quality 101 (A-F)
│       ├── assistantFallback.js      # Client-side CO/ventilation-safe network fallback advice
│       ├── chatHistory.js            # Conversation persistence helpers
│       ├── dailyProgress.js          # Local-date daily progress reset & dated history
│       ├── forecastHelpers.js        # Forecast parsing & chart data helpers
│       ├── indoorAdvisor.js          # 7-field home assessment & indoor recommendations
│       ├── notifications.js          # Unread/read notification state & localStorage helpers
│       ├── smartChoice.js            # 6-mode transport & 5-activity exercise comparisons
│       ├── storage.js                # Safe localStorage wrappers for restricted/full storage
│       └── tourPositioning.js        # Responsive bounding-rect guided-tour positioning
└── tests/
    ├── actionAndForecast.test.mjs    # Action engine & forecast helper tests
    ├── assistantEngine.test.mjs      # Query normalization & local fallback tests
    ├── assistantFallbackAndStorage.test.mjs # Client fallback CO-safety & storage wrapper tests
    ├── cpcbEngine.test.mjs           # CPCB distance matching, caching & error handling tests
    ├── dailyProgress.test.mjs        # Local-date reset & history preservation tests
    ├── notifications.test.mjs        # Notification unread/read state tests
    ├── rateLimitProxy.test.mjs       # Express trusted proxy & per-IP rate-limit bucket tests
    ├── smartChoice.test.mjs          # Mode selection, distance estimates & exercise guidance tests
    └── tourPositioning.test.mjs      # Guided tour horizontal/vertical & viewport tests
```

---

## 🛠️ Tech Stack

| Layer | Technology | Version / Purpose |
| :--- | :--- | :--- |
| **Frontend** | React, React DOM, Vite | `19.3.1` / `^8.3.6` — Fast SPA dashboard & custom SVG charts |
| **Icons** | Lucide React | `^1.78.0` — Crisp, lightweight UI iconography |
| **Backend** | Node.js, Express | `^5.3.0` — API proxy, rate limiting (`trust proxy: 1`), production static hosting |
| **AI Provider** | OpenRouter | `google/gemini-2.5-flash` default; optional configured fallback |
| **Air Quality Feeds** | Open-Meteo CAMS & `data.gov.in` | Modelled global AQI forecasts + official Indian CPCB station readings |
| **Linting & Tests** | Oxlint, `node:test`, `node:assert` | `oxlint ^1.90.0` + built-in Node test runner (`31/31` tests passing) |
| **Dev Tooling** | Concurrently, Dotenv | `^9.2.5` / `^18.0.10` — Parallel frontend/backend dev & `.env` loading |

---

## 🚀 Local Development

### Prerequisites
- **Node.js** (`^20.19.0` or `>=22.12.0`, required by Vite 8)
- **npm**

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/codingkush/AirWise-AI.git
   cd AirWise-AI
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Add your `OPENROUTER_API_KEY` and `DATA_GOV_IN_API_KEY` to `.env` if you want live LLM coaching and live CPCB station data. *(Without API keys, the dashboard still runs using Open-Meteo forecasts and the local deterministic assistant fallback.)*

4. **Start both frontend and backend in development**
   ```bash
   npm run dev
   ```

<details>
<summary><strong>Available npm Scripts &amp; Environment Variables</strong></summary>

#### npm Scripts (`package.json`)
| Script | Command | Description |
| :--- | :--- | :--- |
| `npm run dev` | `concurrently` Vite + `server.mjs` | Runs frontend dev server and Express backend together |
| `npm run server` | `node server.mjs` | Starts the Express backend (and serves `dist/` in production) |
| `npm run build` | `vite build` | Builds the production bundle into `dist/` |
| `npm run preview` | `vite preview` | Previews the production Vite build locally |
| `npm run lint` | `oxlint` | Runs static lint checks across the codebase |
| `npm test` | `node --test tests` | Runs the Node.js unit/integration test suite |

#### Environment Variables (`.env.example`)
| Variable | Default / Example | Purpose |
| :--- | :--- | :--- |
| `OPENROUTER_API_KEY` | *(required for live AI)* | Server-side API key for OpenRouter |
| `OPENROUTER_MODEL` | `google/gemini-2.5-flash` | Primary LLM model |
| `OPENROUTER_FALLBACK_MODEL` | `google/gemini-2.5-flash-lite` in `.env.example`; unset by server if omitted | Optional secondary model; local fallback is used if it is unset or unsuccessful |
| `OPENROUTER_REFERER` | `http://localhost:5173` | Referer header sent to OpenRouter |
| `DATA_GOV_IN_API_KEY` | *(required for live CPCB)* | Server-side API key for `data.gov.in` CPCB station feed |

</details>

---

## 🔌 Backend API Overview

All external keys stay on the Express server (`server.mjs`).

<details>
<summary><strong>API Endpoints (<code>/api/health</code>, <code>/api/cpcb</code>, <code>/api/assistant</code>)</strong></summary>

| Method & Path | Parameters / Body | Behavior |
| :--- | :--- | :--- |
| `GET /api/health` | — | Returns `{ status, provider, configured, model, fallbackModel, cpcbConfigured }` |
| `GET /api/cpcb` | `?lat=<num>&lon=<num>&city=<str>&country=<str>` | Finds nearest CPCB station within 50 km via `cpcbEngine.mjs` (10-minute cache, in-flight deduplication, 10s timeout; returns `400 INVALID_COORDS` on invalid coordinates) |
| `POST /api/assistant` | `{ message, history, aqi, profile, location, action, preferences, language, householdMember, homeAssessment, dataStatus, decisionChoice, forecast, cpcb, air }` | Enforces `30kb` JSON limit, `1500`-char message cap, and `trust proxy: 1` IP rate limiting; normalizes queries (including Hinglish); calls OpenRouter primary/fallback or local `getLocalAnswer` |

</details>

---

## 🧪 Testing & Quality Checks

The project uses Node's built-in test runner (`node:test` + `node:assert`) and `oxlint` with zero external test framework bloat:

```bash
npm test       # Runs all 9 Node.js test suites in tests/
npm run lint   # Runs oxlint
npm run build  # Verifies production Vite bundle
```

Latest verified suite status:
- **`npm test`:** `31/31` tests passing
- **`npm run lint`:** `0` warnings, `0` errors
- **`npm run build`:** Passing
- **`npm audit`:** `0` vulnerabilities

---

## 🔬 Scientific Honesty & Limitations

AirWise AI is explicitly designed **not** to overstate what consumer environmental tools can measure:

1. **Modelled vs. Measured Data:** Open-Meteo CAMS provides *modelled* grid estimates (`US AQI` & hourly forecasts), whereas CPCB stations via `data.gov.in` provide *measured* ground observations. They are displayed in separate cards and never blended into a fake hybrid score.
2. **No Fabricated Indian NAQI:** AirWise AI does not compute or invent an official Indian National AQI (NAQI) from partial or snapshot pollutant readings.
3. **User-Input Indoor Assessment:** The *Assess my home* summary and tips rely on your 7 answers—not physical indoor air sensors.
4. **Personal Habit Tracking Only:** Daily action plan progress (`0%–100%`) tracks completed personal steps for the current local calendar day, **not** measured reductions in ambient emissions or personal dose.
5. **Illustrative Travel & Exercise Guidance:** Smart Choice transport durations and exposure/exercise notes use illustrative average-speed assumptions and qualitative context—not live traffic routing, tailpipe emission measurements, or clinical thresholds.
6. **Upstream Availability:** Live CPCB and LLM responses depend on `data.gov.in` and OpenRouter uptime; when unavailable, the UI clearly discloses fallback or offline state.

---

## 🔒 Privacy & Security

- **Zero Client-Side Secrets:** `OPENROUTER_API_KEY` and `DATA_GOV_IN_API_KEY` are read only by `server.mjs`.
- **Local-First Persistence:** Household profiles, preferences, and conversation history remain in browser `localStorage` with confirmation-gated reset controls under **Privacy & data**.
- **Opt-In AI Context:** Optional health sensitivity details are only sent to `/api/assistant` when explicitly enabled by the user.
- **Proxy-Safe Rate Limiting:** Express configures `trust proxy: 1` so production deployments (such as Render) rate-limit per real client IP rather than collapsing all users into one shared bucket.

---

## 🗺️ Roadmap & Future Improvements

- Add downloadable/printable household air-action summaries for family sharing.
- Expand regional language packs beyond English and Hindi (`हिंदी`).
- Add optional indoor PM2.5 sensor import when hardware is available, clearly separated from self-reported home assessments.

---

## 📄 Attribution & License

- **Author:** **Kush**
- **Built for:** **PromptWars Virtual Challenge 6**
- **Repository:** [https://github.com/codingkush/AirWise-AI](https://github.com/codingkush/AirWise-AI)
- **Live Deployment:** [https://airwise-ai-r39n.onrender.com](https://airwise-ai-r39n.onrender.com)
- **License:** No `LICENSE` file is currently included in this repository (`package.json` is marked private). All rights reserved by the author unless a license is added later.
