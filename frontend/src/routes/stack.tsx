import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowUpDown, Copy, Check, Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, meta } from "@/components/ui-bits";
import { stack, repoTree } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/stack")({
  head: () => meta("Tech stack", "Recommended tools for each pipeline stage and the repo layout."),
  component: Stack,
});

const COLUMNS = ["Stage", "Recommended", "Lighter alternative", "Why"] as const;

function Stack() {
  const [sortCol, setSortCol] = useState<number>(0);
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [selectedStage, setSelectedStage] = useState<string>(stack[0]?.[0] ?? "Application");
  const [copied, setCopied] = useState(false);

  const sortedRows = useMemo(() => {
    return [...stack].sort((a, b) => {
      const cmp = (a[sortCol] ?? "").localeCompare(b[sortCol] ?? "");
      return sortAsc ? cmp : -cmp;
    });
  }, [sortCol, sortAsc]);

  const activeRow = stack.find((r) => r[0] === selectedStage) ?? stack[0] ?? ["", "", "", ""];

  function toggleSort(colIdx: number) {
    if (sortCol === colIdx) setSortAsc((prev) => !prev);
    else {
      setSortCol(colIdx);
      setSortAsc(true);
    }
  }

  function copyTree() {
    navigator.clipboard?.writeText(repoTree).catch(() => {});
    setCopied(true);
    toast.success("Copied repository tree to clipboard");
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <PageHeader kicker="Architecture" title="Tech stack">
        Any combination works as long as every stage is actually automated.
      </PageHeader>

      {/* Per-stage tool strip mirroring pipeline diagram */}
      <Panel title="Pipeline tool strip" className="mb-6">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:items-stretch xl:gap-1.5">
          {stack.map(([stage, tool], i) => {
            const active = stage === selectedStage;
            return (
              <div key={stage} className="flex items-center gap-1.5 xl:min-w-0 xl:flex-1">
                <button
                  type="button"
                  onClick={() => setSelectedStage(stage ?? "")}
                  className={cn(
                    "flex h-full w-full flex-col justify-center rounded-sm border px-3 py-2.5 text-left font-mono text-xs transition-all hover:-translate-y-0.5 xl:px-2.5 xl:py-2",
                    active
                      ? "border-primary bg-primary/15 text-primary shadow-[0_0_16px_-6px_var(--primary)]"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <span className="flex items-center justify-between gap-2 text-[10px] uppercase text-muted-foreground">
                    <span>{stage}</span>
                    <span className="opacity-70 xl:hidden">0{i + 1}</span>
                  </span>
                  <span className="mt-0.5 block break-words font-semibold text-foreground">
                    {tool}
                  </span>
                </button>
                {i < stack.length - 1 && (
                  <span
                    className="packet-track hidden xl:inline-block xl:w-4 xl:shrink-0"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Interactive sortable table */}
      <Panel title="Tools per stage (tap row for details)" className="mb-6">
        {/* Mobile card list */}
        <div className="space-y-2 md:hidden">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase text-muted-foreground">
              Sort by {COLUMNS[sortCol]}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toggleSort((sortCol + 1) % COLUMNS.length)}
              className="h-7 px-2 font-mono text-xs"
            >
              <ArrowUpDown className="size-3" />
              {COLUMNS[sortCol]} {sortAsc ? "↑" : "↓"}
            </Button>
          </div>
          {sortedRows.map((row) => {
            const isSelected = row[0] === selectedStage;
            return (
              <button
                key={row[0]}
                type="button"
                onClick={() => setSelectedStage(row[0] ?? "")}
                className={cn(
                  "w-full rounded-sm border p-3 text-left transition-colors",
                  isSelected
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-primary/40",
                )}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="font-mono text-xs font-semibold uppercase text-muted-foreground">
                    {row[0]}
                  </span>
                  <span className="font-mono text-xs font-medium text-primary">{row[1]}</span>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{row[3]}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground/80">
                  Alt: {row[2]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Desktop sortable table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="font-mono text-xs uppercase text-muted-foreground">
              <tr>
                {COLUMNS.map((h, colIdx) => (
                  <th key={h} className="pb-3 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleSort(colIdx)}
                      className="inline-flex items-center gap-1 rounded-sm hover:text-foreground"
                    >
                      <span>{h}</span>
                      <ArrowUpDown className={cn("size-3", sortCol === colIdx && "text-primary")} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="stagger divide-y divide-border">
              {sortedRows.map((row) => {
                const isSelected = row[0] === selectedStage;
                return (
                  <tr
                    key={row[0]}
                    onClick={() => setSelectedStage(row[0] ?? "")}
                    className={cn(
                      "cursor-pointer transition-colors hover:bg-accent/40",
                      isSelected && "bg-primary/10",
                    )}
                  >
                    {row.map((c, i) => (
                      <td
                        key={i}
                        className={`py-3 pr-4 ${i === 1 ? "text-primary" : i === 0 ? "font-mono font-medium" : "text-muted-foreground"}`}
                      >
                        {c}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Selected tool detail box */}
        <div className="mt-4 rounded-sm border border-primary/30 bg-background p-4">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="space-y-1 text-sm">
              <p className="font-mono text-xs uppercase tracking-wider text-primary">
                {activeRow[0]} · {activeRow[1]}
              </p>
              <p className="text-foreground">
                <span className="font-medium">Why this tool:</span> {activeRow[3]}.
              </p>
              <p className="text-xs text-muted-foreground">
                <span className="font-mono">Lighter alternative:</span> {activeRow[2]}
              </p>
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Repository structure">
        <div className="mb-3 flex justify-end">
          <Button size="sm" variant="outline" onClick={copyTree}>
            {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy repo tree"}
          </Button>
        </div>
        <pre className="overflow-x-auto rounded-sm bg-background p-3 font-mono text-xs leading-relaxed sm:p-4 sm:text-sm">
          {repoTree}
        </pre>
      </Panel>
    </>
  );
}
