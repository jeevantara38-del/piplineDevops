import type React from "react";
import { act, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { usePipelineSim } from "@/hooks/use-pipeline-sim";
import { findRunById, isAlertFiring, STAGES } from "@/lib/mock-data";
import { Route as RunDetailRoute } from "@/routes/runs/$runId";

describe("PipelineOps core behavior", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stops the simulated run at stage index 2 ("Unit tests") when a failing test is pushed', () => {
    const { result } = renderHook(() => usePipelineSim({ stepMs: 100 }));

    act(() => {
      result.current.start(true);
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(STAGES[2]).toBe("Unit tests");
    expect(result.current.failAt).toBe(2);
    expect(result.current.overall).toBe("failed");
    expect(result.current.states?.[0]).toBe("success");
    expect(result.current.states?.[1]).toBe("success");
    expect(result.current.states?.[2]).toBe("failed");
    expect(result.current.states?.[3]).toBe("queued");
  });

  it("fires the HighErrorRate alert only when error rate exceeds 5%", () => {
    expect(isAlertFiring(0.8)).toBe(false);
    expect(isAlertFiring(5.0)).toBe(false);
    expect(isAlertFiring(5.1)).toBe(true);
    expect(isAlertFiring(22.4)).toBe(true);
  });

  it('shows "Run not found" for an unknown run id', () => {
    expect(findRunById("999999")).toBeUndefined();

    const NotFound = RunDetailRoute.options.notFoundComponent as React.ComponentType | undefined;
    expect(NotFound).toBeDefined();
    if (NotFound) {
      const view = render(<NotFound />);
      expect(view.getByText(/Run not found/i)).toBeInTheDocument();
    }
  });
});
