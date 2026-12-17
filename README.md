# TravelAI Platform ✈️🌍

> **AI-Powered Travel Planning and Decision-Support Web Application**  
> Final-Year Project Monorepo

[![CI](https://github.com/JurakulovJ/Individual-Project/actions/workflows/ci.yml/badge.svg)](https://github.com/JurakulovJ/Individual-Project/actions/workflows/ci.yml)

---

## 🏛 Project Architecture

TravelAI is designed with a modern decoupled monorepo architecture:
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Axios, React Router DOM
- **Backend**: Python 3.10+ (tested on Python 3.13), FastAPI (REST API), SQLAlchemy (ORM), Pydantic v2 (Data Validation), Uvicorn (ASGI)
- **AI Engine**: Google GenAI (`google-genai`) & OpenAI SDK for natural language constraint extraction and dynamic itinerary synthesis
- **Official Provider Integration Layer (`backend/app/adapters/`)**:
  - **Hotels**: `BookingDemandAdapter` (Booking.com Demand API v3.1), `AgodaAdapter` (Agoda Affiliate Lite API), `TripComAdapter` (Trip.com Partner API skeleton + official search redirect), `TripadvisorContentAdapter` (Tripadvisor Content API v1 — content-only: description, photos, rating, reviews; no prices)
  - **Flights**: `LufthansaGroupAdapter` (Lufthansa Group Open API OAuth2 + schedules/status/seatmaps/reference data), `TurkishAirlinesNDCAdapter` (skeleton), `TransaviaAdapter` (skeleton)
  - **Mock Mode (`MockAdapter`)**: Works out-of-the-box (`"source": "mock"`) without external keys and automatically switches per-provider when keys are added to `backend/.env`
  - **Deprecated**: `AmadeusAdapter` is marked `@deprecated` (Amadeus Self-Service shuts down on **17.07.2026**) and disabled by default. See [`docs/PROVIDERS.md`](docs/PROVIDERS.md) for full details.

---

## 📂 Monorepo Structure

```text
travelai-platform/
├── .gitignore
├── .env.example              # Sample environment configuration
├── README.md                 # Complete project guide & run instructions
├── docs/                     # Architectural documents & UI/data contracts
│   ├── ARCHITECTURE.md
│   ├── PROVIDERS.md          # Official Hotel & Airline API Providers Guide
│   └── UI_DATA_CONTRACT.md
├── backend/                  # FastAPI Application
│   ├── .env                  # Backend environment settings
│   ├── requirements.txt      # Python dependencies
│   ├── run.py                # Server runner script (Uvicorn)
│   ├── app/
│   │   ├── main.py           # FastAPI app entry point, CORS & routing
│   │   ├── core/             # App settings, environment & security
│   │   ├── models/           # SQLAlchemy models
│   │   ├── schemas/          # Pydantic validation schemas
│   │   ├── adapters/         # Mock, Amadeus, and Google Places adapters
│   │   ├── services/         # AI extraction, ranking, itinerary engines
│   │   ├── api/v1/           # REST endpoints (/health, itineraries, etc.)
│   │   └── data/             # Offline JSON mock data
│   └── tests/                # Automated pytest suite
└── frontend/                 # React 18 + Vite + Tailwind CSS Application
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx          # React DOM root
        ├── App.jsx           # Main interactive dashboard & status view
        ├── index.css         # Global styling & Tailwind directives
        ├── components/       # Reusable UI cards, buttons, badges
        ├── layouts/          # Responsive navigation & split-pane layouts
        ├── pages/            # Views (Planner, Itinerary, Saved Trips)
        └── services/         # Axios API client connection
```

---

## 📋 Prerequisites

Before running the application, make sure you have the following installed on your system:

| Tool | Minimum Version | Check Command |
|---|---|---|
| **Python** | `3.10+` (3.13 recommended) | `python --version` |
| **Node.js** | `18.0+` | `node -v` |
| **npm** | `9.0+` | `npm -v` |

---

## 🚀 Step-by-Step Guide: How to Run the Project

### 🐳 Run with Docker (any OS)

The quickest way to run everything. Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API docs: http://localhost:8000/docs

The backend reads `backend/.env` if it exists; without it, the app runs in mock mode. Stop with `docker compose down`.

### ⚡ One-Click Full-Stack Launch (Windows)

You can launch both the Backend and Frontend with a single command or by double-clicking:

- **Using Batch Launcher (CMD / Explorer)**:
  ```cmd
  run.bat all
  ```
  *(or just double-click `run.bat` for an interactive menu)*

- **Using PowerShell**:
  ```powershell
  .\run.ps1 -Command all
  ```

- **Run Automated Tests**:
  ```cmd
  run.bat test
  ```

---

### Manual Launch: Start Services Individually

To run each service manually in separate terminal windows:

---

### Step 1: Start the Backend (Terminal 1)

1. **Open a terminal** and navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. **Create a Python Virtual Environment** (if not already created):
   ```bash
   python -m venv venv
   ```

3. **Activate the Virtual Environment**:
   - **Windows (PowerShell)**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
     > *Note:* If PowerShell throws an execution policy error, run:  
     > `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` then rerun the activate command.
   - **Windows (Command Prompt / CMD)**:
     ```cmd
     .\venv\Scripts\activate.bat
     ```
   - **macOS / Linux**:
     ```bash
     source venv/bin/activate
     ```

4. **Install Python Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

5. **Start the FastAPI Server**:
   ```bash
   python run.py
   ```
   *Alternative:*
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

6. **Verify Backend is Running**:
   - Open your browser or API client:
     - 🩺 **Health Check**: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health) (Expected: `{"status":"ok","mock_mode":true}`)
     - 📖 **Interactive Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
     - 📑 **ReDoc Documentation**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

### Step 2: Start the Frontend (Terminal 2)

1. **Open a second terminal window** and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. **Install Node Dependencies** (first time only):
   ```bash
   npm install
   ```

3. **Start the Vite Development Server**:
   ```bash
   npm run dev
   ```

4. **Access the Web App**:
   - Open your browser at:
     - 🌐 **Web Interface**: [http://localhost:5173](http://localhost:5173)
   - The frontend will automatically connect to `http://localhost:8000` and display live system telemetry and health status.

---

## ⚙️ Environment Configuration

Both services work out of the box with default mock data (`USE_MOCK_PROVIDERS=true`), meaning **no external API keys are required for local development and testing**.

### 🏨 Real hotels and photos (SerpApi)

Without API keys, hotel search shows a **generated demo catalog**: invented hotels with illustrative stock photos, marked "Демо-данные" in the UI. For real hotels with their real photos, ratings and partner prices:

1. Create a free account at [serpapi.com](https://serpapi.com) and copy your API key.
2. Add it to `backend/.env`: `SERPAPI_API_KEY=your_key`
3. Restart the backend.

Each new search uses one SerpApi credit. Results are cached for 6 hours (`SERPAPI_CACHE_TTL_SECONDS`), so repeated searches are free. If the key is missing, invalid or out of credits, the app falls back to the demo catalog and reports the problem in the response's `errors` field.

To customize API credentials, copy `.env.example` to `backend/.env`:

```bash
# In the project root or backend folder
cp .env.example backend/.env
```

Key variables in `backend/.env`:

```ini
APP_ENV=development
USE_MOCK_PROVIDERS=true           # Set to 'false' when enabling live provider keys below
DATABASE_URL=sqlite:///./travelai.db

# Official Hotel APIs (Optional — each provider activates automatically when keys are set)
BOOKING_DEMAND_API_TOKEN=
BOOKING_AFFILIATE_ID=
AGODA_SITE_ID=
AGODA_API_KEY=
TRIPCOM_ALLIANCE_ID=
TRIPCOM_SID=
TRIPCOM_API_KEY=

# Tripadvisor Content API v1 (Content only: description, photos, rating, reviews — no prices)
TRIPADVISOR_API_KEY=
TRIPADVISOR_DAILY_QUOTA=160

# Official Airline APIs
LUFTHANSA_CLIENT_ID=
LUFTHANSA_CLIENT_SECRET=
LUFTHANSA_PARTNER_ID=
TURKISH_AIRLINES_API_KEY=
TURKISH_AIRLINES_API_SECRET=
TRANSAVIA_API_KEY=

# AI Engine (Optional for live generation)
GEMINI_API_KEY=
LLM_API_KEY=

# Deprecated (Amadeus Self-Service shuts down 2026-07-17 — disabled by default)
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=

# Network & CORS
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

For full documentation on each official provider, rate limits, quotas, and where to obtain partner keys, see **[`docs/PROVIDERS.md`](docs/PROVIDERS.md)**.

---

## 🧪 Running Automated Tests

Run backend unit and integration tests using `pytest`:

```bash
cd backend

# Ensure your venv is active
pytest
```

To run with verbose output and coverage:
```bash
pytest -v
```

---

## 🧹 Code Quality & CI

Every push and pull request to `main` or `develop` runs the [CI workflow](.github/workflows/ci.yml) on GitHub Actions: linting, formatting checks, backend tests, the frontend build and the Docker image builds. Run the same checks locally before pushing:

**Backend** (from `backend/`, with the venv active):
```bash
pip install -r requirements-dev.txt
ruff check .          # lint (add --fix to auto-fix)
ruff format .         # format code
pytest -q             # tests
```

**Frontend** (from `frontend/`):
```bash
npm run lint          # ESLint
npm run format        # Prettier
npm run build         # production build
```

---

## 🌿 Branching Workflow

- `main`: stable code only. Changes arrive through pull requests.
- `develop`: integration branch for finished features.
- `feature/<name>`, `fix/<name>`, `chore/<name>`: one branch per task, created from `develop` and merged back through a pull request.

---

## 🛠️ Troubleshooting & FAQ

<details>
<summary><b>1. PowerShell says: "cannot be loaded because running scripts is disabled on this system"</b></summary>

Windows restricts script execution by default. In PowerShell, allow script execution for the current session:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```
</details>

<details>
<summary><b>2. Port 8000 or 5173 is already in use</b></summary>

- Check which process is occupying port `8000`:
  - **Windows (PowerShell)**:
    ```powershell
    Get-NetTCPConnection -LocalPort 8000 | Select-Object LocalPort, State, OwningProcess
    ```
  - **macOS / Linux**:
    ```bash
    lsof -i :8000
    ```
- Terminate the conflicting process or change the port in `backend/run.py` and `vite.config.js`.
</details>

<details>
<summary><b>3. Frontend shows "Could not connect to FastAPI server"</b></summary>

- Ensure Terminal 1 is still running `python run.py`.
- Test if backend responds directly in the browser: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health).
- Verify CORS origins in `backend/.env` match `http://localhost:5173`.
</details>

---

## 📄 License & Attribution

Developed as an academic final-year individual project. All rights reserved.
