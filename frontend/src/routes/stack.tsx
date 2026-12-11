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
        <div className="flex flex-wrap items-center gap-2">
          {stack.map(([stage, tool], i) => {
            const active = stage === selectedStage;
            return (
              <div key={stage} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedStage(stage ?? "")}
                  className={cn(
                    "rounded-sm border px-3 py-2 text-left font-mono text-xs transition-all hover:-translate-y-0.5",
                    active
                      ? "border-primary bg-primary/15 text-primary shadow-[0_0_16px_-6px_var(--primary)]"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <span className="block text-[10px] uppercase text-muted-foreground">{stage}</span>
                  <span className="font-semibold text-foreground">{tool}</span>
                </button>
                {i < stack.length - 1 && (
                  <span className="packet-track hidden sm:inline-block" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Interactive sortable table */}
      <Panel title="Tools per stage (click column to sort, click row for details)" className="mb-6">
        <div className="overflow-x-auto">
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
        <pre className="overflow-x-auto rounded-sm bg-background p-4 font-mono text-sm leading-relaxed">
          {repoTree}
        </pre>
      </Panel>
    </>
  );
}
