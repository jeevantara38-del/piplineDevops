# PipelineOps — DevOps Pipeline Dashboard

**PipelineOps** is a front-end-only interactive DevOps pipeline dashboard built with **TanStack Start**, **React 19**, **Tailwind CSS v4**, **Recharts**, and **shadcn/ui**. It demonstrates an end-to-end automated CI/CD workflow—from Git commit to containerized deployment and Prometheus/Grafana-style monitoring—in a dark terminal "control room" interface.

> **Sample-data notice:** This application is 100% front-end only. No backend, database, or external auth is connected; all pipeline runs, metrics, logs, and deployments use realistic in-browser sample data (`src/lib/mock-data.ts`) and `localStorage` for checklist/roadmap persistence.

## Quick Start

Requires **Node.js 20+** (for Vite 8 / Rolldown).

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (or the URL printed by Vite). Press **⌘K** / **Ctrl+K** anywhere to jump between pages.

## Pages

| Route          | Page              | Highlights                                                                                                                                        |
| :------------- | :---------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`            | **Overview**      | Clickable pipeline flow diagram, animated failure-loop preview, objectives, scope & deliverables                                                  |
| `/runs`        | **Pipeline runs** | Live simulated push & failing-test runner, elapsed timer, streaming stage logs, search/filter chips, pagination                                   |
| `/runs/$runId` | **Run detail**    | Re-run stage animation, copy SHA, download assembled log, sticky stage rail, failed-run next-steps callout                                        |
| `/deployment`  | **Deployment**    | Production/staging switcher, live health re-check, rollback confirmation modal, CPU/memory sparklines, 30-day uptime bar, linked deploy timeline  |
| `/monitoring`  | **Monitoring**    | 1h/6h/24h range selector, 5 live metric charts (incl. Memory %), pause/resume, live log stream, `aria-live` alert banner & flashing chart borders |
| `/stack`       | **Tech stack**    | Per-stage pipeline tool strip, sortable comparison table with detail view, copyable repository tree                                               |
| `/roadmap`     | **Roadmap**       | Current-week highlight, overall gate progress bar, animated weekly bars, persistent checkable 8-step build plan                                   |
| `/report`      | **Report & demo** | Circular progress ring, persistent submission checklist, Markdown copy, print-friendly report view                                                |

## Other Commands

```bash
npm run build      # Production build
npm run preview    # Preview production build locally
npm test           # Run Vitest unit & routing tests
npm run lint       # Run ESLint across the project
npm run format     # Format code with Prettier
```

## Notes

- **Light "day mode" toggle**: Skipped intentionally to preserve the dark terminal control-room theme.
- **Social preview (`og:image`)**: Skipped for this local source archive since no public hosted origin is configured.
