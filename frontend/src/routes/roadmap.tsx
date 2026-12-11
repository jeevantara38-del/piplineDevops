import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RotateCcw, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader, Panel, meta } from "@/components/ui-bits";
import { weeks, buildSteps } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/roadmap")({
  head: () => meta("Roadmap", "Three weekly gates and the step-by-step build plan."),
  component: Roadmap,
});

const STEPS_KEY = "pipelineops-build-steps";

function Roadmap() {
  // Default: Week 1 + first two Week 2 steps checked so progress feels active on first visit
  const defaultDone = () => buildSteps.map((_, i) => i < 5);
  const [done, setDone] = useState<boolean[]>(defaultDone);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STEPS_KEY) ?? "null");
      if (Array.isArray(saved) && saved.length === buildSteps.length) {
        setDone(saved.map(Boolean));
      }
    } catch {
      /* ignore */
    }
  }, []);

  function toggleStep(idx: number) {
    setDone((prev) => {
      const next = prev.map((v, i) => (i === idx ? !v : v));
      try {
        localStorage.setItem(STEPS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  function resetSteps() {
    const cleared = buildSteps.map(() => false);
    setDone(cleared);
    try {
      localStorage.setItem(STEPS_KEY, JSON.stringify(cleared));
    } catch {
      /* ignore */
    }
    toast.info("Build plan steps reset");
  }

  const weekStats = weeks.map((w) => {
    const completed = w.stepIndices.filter((idx) => done[idx]).length;
    const total = w.stepIndices.length;
    const passed = completed === total;
    return { ...w, completed, total, pct: Math.round((completed / total) * 100), passed };
  });

  const gatesPassed = weekStats.filter((w) => w.passed).length;
  const currentWeekIdx = weekStats.findIndex((w) => !w.passed);
  const activeWeekIdx = currentWeekIdx === -1 ? weeks.length - 1 : currentWeekIdx;
  const completedSteps = done.filter(Boolean).length;

  return (
    <>
      <PageHeader kicker="Timeline" title="Roadmap">
        Each gate has a visible pass/fail check, not just a date.
      </PageHeader>

      {/* Overall gate progress bar */}
      <Panel
        title={`Overall progress · ${gatesPassed} of ${weeks.length} gates passed (${completedSteps}/${buildSteps.length} steps)`}
        className="mb-6"
      >
        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${(completedSteps / buildSteps.length) * 100}%` }}
          />
        </div>
      </Panel>

      {/* Weekly Gate Cards with animated timeline bars */}
      <div className="stagger mb-8 grid gap-4 md:grid-cols-3">
        {weekStats.map((w, idx) => {
          const isCurrent = idx === activeWeekIdx && !w.passed;
          return (
            <Panel
              key={w.week}
              className={cn(
                isCurrent && "border-primary/70 shadow-[0_0_24px_-12px_var(--primary)]",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs text-primary">{w.week}</p>
                {isCurrent && (
                  <span className="rounded-sm border border-primary/40 bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                    Current
                  </span>
                )}
                {w.passed && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-success">
                    <CheckCircle2 className="size-3" /> Passed
                  </span>
                )}
              </div>
              <p className="mt-1 text-lg font-semibold">{w.title}</p>
              <p className="text-sm text-muted-foreground">{w.detail}</p>

              {/* Animated per-week timeline bar */}
              <div className="mt-4">
                <div className="mb-1 flex justify-between font-mono text-[11px] text-muted-foreground">
                  <span>
                    {w.completed}/{w.total} steps
                  </span>
                  <span>{w.pct}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      w.passed ? "bg-success" : "bg-primary",
                    )}
                    style={{ width: `${w.pct}%` }}
                  />
                </div>
              </div>

              <p
                className={cn(
                  "mt-4 rounded-sm border px-2 py-1 font-mono text-xs",
                  w.passed
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border bg-background text-muted-foreground",
                )}
              >
                Gate: {w.gate}
              </p>
            </Panel>
          );
        })}
      </div>

      {/* Interactive 8 build steps */}
      <Panel title="Step-by-step build plan">
        <div className="mb-4 flex items-center justify-between">
          <p className="font-mono text-xs text-muted-foreground">
            Check off steps as you complete them — saved automatically.
          </p>
          <Button size="sm" variant="outline" onClick={resetSteps}>
            <RotateCcw className="size-3.5" />
            Reset steps
          </Button>
        </div>
        <ol className="space-y-4">
          {buildSteps.map(([t, d], i) => (
            <li key={t} className="flex items-start gap-3">
              <Checkbox
                id={`step-${i}`}
                checked={done[i] ?? false}
                onCheckedChange={() => toggleStep(i)}
                className="mt-1"
              />
              <span className="flex size-6 shrink-0 items-center justify-center rounded-sm border border-primary/40 font-mono text-xs text-primary">
                {i + 1}
              </span>
              <label htmlFor={`step-${i}`} className="cursor-pointer">
                <p className={cn("font-medium", done[i] && "text-muted-foreground line-through")}>
                  {t}
                </p>
                <p className="text-sm text-muted-foreground">{d}</p>
              </label>
            </li>
          ))}
        </ol>
      </Panel>
    </>
  );
}
