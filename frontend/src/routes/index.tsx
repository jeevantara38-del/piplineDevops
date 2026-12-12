import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Target, ListChecks, Ban, Package, Bug, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, meta } from "@/components/ui-bits";
import { PipelineDiagram } from "@/components/PipelineDiagram";
import { usePipelineStore } from "@/lib/pipeline-store";

export const Route = createFileRoute("/")({
  head: () =>
    meta("Overview", "DevOps pipeline mini-project: from Git commit to a monitored deployment."),
  component: Index,
});

const objectives = [
  "Version-control the app and the pipeline config (Git, branching, PRs)",
  "Automated build and test on every push (CI)",
  "Package the app as a container image (Docker)",
  "Deploy the image automatically (CD)",
  "Metrics/logs on a dashboard with at least one alert",
];

function Index() {
  const { runsList, lastSimStatus } = usePipelineStore();
  const [previewFail, setPreviewFail] = useState(false);
  const failureActive = previewFail || lastSimStatus === "failed";
  const latest = runsList[0];

  function toggleFailPreview() {
    setPreviewFail((prev) => {
      const next = !prev;
      if (next) toast.error("Failure loop active: Tests fail → Notify developer");
      else toast.success("Pipeline diagram restored to nominal flow");
      return next;
    });
  }

  return (
    <>
      <PageHeader
        kicker="DevOps mini-project"
        title="Commit → monitored deployment, no manual steps"
      >
        Manual build, test and deployment steps slow releases and invite human error. This pipeline
        automates the path from commit to a running, observable deployment.
      </PageHeader>
      <Panel title="Pipeline flow" className="mb-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs text-muted-foreground">
            Click any stage to open its live view.
          </p>
          <Button
            size="sm"
            variant={failureActive ? "outline" : "destructive"}
            onClick={toggleFailPreview}
          >
            {failureActive ? (
              <>
                <RotateCcw className="size-3.5" /> Reset flow
              </>
            ) : (
              <>
                <Bug className="size-3.5" /> Simulate failure loop
              </>
            )}
          </Button>
        </div>
        <PipelineDiagram failureActive={failureActive} />
      </Panel>
      <div className="stagger grid gap-6 md:grid-cols-3">
        <Panel title="Objectives" className="md:col-span-2">
          <ul className="space-y-2">
            {objectives.map((o) => (
              <li key={o} className="flex gap-3 text-sm">
                <Target className="mt-0.5 size-4 shrink-0 text-primary" />
                {o}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="At a glance">
          <dl className="space-y-3 font-mono text-sm">
            {[
              [
                "Last run",
                latest
                  ? `#${latest.id} ${latest.status === "success" ? "passed" : latest.status}`
                  : "#128 passed",
              ],
              ["Deployed", "a3f9c21"],
              ["Uptime", "99.94%"],
              ["Alerts", "2 rules"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <dt className="text-muted-foreground">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <Link to="/runs" className="mt-4 inline-block text-sm text-primary hover:underline">
            Run the pipeline →
          </Link>
        </Panel>
        <Panel title="In scope">
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2">
              <ListChecks className="mt-0.5 size-4 shrink-0 text-success" />
              One small app with unit tests
            </li>
            <li className="flex gap-2">
              <ListChecks className="mt-0.5 size-4 shrink-0 text-success" />
              One CI/CD tool, registry, target
            </li>
          </ul>
        </Panel>
        <Panel title="Out of scope">
          <ul className="space-y-2 text-sm text-muted-foreground">
            {["Multi-region deployment", "Security scanning", "Service mesh", "Autoscaling"].map(
              (x) => (
                <li key={x} className="flex gap-2">
                  <Ban className="mt-0.5 size-4 shrink-0" />
                  {x}
                </li>
              ),
            )}
          </ul>
        </Panel>
        <Panel title="Deliverables">
          <ul className="space-y-2 text-sm">
            {[
              "Repo with pipeline as code",
              "A live green pipeline run",
              "Running, monitored deployment",
              "Report + 10–15 min demo",
            ].map((x) => (
              <li key={x} className="flex gap-2">
                <Package className="mt-0.5 size-4 shrink-0 text-primary" />
                {x}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
