import type { ReactNode } from "react";
import { CheckCircle2, XCircle, Loader2, Circle } from "lucide-react";
import type { Status } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: Status }) {
  const map = {
    success: ["text-success border-success/40 bg-success/10", "passed", CheckCircle2],
    failed: ["text-destructive border-destructive/40 bg-destructive/10", "failed", XCircle],
    running: ["text-warning border-warning/40 bg-warning/10", "running", Loader2],
    queued: ["text-muted-foreground border-border bg-muted", "queued", Circle],
  } as const;
  const [cls, label, Icon] = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-xs",
        cls,
      )}
    >
      <Icon className={cn("size-3.5", status === "running" && "animate-spin")} />
      {label}
    </span>
  );
}

export function PageHeader({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 border-b border-border pb-5 sm:mb-8 sm:pb-6">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">{kicker}</p>
      <h1 className="mt-2 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h1>
      {children && <div className="mt-3 max-w-3xl text-sm text-muted-foreground sm:text-base">{children}</div>}
    </header>
  );
}

export function Panel({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "panel-fx min-w-0 rounded-md border border-border bg-card/90 p-4 backdrop-blur-sm sm:p-5",
        className,
      )}
    >
      {title && (
        <h2 className="mb-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

export function meta(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · PipelineOps` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · PipelineOps` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
