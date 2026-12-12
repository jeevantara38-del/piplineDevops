import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Legend,
} from "recharts";
import { Zap, RotateCcw, BellRing, Pause, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, StatusBadge, meta } from "@/components/ui-bits";
import { isAlertFiring } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/monitoring")({
  head: () => meta("Monitoring", "Live metrics, dashboards and alert rules."),
  component: Monitoring,
});

type RangeKey = "1h" | "6h" | "24h";
type Point = {
  t: number;
  label: string;
  rps: number;
  err: number;
  lat: number;
  cpu: number;
  mem: number;
};

const RANGE_POINTS: Record<RangeKey, number> = { "1h": 20, "6h": 30, "24h": 40 };

function makeLabel(idx: number, total: number, range: RangeKey) {
  if (idx === total - 1) return "now";
  const stepMin = range === "1h" ? 3 : range === "6h" ? 12 : 36;
  return `-${(total - 1 - idx) * stepMin}m`;
}

function seed(range: RangeKey): Point[] {
  const n = RANGE_POINTS[range];
  return Array.from({ length: n }, (_, i) => ({
    t: i,
    label: makeLabel(i, n, range),
    rps: 40 + (i % 5) * 3,
    err: 0.8,
    lat: 90 + (i % 4) * 6,
    cpu: 30 + (i % 6) * 2,
    mem: 48 + (i % 5) * 2,
  }));
}

function formatLog(broken: boolean) {
  const ts = new Date().toLocaleTimeString([], { hour12: false });
  if (broken) {
    return `${ts} ERROR GET /api/checkout 502 Bad Gateway · upstream timeout (742ms)`;
  }
  const routes = ["/health", "/api/items", "/", "/metrics"];
  const path = routes[Math.floor(Math.random() * routes.length)];
  const ms = Math.floor(14 + Math.random() * 48);
  return `${ts} INFO  GET ${path} 200 OK · ${ms}ms`;
}

function Monitoring() {
  const [range, setRange] = useState<RangeKey>("1h");
  const [data, setData] = useState<Point[]>(() => seed("1h"));
  const [broken, setBroken] = useState(false);
  const [paused, setPaused] = useState(false);
  const [alertTick, setAlertTick] = useState<number | null>(null);
  const [logs, setLogs] = useState<string[]>(() => [
    "15:40:01 INFO  Prometheus scrape job=devops-app target=app:5000 status=UP",
    "15:40:06 INFO  GET /health 200 OK · 19ms",
    "15:40:11 INFO  GET /api/items 200 OK · 24ms",
  ]);

  useEffect(() => {
    setData(seed(range));
    setAlertTick(null);
  }, [range]);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setData((prev) => {
        const last = prev[prev.length - 1];
        const t = (last?.t ?? 0) + 1;
        const r = Math.random();
        const p: Point = broken
          ? {
              t,
              label: "now",
              rps: 10 + r * 8,
              err: 18 + r * 10,
              lat: 600 + r * 300,
              cpu: 85 + r * 10,
              mem: 82 + r * 12,
            }
          : {
              t,
              label: "now",
              rps: 38 + r * 14,
              err: 0.4 + r * 1.2,
              lat: 80 + r * 40,
              cpu: 25 + r * 15,
              mem: 46 + r * 8,
            };
        if (broken && alertTick === null) setAlertTick(t);
        const sliced = prev.slice(1).map((pt, idx, arr) => ({
          ...pt,
          label: makeLabel(idx, arr.length + 1, range),
        }));
        return [...sliced, p];
      });
      setLogs((prev) => [...prev.slice(-19), formatLog(broken)]);
    }, 1000);
    return () => clearInterval(id);
  }, [broken, paused, range, alertTick]);

  const latest = data[data.length - 1];
  const errNow = latest?.err ?? 0;
  const firing = isAlertFiring(errNow);

  const charts = [
    { key: "rps", title: "Requests / s", unit: "req/s", color: "var(--primary)", offends: false },
    { key: "err", title: "Error rate %", unit: "%", color: "var(--destructive)", offends: firing },
    { key: "lat", title: "Latency p95 (ms)", unit: "ms", color: "var(--warning)", offends: firing },
    { key: "cpu", title: "CPU %", unit: "%", color: "var(--chart-2)", offends: broken },
    { key: "mem", title: "Memory %", unit: "%", color: "var(--chart-5)", offends: broken },
  ] as const;

  function toggleBreak() {
    if (broken) {
      setBroken(false);
      setAlertTick(null);
      toast.success("Service recovered — metrics returning to baseline");
    } else {
      setBroken(true);
      toast.error("Service degraded — HighErrorRate alert will fire");
    }
  }

  return (
    <>
      <PageHeader kicker="Prometheus + Grafana" title="Monitoring">
        Live sample metrics. Break the service to watch an alert fire.
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {broken ? (
            <Button variant="outline" onClick={toggleBreak}>
              <RotateCcw />
              Recover service
            </Button>
          ) : (
            <Button variant="destructive" onClick={toggleBreak}>
              <Zap />
              Break it
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              setPaused((p) => {
                toast.info(!p ? "Live metric feed paused" : "Live metric feed resumed");
                return !p;
              });
            }}
          >
            {paused ? (
              <>
                <Play /> Resume feed
              </>
            ) : (
              <>
                <Pause /> Pause feed
              </>
            )}
          </Button>
        </div>

        {/* Time range selector */}
        <div
          className="inline-flex rounded-sm border border-border bg-card p-1"
          role="group"
          aria-label="Chart time range"
        >
          {(["1h", "6h", "24h"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRange(r);
                toast.info(`Chart window set to ${r}`);
              }}
              aria-pressed={range === r}
              className={cn(
                "rounded-sm px-2.5 py-1 font-mono text-xs transition-colors",
                range === r
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Screen-reader live region for alerts */}
      <div aria-live="polite" role="status">
        {firing && (
          <div className="alert-flash mb-6 flex items-start gap-2 rounded-sm border border-destructive/60 bg-destructive/10 p-3 font-mono text-xs text-destructive sm:items-center sm:text-sm">
            <BellRing className="mt-0.5 size-4 shrink-0 animate-pulse sm:mt-0" />
            <span className="min-w-0 break-words">
              ALERT FIRING · HighErrorRate · error rate {errNow.toFixed(1)}% &gt; 5%
            </span>
          </div>
        )}
      </div>

      {/* 5 Metric Panels */}
      <div className="stagger mb-6 grid gap-4 md:grid-cols-2">
        {charts.map((c, idx) => (
          <Panel
            key={c.key}
            title={`${c.title} · current: ${latest ? latest[c.key].toFixed(1) : "0"} ${c.unit}`}
            className={cn(
              idx === 4 && "md:col-span-2",
              c.offends && "alert-flash border-destructive",
            )}
          >
            <div className="h-44 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    width={38}
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    unit={c.unit === "%" ? "%" : ""}
                  />
                  <Tooltip
                    formatter={(val: number) => [`${Number(val).toFixed(1)} ${c.unit}`, c.title]}
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", fontFamily: "var(--font-mono)" }} />
                  <ReferenceLine
                    x="now"
                    stroke="var(--primary)"
                    strokeDasharray="3 3"
                    label={{
                      value: "now",
                      position: "insideTopRight",
                      fill: "var(--primary)",
                      fontSize: 10,
                    }}
                  />
                  {(() => {
                    const alertLabel =
                      alertTick !== null ? data.find((d) => d.t === alertTick)?.label : undefined;
                    return alertLabel ? (
                      <ReferenceLine
                        x={alertLabel}
                        stroke="var(--destructive)"
                        strokeWidth={2}
                        label={{
                          value: "ALERT",
                          position: "insideTopLeft",
                          fill: "var(--destructive)",
                          fontSize: 10,
                        }}
                      />
                    ) : null;
                  })()}
                  <Area
                    type="monotone"
                    name={`${c.title} (${c.unit})`}
                    dataKey={c.key}
                    stroke={c.color}
                    fill={c.color}
                    fillOpacity={0.16}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        ))}
      </div>

      {/* Live Log Stream + Alert Rules */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Live log stream">
          <div className="mb-2 flex items-center justify-between font-mono text-xs text-muted-foreground">
            <span>{paused ? "paused" : "streaming · 1s interval"}</span>
            <Button size="sm" variant="ghost" onClick={() => setLogs([])} aria-label="Clear logs">
              <Trash2 className="size-3.5" />
              Clear
            </Button>
          </div>
          <pre className="h-44 overflow-auto rounded-sm bg-background p-3 font-mono text-xs leading-relaxed">
            {logs.length === 0 ? (
              <span className="text-muted-foreground">Waiting for log events…</span>
            ) : (
              logs.map((line, i) => (
                <div
                  key={i}
                  className={line.includes("ERROR") ? "text-destructive" : "text-muted-foreground"}
                >
                  {line}
                </div>
              ))
            )}
          </pre>
        </Panel>

        <Panel title="Alert rules">
          <div className="stagger divide-y divide-border">
            {[
              ["ServiceDown", "up == 0 for 1m", broken],
              ["HighErrorRate", "error rate > 5% for 1m", firing],
            ].map(([n, expr, on]) => (
              <div
                key={String(n)}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm">{n}</p>
                  <p className="font-mono text-xs text-muted-foreground">{expr}</p>
                </div>
                <StatusBadge status={on ? "failed" : "success"} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
