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
      <div className="stagger flex flex-wrap items-center gap-2">
        {steps.map((s, i) => {
          const isFailedGate = failureActive && i === 2;
          const isSkipped = failureActive && i > 2;
          return (
            <div key={s.label} className="flex items-center gap-2">
              <Link
                to={s.to}
                title={s.hint}
                className={cn(
                  "group rounded-sm border px-3 py-2 font-mono text-sm transition-all hover:-translate-y-0.5 hover:border-primary",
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
                {s.label}
              </Link>
              {i < steps.length - 1 && (
                <span
                  className={cn("packet-track", isSkipped && "opacity-30")}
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
