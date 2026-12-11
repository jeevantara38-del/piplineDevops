import { useCallback, useEffect, useRef, useState } from "react";
import { STAGES, stageLogs, type Status } from "@/lib/mock-data";

export interface SimCompletePayload {
  status: "success" | "failed";
  failedAt?: number;
  elapsedMs: number;
  stageDurations: number[];
}

export interface UsePipelineSimOptions {
  stepMs?: number;
  onComplete?: (payload: SimCompletePayload) => void;
}

export function usePipelineSim(options?: UsePipelineSimOptions) {
  const stepMs = options?.stepMs ?? 900;
  const onCompleteRef = useRef(options?.onComplete);
  onCompleteRef.current = options?.onComplete;

  const [states, setStates] = useState<Status[] | null>(null);
  const [failAt, setFailAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [stageDurations, setStageDurations] = useState<(number | null)[]>(() =>
    STAGES.map(() => null),
  );
  const [logs, setLogs] = useState<string[]>([]);

  const stepTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const logTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAll = useCallback(() => {
    if (stepTimer.current) {
      clearInterval(stepTimer.current);
      stepTimer.current = null;
    }
    if (tickTimer.current) {
      clearInterval(tickTimer.current);
      tickTimer.current = null;
    }
    logTimers.current.forEach((t) => clearTimeout(t));
    logTimers.current = [];
  }, []);

  useEffect(() => clearAll, [clearAll]);

  const appendStageLogs = useCallback((stageName: string, failed: boolean) => {
    const lines = stageLogs(stageName, failed);
    setLogs((prev) => [...prev, `[${stageName}]`]);
    lines.forEach((line, idx) => {
      const t = setTimeout(
        () => {
          setLogs((prev) => [...prev, `  ${line}`]);
        },
        (idx + 1) * 140,
      );
      logTimers.current.push(t);
    });
  }, []);

  const start = useCallback(
    (fail: boolean, customFailIndex?: number) => {
      clearAll();
      const f = fail ? (customFailIndex ?? 2) : null;
      setFailAt(f);
      setElapsedMs(0);
      const durations: (number | null)[] = STAGES.map(() => null);
      setStageDurations(durations);
      setLogs([`$ git push origin ${fail ? "demo/fail" : "main"}`]);

      const startedAt = Date.now();
      let i = 0;
      setStates(STAGES.map((_, k) => (k === 0 ? "running" : "queued")));
      appendStageLogs(STAGES[0], f === 0);

      tickTimer.current = setInterval(() => {
        setElapsedMs(Date.now() - startedAt);
      }, 100);

      stepTimer.current = setInterval(() => {
        const done = i;
        i += 1;
        const stageSec = Number(((stepMs + ((done * 137) % 300)) / 1000).toFixed(1));
        durations[done] = stageSec;
        setStageDurations([...durations]);

        setStates((prev) => {
          if (!prev) return prev;
          const next = [...prev];
          if (f === done) {
            next[done] = "failed";
            clearAll();
            const totalElapsed = Date.now() - startedAt;
            setElapsedMs(totalElapsed);
            onCompleteRef.current?.({
              status: "failed",
              failedAt: done,
              elapsedMs: totalElapsed,
              stageDurations: durations.filter((d): d is number => d !== null),
            });
            return next;
          }
          next[done] = "success";
          if (i < STAGES.length) {
            next[i] = "running";
            const stageName = STAGES[i];
            if (stageName) appendStageLogs(stageName, f === i);
          } else {
            clearAll();
            const totalElapsed = Date.now() - startedAt;
            setElapsedMs(totalElapsed);
            onCompleteRef.current?.({
              status: "success",
              elapsedMs: totalElapsed,
              stageDurations: durations.filter((d): d is number => d !== null),
            });
          }
          return next;
        });
      }, stepMs);
    },
    [appendStageLogs, clearAll, stepMs],
  );

  const overall: Status | null = !states
    ? null
    : states.includes("failed")
      ? "failed"
      : states.every((s) => s === "success")
        ? "success"
        : "running";

  return { states, overall, failAt, elapsedMs, stageDurations, logs, start };
}
