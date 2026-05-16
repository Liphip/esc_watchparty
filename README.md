# 🎤 ESC Watchparty Scoreboard

A locally hosted web app for Eurovision Song Contest watchparties. Guests join by QR code, enter only a display name, rate each act after it performs, and submit a final Top 10 ranking. The host receives ESC-style results, meme/drinking-category analysis, and an aftershow dashboard.

## Features

- **QR code join** — guests scan and enter only a display name, no accounts needed
- **Admin-controlled act flow** — host opens/locks voting after each performance
- **Post-song rating form** — 5 serious & fun categories (Song, Vocals, Staging, ESC Factor, Meme Potential)
- **Meme/drinking trigger checkboxes** — mark fun staging moments after each act
- **Final Top 10 voting** — ESC-style points (12, 10, 8, 7, 6, 5, 4, 3, 2, 1)
- **Party results dashboard** — leaderboard, per-act stats, polarization, awards
- **Funny awards** — harshest voter, most chaotic act, robbed act, most meme-worthy, and more
- **Fully local** — runs on your LAN, no cloud services or accounts required

## Quick Start (Docker Compose)

```bash
docker compose up --build
```

- **Frontend**: http://localhost (port 80)
- **Backend API**: http://localhost:8000

## Development

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend dev server proxies `/api` requests to `http://localhost:8000`.

## Static Configuration

Edit `backend/app/watchparty-config.json` to predefine the acts copied into each new room and the meme/drinking triggers shown in the rating form.

- `acts` entries support `country`, `artist`, `title`, and `running_order`
- `triggers` entries support `id`, `label`, and optional `emoji`
- The backend exposes the active config at `/api/config`
- To use another config file, set `WATCHPARTY_CONFIG_PATH` for the backend process

## Tech Stack

- **Frontend**: React 18 + Vite 5 + React Router 6
- **Backend**: FastAPI + SQLAlchemy + SQLite
- **Deployment**: Docker Compose (nginx + uvicorn)

## Usage Flow

1. **Host** opens the app, clicks "Create Room", sees a QR code
2. **Guests** scan the QR code and enter their display name
3. **Host** adds acts (country, artist, title, running order)
4. For each act: host sets it as current → song plays → host opens voting → guests rate → host locks voting
5. After all acts: host opens Final Top 10 → guests rank their favorites
6. **Host** reveals the party results dashboard with ESC-style leaderboard and awards
