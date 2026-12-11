# PipelineOps Full-Stack DevOps Mini-Project

Complete monorepo combining your **PipelineOps React/TanStack dashboard (`frontend/`)** with all 7 DevOps tools from your project plan:
- **Python/Flask** (`backend/app.py`) — `/health`, `/api/runs`, `/api/items`, `/api/error`, `/metrics`
- **GitHub + GitHub Actions** (`.github/workflows/ci-cd.yml`) — backend & frontend CI, Docker Hub push, Render deploy + smoke test
- **Docker + Docker Hub** (`Dockerfile`, `docker-compose.yml`) — multi-stage build + local stack
- **Render** (`render.yaml`) — 1-click Docker Blueprint deployment
- **Prometheus + Grafana** (`monitoring/`) — scrape config, `ServiceDown` & `HighErrorRate` alerts, auto-provisioned dashboard

## 1. Run Locally with Docker Compose

```bash
docker compose up --build
```

- **App + API**: http://localhost:5000 (`/health`, `/metrics`, `/api/items`, `/api/error`)
- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3000 (`admin` / `admin`)

## 2. Deploy Live on Render (Get Your Live URL)

1. Push this folder to a new GitHub repository.
2. Go to **https://dashboard.render.com** → **New +** → **Blueprint** → select your GitHub repo.
3. Render automatically reads `render.yaml` + `Dockerfile`, builds your container, and gives you your live `https://<your-service>.onrender.com` URL.
4. In Render → Service **Settings** → copy the **Deploy Hook URL**.
5. In GitHub → **Settings → Secrets and variables → Actions**, add:
   - `DOCKERHUB_USERNAME`
   - `DOCKERHUB_TOKEN`
   - `RENDER_DEPLOY_HOOK_URL`
   - `RENDER_APP_URL` (your live Render URL)
