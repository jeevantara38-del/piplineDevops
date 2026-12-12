import type React from "react";
import { Link } from "@tanstack/react-router";
import { CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { label: "Push to Git", to: "/runs", hint: "View runs" },
  { label: "CI: build + test", to: "/runs", hint: "Inspect CI" },
  { label: "Tests pass?", to: "/runs", hint: "CI gate" },
  { label: "Push image", to: "/stack", hint: "Docker stack" },
  { label: "Deploy to target", to: "/deployment", hint: "View deploy" },
  { label: "Monitor + alert", to: "/monitoring", hint: "Live metrics" },
] as const;

export function PipelineDiagram({ failureActive = false }: { failureActive?: boolean }) {
  return (
    <div>
      <div className="stagger grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:items-center xl:gap-1.5">
        {steps.map((s, i) => {
          const isFailedGate = failureActive && i === 2;
          const isSkipped = failureActive && i > 2;
          return (
            <div key={s.label} className="flex items-center gap-1.5 xl:min-w-0">
              <Link
                to={s.to}
                title={s.hint}
                className={cn(
                  "group flex w-full items-center justify-between gap-2 rounded-sm border px-3 py-2.5 font-mono text-xs transition-all hover:-translate-y-0.5 hover:border-primary sm:text-sm xl:w-auto xl:px-2.5 xl:py-2 xl:text-xs",
                  isFailedGate
                    ? "alert-flash border-destructive bg-destructive/15 text-destructive"
                    : isSkipped
                      ? "border-border bg-muted/40 text-muted-foreground opacity-55"
                      : i === 2
                        ? "border-warning/50 bg-warning/5 text-warning"
                        : "border-primary/40 bg-primary/5 text-foreground",
                )}
                style={
                  !failureActive ? { animation: `pulse-step 4.8s ${i * 0.8}s infinite` } : undefined
                }
              >
                <span>{s.label}</span>
                <span className="text-[10px] text-muted-foreground xl:hidden">0{i + 1}</span>
              </Link>
              {i < steps.length - 1 && (
                <span
                  className={cn(
                    "packet-track hidden xl:inline-block xl:w-4 xl:shrink-0",
                    isSkipped && "opacity-30",
                  )}
                  style={{ "--d": `${i * 0.3}s` } as React.CSSProperties}
                />
              )}
            </div>
          );
        })}
      </div>

      <div
        className={cn(
          "mt-4 flex flex-wrap items-center gap-3 rounded-sm border px-3 py-2 font-mono text-xs sm:text-sm transition-all",
          failureActive
            ? "alert-flash border-destructive bg-destructive/15 text-destructive"
            : "border-destructive/30 bg-destructive/5 text-destructive/90",
        )}
      >
        <CornerDownLeft className={cn("size-4 shrink-0", failureActive && "animate-bounce")} />
        <span>Tests fail → Notify developer → fix and push again</span>
        {failureActive && <span className="packet-track-fail" aria-hidden="true" />}
      </div>
    </div>
  );
}
