import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  Copy,
  Download,
  RotateCw,
  AlertTriangle,
  GitPullRequest,
  GitCommit,
  BellRing,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, StatusBadge, meta } from "@/components/ui-bits";
import { findRunById, STAGES, stageLogs, type Status } from "@/lib/mock-data";
import { usePipelineSim } from "@/hooks/use-pipeline-sim";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/runs/$runId")({
  loader: ({ params }) => {
    const run = findRunById(params.runId);
    if (!run) throw notFound();
    return run;
  },
  head: ({ loaderData }) =>
    meta(loaderData ? `Run #${loaderData.id}` : "Run", "Pipeline run details and logs."),
  notFoundComponent: () => (
    <div className="rounded-md border border-border bg-card p-6 text-center">
      <p className="font-mono text-sm text-muted-foreground">Run not found.</p>
      <Link to="/runs" className="mt-3 inline-block font-mono text-xs text-primary hover:underline">
        ← Back to all runs
      </Link>
    </div>
  ),
  errorComponent: () => <p>Could not load this run.</p>,
  component: RunDetail,
});

function initials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

function RunDetail() {
  const run = Route.useLoaderData();
  const sim = usePipelineSim({
    stepMs: 550,
    onComplete: ({ status }) => {
      if (status === "success") toast.success(`Re-run of #${run.id} passed`);
      else toast.error(`Re-run of #${run.id} failed at ${STAGES[run.failedAt ?? 2]}`);
    },
  });

  const stageStatus = (i: number): Status => {
    if (sim.states) return sim.states[i] ?? "queued";
    return run.failedAt === undefined
      ? "success"
      : i < run.failedAt
        ? "success"
        : i === run.failedAt
          ? "failed"
          : "queued";
  };

  const activeOverall: Status = sim.overall ?? run.status;

  function copySha() {
    navigator.clipboard?.writeText(run.sha).catch(() => {});
    toast.success(`Copied SHA ${run.sha}`);
  }

  function downloadLog() {
    const sections = STAGES.map((stage, i) => {
      const st = stageStatus(i);
      const body =
        st === "queued"
          ? "(skipped — an earlier stage failed)"
          : stageLogs(stage, st === "failed").join("\n");
      return `=== ${i + 1}. ${stage} [${st.toUpperCase()}] ===\n${body}`;
    });
    const text = `PipelineOps Run #${run.id} (${run.sha}) · ${run.branch} · ${run.author}\n${run.message}\n\n${sections.join("\n\n")}\n`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pipelineops-run-${run.id}-${run.sha}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded log for run #${run.id}`);
  }

  const failedStageName = run.failedAt !== undefined ? STAGES[run.failedAt] : null;
  const fixAdvice =
    run.failedAt === 2
      ? "Inspect tests/price.test.js (expected 120, received 100), fix the calculation, and push a new commit."
      : "Verify container port mapping and /health readiness probe on Render, then re-deploy.";

  return (
    <>
      <Link to="/runs" className="font-mono text-xs text-muted-foreground hover:text-primary">
        ← all runs
      </Link>

      <PageHeader kicker={`Run #${run.id} · ${run.sha}`} title={run.message}>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {/* Author avatar initials */}
          <span className="inline-flex items-center gap-2 rounded-sm border border-border bg-card px-2 py-1 font-mono text-xs text-foreground">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/20 text-[10px] font-semibold text-primary">
              {initials(run.author)}
            </span>
            {run.author}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <GitCommit className="size-3.5 text-primary" />
            {run.branch}
          </span>
          {run.prNumber && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-border px-2 py-0.5 font-mono text-xs text-muted-foreground">
              <GitPullRequest className="size-3.5 text-primary" />
              PR #{run.prNumber}
            </span>
          )}
          <span className="rounded-sm border border-border px-2 py-0.5 font-mono text-xs text-muted-foreground">
            trigger: {run.trigger ?? "push"}
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            {run.duration} · {run.when}
          </span>
          <StatusBadge status={activeOverall} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => {
              sim.start(run.failedAt !== undefined, run.failedAt);
              toast.info(`Re-running pipeline #${run.id}…`);
            }}
            disabled={sim.overall === "running"}
          >
            <RotateCw className={cn("size-3.5", sim.overall === "running" && "animate-spin")} />
            Re-run
          </Button>
          <Button size="sm" variant="outline" onClick={copySha}>
            <Copy className="size-3.5" />
            Copy SHA ({run.sha})
          </Button>
          <Button size="sm" variant="outline" onClick={downloadLog}>
            <Download className="size-3.5" />
            Download log
          </Button>
        </div>
      </PageHeader>

      {failedStageName && (
        <div className="mb-6 rounded-md border border-destructive/40 bg-destructive/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div className="space-y-1 text-sm">
              <p className="font-mono font-semibold text-destructive">
                What to do next · Failed at {failedStageName}
              </p>
              <p className="text-foreground">{fixAdvice}</p>
              <p className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <BellRing className="size-3.5 shrink-0 text-destructive" />
                Notified: @{run.author} and #devops-alerts (deployment skipped automatically)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Compact horizontal stage jump pills on mobile/tablet */}
      <nav aria-label="Stage navigation" className="mb-4 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {STAGES.map((s, i) => {
          const st = stageStatus(i);
          const dot =
            st === "success"
              ? "bg-success"
              : st === "failed"
                ? "bg-destructive"
                : st === "running"
                  ? "bg-warning animate-pulse"
                  : "bg-muted-foreground/40";
          return (
            <a
              key={s}
              href={`#stage-${i}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1.5 font-mono text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground"
            >
              <span className={cn("size-2 shrink-0 rounded-full", dot)} />
              <span>
                {i + 1}. {s}
              </span>
            </a>
          );
        })}
      </nav>

      <div className="grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)]">
        {/* Sticky left stage index / progress rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-md border border-border bg-card/90 p-4">
            <p className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Stages
            </p>
            <ol className="space-y-1.5">
              {STAGES.map((s, i) => {
                const st = stageStatus(i);
                const dot =
                  st === "success"
                    ? "bg-success"
                    : st === "failed"
                      ? "bg-destructive"
                      : st === "running"
                        ? "bg-warning animate-pulse"
                        : "bg-muted-foreground/40";
                return (
                  <li key={s}>
                    <a
                      href={`#stage-${i}`}
                      className="flex items-center gap-2.5 rounded-sm px-2 py-1.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <span className={cn("size-2 shrink-0 rounded-full", dot)} />
                      <span className="truncate">
                        {i + 1}. {s}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>

        {/* Stage logs list */}
        <div className="space-y-3">
          {STAGES.map((s, i) => {
            const st = stageStatus(i);
            const dur = sim.states ? sim.stageDurations[i] : run.stageDurations?.[i];
            return (
              <div key={s} id={`stage-${i}`} className="scroll-mt-20">
                <Panel>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm">
                      {i + 1}. {s}
                      {dur !== undefined && dur !== null && (
                        <span className="ml-2 text-xs text-muted-foreground">({dur}s)</span>
                      )}
                    </span>
                    <StatusBadge status={st} />
                  </div>
                  {st !== "queued" ? (
                    <pre className="overflow-x-auto rounded-sm bg-background p-3 font-mono text-xs leading-relaxed text-muted-foreground">
                      {stageLogs(s, st === "failed").join("\n")}
                    </pre>
                  ) : (
                    <p className="font-mono text-xs text-muted-foreground">
                      skipped — an earlier stage failed
                    </p>
                  )}
                </Panel>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
