export type Status = "success" | "failed" | "running" | "queued";
export const STAGES = [
  "Install",
  "Lint",
  "Unit tests",
  "Build image",
  "Push image",
  "Deploy",
  "Smoke test",
] as const;

export interface Run {
  id: string;
  sha: string;
  message: string;
  branch: string;
  author: string;
  status: Status;
  duration: string;
  when: string;
  failedAt?: number;
  prNumber?: number;
  trigger?: "push" | "pull_request" | "manual";
  stageDurations?: number[];
}

export const runs: Run[] = [
  {
    id: "128",
    sha: "a3f9c21",
    message: "feat: add /health endpoint",
    branch: "main",
    author: "jeevan",
    status: "success",
    duration: "2m 41s",
    when: "12 min ago",
    prNumber: 42,
    trigger: "push",
    stageDurations: [18, 9, 24, 52, 21, 29, 8],
  },
  {
    id: "127",
    sha: "9be1d04",
    message: "test: break price calc on purpose",
    branch: "demo/fail",
    author: "jeevan",
    status: "failed",
    duration: "1m 02s",
    when: "1 h ago",
    failedAt: 2,
    prNumber: 41,
    trigger: "pull_request",
    stageDurations: [17, 8, 37],
  },
  {
    id: "126",
    sha: "51ac7e8",
    message: "chore: tag images with commit SHA",
    branch: "main",
    author: "priya",
    status: "success",
    duration: "2m 37s",
    when: "3 h ago",
    prNumber: 40,
    trigger: "push",
    stageDurations: [16, 10, 22, 49, 23, 28, 9],
  },
  {
    id: "125",
    sha: "e07d2b3",
    message: "ci: add lint step",
    branch: "feature/lint",
    author: "arun",
    status: "success",
    duration: "1m 55s",
    when: "yesterday",
    prNumber: 39,
    trigger: "pull_request",
    stageDurations: [15, 11, 21, 38, 14, 10, 6],
  },
  {
    id: "124",
    sha: "c4d8f90",
    message: "fix: Dockerfile port mismatch",
    branch: "main",
    author: "jeevan",
    status: "failed",
    duration: "2m 10s",
    when: "yesterday",
    failedAt: 6,
    prNumber: 38,
    trigger: "push",
    stageDurations: [18, 8, 22, 42, 18, 16, 6],
  },
  {
    id: "123",
    sha: "7a12f6e",
    message: "feat: wire Prometheus /metrics exporter",
    branch: "main",
    author: "priya",
    status: "success",
    duration: "2m 28s",
    when: "2 days ago",
    prNumber: 37,
    trigger: "push",
    stageDurations: [16, 9, 21, 47, 19, 27, 9],
  },
];

// Runtime registry so newly simulated runs resolve on /runs/$runId
const dynamicRuns: Run[] = [];

export function registerDynamicRun(run: Run) {
  const exists = dynamicRuns.some((r) => r.id === run.id);
  if (!exists) dynamicRuns.unshift(run);
}

export function getAllRuns(): Run[] {
  return [...dynamicRuns, ...runs];
}

export function findRunById(id: string): Run | undefined {
  return dynamicRuns.find((r) => r.id === id) ?? runs.find((r) => r.id === id);
}

export function isAlertFiring(errorRate: number): boolean {
  return errorRate > 5;
}

export function stageLogs(stage: string, failed: boolean): string[] {
  const ok: Record<string, string[]> = {
    Install: ["$ npm ci", "added 214 packages in 6s"],
    Lint: ["$ npm run lint", "✔ 0 problems"],
    "Unit tests": ["$ npm test", "PASS tests/app.test.js", "Tests: 12 passed, 12 total"],
    "Build image": ["$ docker build -t app:$SHA .", "Successfully built 4f1e2c"],
    "Push image": ["$ docker push jeevan/app:$SHA", "pushed: digest sha256:91ab…"],
    Deploy: ["Triggering Render deploy hook…", "Service restarted with new image"],
    "Smoke test": ["$ curl -f https://app.onrender.com/health", '{"status":"ok"}'],
  };
  const bad: Record<string, string[]> = {
    "Unit tests": [
      "$ npm test",
      "FAIL tests/price.test.js",
      "  expected 120, received 100",
      "Tests: 1 failed, 11 passed",
    ],
    "Smoke test": [
      "$ curl -f https://app.onrender.com/health",
      "curl: (22) 502 Bad Gateway",
      "Rolling back to previous image",
    ],
  };
  return (failed ? bad[stage] : ok[stage]) ?? ["error: step failed"];
}

export interface DeployEntry {
  tag: string;
  when: string;
  status: Status;
  by: string;
  runId: string;
  env: "production" | "staging";
}

export const deploys: DeployEntry[] = [
  {
    tag: "a3f9c21",
    when: "12 min ago",
    status: "success",
    by: "run #128",
    runId: "128",
    env: "production",
  },
  {
    tag: "51ac7e8",
    when: "3 h ago",
    status: "success",
    by: "run #126",
    runId: "126",
    env: "production",
  },
  {
    tag: "c4d8f90",
    when: "yesterday",
    status: "failed",
    by: "run #124 (rolled back)",
    runId: "124",
    env: "production",
  },
  {
    tag: "7a12f6e",
    when: "2 days ago",
    status: "success",
    by: "run #123",
    runId: "123",
    env: "production",
  },
];

export interface EnvInfo {
  id: "production" | "staging";
  label: string;
  provider: string;
  version: string;
  previousVersion: string;
  uptime: string;
  lastDeploy: string;
  url: string;
  cpu: number[];
  mem: number[];
  uptimeDays: Array<{ day: number; ok: boolean; pct: string }>;
}

export const environments: Record<"production" | "staging", EnvInfo> = {
  production: {
    id: "production",
    label: "Render · production",
    provider: "Render",
    version: "a3f9c21",
    previousVersion: "51ac7e8",
    uptime: "99.94%",
    lastDeploy: "12 min ago",
    url: "https://app.onrender.com",
    cpu: [26, 31, 29, 34, 32, 38, 35, 30, 28, 33, 31, 29],
    mem: [48, 49, 51, 50, 52, 54, 53, 52, 51, 52, 50, 51],
    uptimeDays: Array.from({ length: 30 }, (_, i) => ({
      day: 30 - i,
      ok: i !== 18,
      pct: i === 18 ? "98.20%" : "100.0%",
    })),
  },
  staging: {
    id: "staging",
    label: "Render · staging",
    provider: "Render",
    version: "e07d2b3",
    previousVersion: "51ac7e8",
    uptime: "99.40%",
    lastDeploy: "42 min ago",
    url: "https://staging-app.onrender.com",
    cpu: [14, 18, 22, 19, 16, 25, 21, 17, 15, 19, 18, 16],
    mem: [34, 35, 36, 35, 38, 37, 36, 35, 34, 36, 35, 35],
    uptimeDays: Array.from({ length: 30 }, (_, i) => ({
      day: 30 - i,
      ok: i !== 6 && i !== 22,
      pct: i === 6 || i === 22 ? "96.50%" : "100.0%",
    })),
  },
};

export const stack = [
  [
    "Application",
    "Node.js/Express or Python/Flask",
    "Any language you already know",
    "Small, quick to test and containerize",
  ],
  ["Version control", "GitHub", "GitLab", "Free, familiar, pairs with Actions"],
  ["CI/CD", "GitHub Actions", "GitLab CI or Jenkins", "Config lives in the repo, no server to run"],
  ["Containerization", "Docker + Docker Hub", "—", "Industry default, huge documentation"],
  [
    "Deployment target",
    "Render or Railway (PaaS)",
    "Local Minikube/Kubernetes",
    "PaaS deploys in minutes; k8s shows more depth",
  ],
  [
    "Monitoring",
    "Prometheus + Grafana",
    "Health endpoint + Grafana Cloud",
    "Metrics, dashboards and alerting",
  ],
];

export const repoTree = `my-devops-project/
├─ .github/
│  └─ workflows/
│     └─ ci-cd.yml        # build, test, image push, deploy
├─ app/
│  ├─ src/                # application code
│  └─ tests/              # unit tests
├─ monitoring/
│  ├─ prometheus.yml
│  └─ grafana/dashboards/
├─ Dockerfile
├─ docker-compose.yml     # app + Prometheus + Grafana
├─ .gitignore
└─ README.md`;
