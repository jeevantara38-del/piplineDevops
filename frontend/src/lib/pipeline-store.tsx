/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from "react";
import { getAllRuns, registerDynamicRun, type Run, type Status } from "@/lib/mock-data";

interface PipelineStoreValue {
  runsList: Run[];
  addRun: (run: Run) => void;
  lastSimStatus: Status | null;
  setLastSimStatus: (status: Status | null) => void;
}

const PipelineStoreContext = createContext<PipelineStoreValue | null>(null);

export function PipelineStoreProvider({ children }: { children: ReactNode }) {
  const [runsList, setRunsList] = useState<Run[]>(() => getAllRuns());
  const [lastSimStatus, setLastSimStatus] = useState<Status | null>(null);

  function addRun(run: Run) {
    registerDynamicRun(run);
    setRunsList((prev) => [run, ...prev]);
  }

  return (
    <PipelineStoreContext.Provider value={{ runsList, addRun, lastSimStatus, setLastSimStatus }}>
      {children}
    </PipelineStoreContext.Provider>
  );
}

export function usePipelineStore() {
  const ctx = useContext(PipelineStoreContext);
  if (!ctx) {
    return {
      runsList: getAllRuns(),
      addRun: (run: Run) => registerDynamicRun(run),
      lastSimStatus: null as Status | null,
      setLastSimStatus: () => {},
    };
  }
  return ctx;
}
