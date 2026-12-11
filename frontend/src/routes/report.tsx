import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Printer, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader, Panel, meta } from "@/components/ui-bits";
import { reportSections, demoAgenda, checklist } from "@/lib/mock-data";

export const Route = createFileRoute("/report")({
  head: () =>
    meta("Report & demo", "Report structure, demo agenda and self-check before submission."),
  component: Report,
});

export const CHECKLIST_STORAGE_KEY = "pipelineops-checklist";

export function Report() {
  const [done, setDone] = useState<boolean[]>(() => checklist.map(() => false));

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_KEY) ?? "null");
      if (Array.isArray(v)) setDone(checklist.map((_, i) => Boolean(v[i])));
    } catch {
      /* ignore */
    }
  }, []);

  const toggle = (i: number) =>
    setDone((p) => {
      const n = p.map((x, k) => (k === i ? !x : x));
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(n));
      } catch {
        /* ignore */
      }
      return n;
    });

  function resetChecklist() {
    const cleared = checklist.map(() => false);
    setDone(cleared);
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(cleared));
    } catch {
      /* ignore */
    }
    toast.info("Submission checklist reset");
  }

  function copyChecklist() {
    const md = checklist.map((item, i) => `- [${done[i] ? "x" : " "}] ${item}`).join("\n");
    navigator.clipboard?.writeText(md).catch(() => {});
    toast.success("Checklist copied as Markdown");
  }

  const count = done.filter(Boolean).length;
  const pct = Math.round((count / checklist.length) * 100);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <>
      <PageHeader kicker="Submission" title="Report & demo">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>Short on slides, long on a pipeline that runs live.</span>
          <Button size="sm" variant="outline" className="no-print" onClick={() => window.print()}>
            <Printer className="size-3.5" />
            Print report view
          </Button>
        </div>
      </PageHeader>

      <div className="stagger grid gap-6 lg:grid-cols-2">
        <Panel title="Report structure">
          <ol className="space-y-3">
            {reportSections.map(([t, d], i) => (
              <li key={t} className="text-sm">
                <span className="font-mono text-primary">{i + 1}.</span>{" "}
                <span className="font-medium">{t}</span>
                <p className="pl-5 text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Presentation (10–15 min)">
          <ol className="stagger divide-y divide-border">
            {demoAgenda.map(([t, m], i) => (
              <li key={t} className="flex justify-between py-2 text-sm">
                <span>
                  <span className="font-mono text-primary">{i + 1}.</span> {t}
                </span>
                <span className="font-mono text-muted-foreground">{m}</span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title={`Self-check · ${count}/${checklist.length}`} className="lg:col-span-2">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
            <div className="flex items-center gap-4">
              {/* Circular SVG progress ring */}
              <div className="relative flex size-20 items-center justify-center">
                <svg className="size-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke="var(--muted)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke="var(--success)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute font-mono text-sm font-semibold">{pct}%</span>
              </div>
              <div>
                <p className="font-mono text-sm font-semibold">
                  {count} of {checklist.length} checks complete
                </p>
                <p className="text-xs text-muted-foreground">
                  {count === checklist.length
                    ? "Ready for live demo & submission!"
                    : "Progress is saved in localStorage."}
                </p>
              </div>
            </div>

            <div className="no-print flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={copyChecklist}>
                <Copy className="size-3.5" />
                Copy checklist
              </Button>
              <Button size="sm" variant="outline" onClick={resetChecklist}>
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
            </div>
          </div>

          <ul className="space-y-3">
            {checklist.map((c, i) => (
              <li key={c} className="flex items-center gap-3 text-sm">
                <Checkbox
                  id={`c${i}`}
                  checked={done[i] ?? false}
                  onCheckedChange={() => toggle(i)}
                />
                <label
                  htmlFor={`c${i}`}
                  className={
                    done[i] ? "cursor-pointer text-muted-foreground line-through" : "cursor-pointer"
                  }
                >
                  {c}
                </label>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
