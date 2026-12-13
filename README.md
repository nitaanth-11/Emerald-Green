# Emerald Green Environment Trust — React + Python FastAPI Website

## Overview
- **Frontend:** React 19 + Vite + React Router (`frontend/`), built to `frontend/dist/` and served directly by `server.py`.
- **Full-Screen Uncompacted Forest Theme:** Sunlit forest canopy road background (`bg-forest.jpg`), luminous transparent logo (`logo.png`), crisp glass-forest cards, clear-cut section bifurcations, and extreme-left animated subheadings.
- **Scroll-Triggered Wildlife & Nature Animations:**
  - **About Us:** Trees growing around the heading & section.
  - **Blog:** Emerald-gold snake wrapping across the Blog section.
  - **Mission & Vision:** Small Bengal tiger walking towards Mission & Vision.
  - **Location:** Saplings growing dynamically as the user scrolls.
- **Multi-Page Navigation:** Clicking any section's subheading button opens its dedicated page (`/about`, `/blog`, `/blog/:id`, `/mission-vision`, `/work`, `/location`), while Home (`/`) supports smooth scrolling across all sections.
- **Python Backend (`server.py` + `drive_sync.py`):**
  - FastAPI backend with live Google Drive sync (`/api/articles`) and instant Server-Sent Events (`/api/articles/stream`) so newly uploaded articles reflect immediately.

## Running Locally
1. Build React frontend (already built in `frontend/dist/`):
   ```bash
   cd frontend
   npm install
   npm run build
   ```
2. Start the Python backend (serves both the React website and `/api/*`):
   ```bash
   python server.py
   ```
   Open **http://localhost:8000** in your browser.

## Live Google Drive Sync Setup
To pull live articles, PDFs, and Google Sheets from folder `1id547FTD7hEQrRtxNWsNoKK-8jEWHjnz`:
- **Option 1 (Fastest):** Share the Drive folder as **Anyone with the link → Viewer**.
- **Option 2 (Private folder):** Place a Google Service Account key named `service_account.json` in this directory and share the Drive folder with its `client_email`.
