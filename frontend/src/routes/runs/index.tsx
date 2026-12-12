import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Bug, BellRing, Search, Clock, RefreshCw, Inbox } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader, Panel, StatusBadge, meta } from "@/components/ui-bits";
import { STAGES, type Run } from "@/lib/mock-data";
import { usePipelineSim } from "@/hooks/use-pipeline-sim";
import { usePipelineStore } from "@/lib/pipeline-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/runs/")({
  head: () => meta("Pipeline runs", "CI/CD pipeline runs with a live simulated push."),
  component: Runs,
});

type FilterStatus = "all" | "success" | "failed";

function formatSec(ms: number) {
  return `${(ms / 1000).toFixed(1)}s`;
}

function randomSha() {
  return Math.random().toString(16).slice(2, 9).padEnd(7, "a");
}

function Runs() {
  const { runsList, addRun, setLastSimStatus } = usePipelineStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [visibleCount, setVisibleCount] = useState(5);
  const [loadingList, setLoadingList] = useState(false);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const sim = usePipelineSim({
    onComplete: ({ status, failedAt, elapsedMs, stageDurations }) => {
      const nextNum = Math.max(...runsList.map((r) => Number(r.id) || 128), 128) + 1;
      const newRun: Run = {
        id: String(nextNum),
        sha: randomSha(),
        message:
          status === "failed"
            ? "test: simulated failing unit test"
            : "feat: simulated push to main",
        branch: status === "failed" ? "demo/fail" : "main",
        author: "jeevan",
        status,
        duration: `${Math.max(1, Math.round(elapsedMs / 1000))}s`,
        when: "just now",
        ...(failedAt !== undefined ? { failedAt } : {}),
        prNumber: 42 + (nextNum - 128),
        trigger: "push",
        stageDurations,
      };
      addRun(newRun);
      setLastCreatedId(newRun.id);
      setLastSimStatus(status);
      if (status === "success") {
        toast.success(`Run #${newRun.id} passed and deployed`, {
          description: `Commit ${newRun.sha} passed all 7 stages in ${formatSec(elapsedMs)}.`,
        });
      } else {
        toast.error(`Run #${newRun.id} failed at ${STAGES[failedAt ?? 2]}`, {
          description: "Deployment blocked — developer notified.",
        });
      }
    },
  });

  useEffect(() => {
    if (sim.overall === "running") setLastSimStatus("running");
  }, [sim.overall, setLastSimStatus]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [sim.logs]);

  const counts = useMemo(
    () => ({
      all: runsList.length,
      success: runsList.filter((r) => r.status === "success").length,
      failed: runsList.filter((r) => r.status === "failed").length,
    }),
    [runsList],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return runsList.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.message.toLowerCase().includes(q) ||
        r.sha.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        r.id.includes(q)
      );
    });
  }, [runsList, query, filter]);

  const visibleRuns = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  function triggerRefreshSkeleton() {
    setLoadingList(true);
    setTimeout(() => {
      setLoadingList(false);
      toast.info("Refreshed sample run history");
    }, 450);
  }

  return (
    <>
      <PageHeader kicker="CI/CD" title="Pipeline runs">
        Every push triggers build, test, image push and deploy.
      </PageHeader>

      <Panel title="Live run" className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => {
              setLastCreatedId(null);
              sim.start(false);
              toast.info("Simulated push started on main");
            }}
            disabled={sim.overall === "running"}
          >
            <Play />
            Simulate push
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setLastCreatedId(null);
              sim.start(true);
              toast.info("Pushing intentionally failing test…");
            }}
            disabled={sim.overall === "running"}
          >
            <Bug />
            Push failing test
          </Button>
          {sim.overall && <StatusBadge status={sim.overall} />}
          {sim.states && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground sm:ml-auto">
              <Clock className="size-3.5 text-primary" />
              Elapsed: <span className="text-foreground">{formatSec(sim.elapsedMs)}</span>
            </span>
          )}
        </div>

        {sim.states && (
          <>
            <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {STAGES.map((s, i) => {
                const st = sim.states?.[i] ?? "queued";
                const dur = sim.stageDurations[i];
                return (
                  <li
                    key={s}
                    className={cn(
                      "rounded-sm border bg-background p-3 transition-colors",
                      st === "running" && "border-warning/60",
                      st === "success" && "border-success/40",
                      st === "failed" && "border-destructive/60",
                      st === "queued" && "border-border",
                    )}
                  >
                    <div className="mb-2 flex items-center justify-between gap-1">
                      <p className="truncate font-mono text-xs">{s}</p>
                      {dur !== null && (
                        <span className="font-mono text-[10px] text-muted-foreground">{dur}s</span>
                      )}
                    </div>
                    <StatusBadge status={st} />
                  </li>
                );
              })}
            </ol>

            {/* Streaming live logs console */}
            <div className="mt-4 overflow-hidden rounded-sm border border-border bg-background">
              <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                <span>live runner log stream</span>
                {lastCreatedId && (
                  <Link
                    to="/runs/$runId"
                    params={{ runId: lastCreatedId }}
                    className="text-primary hover:underline"
                  >
                    Open run #{lastCreatedId} →
                  </Link>
                )}
              </div>
              <pre className="max-h-44 overflow-y-auto p-3 font-mono text-xs leading-relaxed text-muted-foreground">
                {sim.logs.join("\n")}
                {sim.overall === "running" && <span className="cursor-blink" />}
                <div ref={logEndRef} />
              </pre>
            </div>
          </>
        )}

        {sim.overall === "failed" && (
          <div className="mt-4 flex items-center gap-2 rounded-sm border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <BellRing className="size-4 shrink-0 animate-pulse" />
            <span>
              Notify developer: unit tests failed — nothing was deployed. Fix and push again.
            </span>
          </div>
        )}
      </Panel>

      <Panel title="History">
        {/* Search + Filter bar */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(5);
              }}
              placeholder="Search message, SHA or author…"
              aria-label="Search pipeline runs"
              className="pl-8 font-mono text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "All", count: counts.all },
                { id: "success", label: "Passed", count: counts.success },
                { id: "failed", label: "Failed", count: counts.failed },
              ] as const
            ).map((chip) => {
              const active = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setFilter(chip.id);
                    setVisibleCount(5);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-xs transition-all",
                    active
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <span>{chip.label}</span>
                  <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[10px] tabular-nums transition-transform">
                    {chip.count}
                  </span>
                </button>
              );
            })}

            <Button
              size="sm"
              variant="ghost"
              onClick={triggerRefreshSkeleton}
              aria-label="Refresh run history"
            >
              <RefreshCw className={cn("size-3.5", loadingList && "animate-spin")} />
            </Button>
          </div>
        </div>

        {/* Loading skeleton state */}
        {loadingList ? (
          <div className="space-y-3 py-2" aria-busy="true" aria-label="Loading pipeline runs">
            {[0, 1, 2, 3].map((k) => (
              <div key={k} className="flex items-center justify-between gap-4 py-2">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-6 w-20" />
              </div>
            ))}
          </div>
        ) : visibleRuns.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-border py-10 text-center">
            <Inbox className="mb-2 size-6 text-muted-foreground" />
            <p className="font-mono text-sm text-foreground">No runs match this filter</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try clearing your search query or switching status.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-4"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <>
            <div className="stagger divide-y divide-border">
              {visibleRuns.map((r) => (
                <Link
                  key={r.id}
                  to="/runs/$runId"
                  params={{ runId: r.id }}
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-sm px-2 py-3 transition-colors hover:bg-accent/40 sm:grid-cols-[60px_minmax(0,1fr)_120px_90px_100px]",
                    r.id === lastCreatedId && "bg-primary/5",
                  )}
                >
                  <span className="hidden font-mono text-sm text-muted-foreground sm:block">
                    #{r.id}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm">{r.message}</p>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      <span className="sm:hidden">#{r.id} · {r.duration} · </span>
                      {r.sha} · {r.branch} · {r.author}
                    </p>
                  </div>
                  <span className="hidden font-mono text-xs text-muted-foreground sm:block">
                    {r.when}
                  </span>
                  <span className="hidden font-mono text-xs sm:block">{r.duration}</span>
                  <StatusBadge status={r.status} />
                </Link>
              ))}
            </div>

            {hasMore && (
              <div className="mt-4 flex justify-center border-t border-border pt-4">
                <Button variant="outline" size="sm" onClick={() => setVisibleCount((c) => c + 5)}>
                  Load more ({filtered.length - visibleCount} remaining)
                </Button>
              </div>
            )}
          </>
        )}
      </Panel>
    </>
  );
}
