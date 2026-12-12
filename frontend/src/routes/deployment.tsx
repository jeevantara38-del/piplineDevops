import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { RefreshCw, RotateCcw, Server, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageHeader, Panel, StatusBadge, meta } from "@/components/ui-bits";
import { deploys as initialDeploys, environments, type DeployEntry } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/deployment")({
  head: () => meta("Deployment", "Current deployed version, health check and deploy history."),
  component: Deployment,
});

function Deployment() {
  const [envKey, setEnvKey] = useState<"production" | "staging">("production");
  const [envVersions, setEnvVersions] = useState({
    production: environments.production.version,
    staging: environments.staging.version,
  });
  const [history, setHistory] = useState<DeployEntry[]>(initialDeploys);
  const [checking, setChecking] = useState(false);
  const [latency, setLatency] = useState(84);
  const [checkedAt, setCheckedAt] = useState("just now");
  const [rollingBack, setRollingBack] = useState(false);

  const env = environments[envKey];
  const currentVersion = envVersions[envKey];

  function handleRecheck() {
    setChecking(true);
    setTimeout(() => {
      const nextLatency = Math.floor(42 + Math.random() * 75);
      setLatency(nextLatency);
      setCheckedAt(new Date().toLocaleTimeString([], { hour12: false }));
      setChecking(false);
      toast.success(`Health check 200 OK (${nextLatency} ms)`);
    }, 550);
  }

  function handleRollback() {
    setRollingBack(true);
    toast.info(`Rolling back ${envKey} to ${env.previousVersion}…`);
    setTimeout(() => {
      setEnvVersions((prev) => ({ ...prev, [envKey]: env.previousVersion }));
      setHistory((prev) => [
        {
          tag: env.previousVersion,
          when: "just now",
          status: "success",
          by: `rollback on ${envKey} (from ${currentVersion})`,
          runId: "126",
          env: envKey,
        },
        ...prev,
      ]);
      setRollingBack(false);
      toast.success(`Rolled back ${envKey} to image ${env.previousVersion}`);
    }, 1100);
  }

  const cpuData = env.cpu.map((v, i) => ({ i, v }));
  const memData = env.mem.map((v, i) => ({ i, v }));

  return (
    <>
      <PageHeader kicker="CD" title="Deployment">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>Each passing build ships an image tagged with its commit SHA.</span>
          <div
            className="inline-flex rounded-sm border border-border bg-card p-1"
            role="tablist"
            aria-label="Environment"
          >
            {(["production", "staging"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={envKey === k}
                onClick={() => {
                  setEnvKey(k);
                  toast.info(`Switched view to ${k}`);
                }}
                className={cn(
                  "rounded-sm px-3 py-1 font-mono text-xs capitalize transition-colors",
                  envKey === k
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </PageHeader>

      {rollingBack && (
        <div className="mb-6 flex items-center gap-2 rounded-sm border border-warning/50 bg-warning/10 p-3 font-mono text-xs text-warning">
          <RotateCcw className="size-4 animate-spin" />
          Pulling previous image jeevan/app:{env.previousVersion} and restarting {envKey}…
        </div>
      )}

      <div className="stagger mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Image", `jeevan/app:${currentVersion}`],
          ["Environment", env.label],
          ["Uptime (30d)", env.uptime],
          ["Last deploy", env.lastDeploy],
        ].map(([k, v]) => (
          <Panel key={k}>
            <p className="font-mono text-xs text-muted-foreground">{k}</p>
            <p className="mt-1 truncate font-mono text-lg">{v}</p>
          </Panel>
        ))}
      </div>

      {/* Live health check + Rollback */}
      <Panel title="Health check & release control" className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 break-all font-mono text-xs text-muted-foreground">
            <Server className="size-3.5 shrink-0 text-primary" />
            {env.url}/health · checked {checkedAt}
          </span>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={handleRecheck} disabled={checking}>
              <RefreshCw className={cn("size-3.5", checking && "animate-spin")} />
              {checking ? "Checking…" : "Re-check"}
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="destructive" disabled={rollingBack}>
                  <RotateCcw className="size-3.5" />
                  Roll back to previous image
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Roll back {envKey} deployment?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will switch <span className="font-mono text-foreground">{envKey}</span>{" "}
                    from <span className="font-mono text-foreground">{currentVersion}</span> back to{" "}
                    <span className="font-mono text-primary">{env.previousVersion}</span> (sample
                    simulation).
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleRollback}>Confirm rollback</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <pre
          className={cn(
            "overflow-x-auto rounded-sm bg-background p-3 font-mono text-xs text-muted-foreground transition-opacity",
            checking && "opacity-50",
          )}
        >{`GET ${env.url}/health
200 OK · ${latency} ms
{ "status": "ok", "env": "${envKey}", "version": "${currentVersion}" }`}</pre>
      </Panel>

      {/* CPU/Memory Sparklines + 30-day Uptime Bar */}
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Panel title="Resource sparklines (CPU & Memory)">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 font-mono text-xs text-muted-foreground">
                CPU · <span className="text-foreground">{env.cpu[env.cpu.length - 1]}%</span>
              </p>
              <div className="h-20">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={cpuData}>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke="var(--chart-2)"
                      fill="var(--chart-2)"
                      fillOpacity={0.2}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <p className="mb-1 font-mono text-xs text-muted-foreground">
                Memory · <span className="text-foreground">{env.mem[env.mem.length - 1]}%</span>
              </p>
              <div className="h-20">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={memData}>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke="var(--primary)"
                      fill="var(--primary)"
                      fillOpacity={0.2}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </Panel>

        <Panel title="30-day uptime bar">
          <div className="mb-2 flex items-center justify-between font-mono text-xs text-muted-foreground">
            <span>30 days ago</span>
            <span className="flex items-center gap-1 text-success">
              <CheckCircle2 className="size-3.5" />
              {env.uptime}
            </span>
            <span>Today</span>
          </div>
          <div
            className="flex h-12 items-end gap-1"
            role="img"
            aria-label={`30 day uptime bar showing ${env.uptime}`}
          >
            {env.uptimeDays.map((d) => (
              <div
                key={d.day}
                title={`-${d.day}d: ${d.pct}`}
                className={cn(
                  "flex-1 rounded-[2px] transition-transform hover:scale-y-110",
                  d.ok
                    ? "h-full bg-success/75 hover:bg-success"
                    : "h-3/4 bg-destructive/85 hover:bg-destructive",
                )}
              />
            ))}
          </div>
        </Panel>
      </div>

      {/* Deploy history timeline */}
      <Panel title="Deploy history">
        <ol className="relative ml-2 space-y-4 border-l border-border pl-6">
          {history.map((d, idx) => (
            <li
              key={`${d.tag}-${idx}`}
              className="relative flex flex-wrap items-center justify-between gap-3"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -left-[31px] top-1.5 size-3 rounded-full border-2 border-background",
                  d.status === "success" ? "bg-success" : "bg-destructive",
                  idx === 0 && "animate-pulse shadow-[0_0_10px_var(--primary)]",
                )}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-sm">
                  <span>{d.tag}</span>
                  <Link
                    to="/runs/$runId"
                    params={{ runId: d.runId }}
                    className="text-xs text-primary hover:underline"
                  >
                    deployed by run #{d.runId} →
                  </Link>
                </div>
                <p className="text-xs text-muted-foreground">
                  {d.by} · {d.when}
                </p>
              </div>
              <StatusBadge status={d.status} />
            </li>
          ))}
        </ol>
      </Panel>
    </>
  );
}
