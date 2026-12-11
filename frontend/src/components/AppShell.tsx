import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  GitBranch,
  Rocket,
  Activity,
  Layers,
  CalendarRange,
  FileText,
  Terminal,
  Menu,
  X,
  Search,
  ArrowUp,
  Database,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, shortcut: "G O" },
  { to: "/runs", label: "Pipeline runs", icon: GitBranch, shortcut: "G R" },
  { to: "/deployment", label: "Deployment", icon: Rocket, shortcut: "G D" },
  { to: "/monitoring", label: "Monitoring", icon: Activity, shortcut: "G M" },
  { to: "/stack", label: "Tech stack", icon: Layers, shortcut: "G S" },
  { to: "/roadmap", label: "Roadmap", icon: CalendarRange, shortcut: "G W" },
  { to: "/report", label: "Report & demo", icon: FileText, shortcut: "G P" },
] as const;

function isRouteActive(pathname: string, to: string) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

function currentLabel(pathname: string) {
  const found = NAV_ITEMS.find((item) => isRouteActive(pathname, item.to));
  return found?.label ?? "PipelineOps";
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (st) => st.location.pathname });
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [showTop, setShowTop] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [path]);

  // Global keyboard shortcuts: Cmd/Ctrl+K and Escape for mobile drawer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === "Escape" && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // Scroll progress bar & back-to-top visibility
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      const pct = total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0;
      setScrollPct(pct);
      setShowTop(window.scrollY > 240);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);

  const pageTitle = currentLabel(path);

  return (
    <div className="scanline grid-bg min-h-screen bg-background text-foreground md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      {/* Scroll progress bar */}
      <div
        aria-hidden="true"
        className="no-print fixed left-0 top-0 z-50 h-0.5 bg-primary transition-[width] duration-150"
        style={{ width: `${scrollPct}%` }}
      />

      {/* Mobile compact sticky header (< md) */}
      <header className="no-print sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-border bg-sidebar/95 px-3 py-2.5 backdrop-blur md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-1.5 rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Terminal className="glow size-4 rounded-sm text-primary" />
            <span className="font-mono text-sm font-semibold">PipelineOps</span>
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="truncate font-mono text-xs text-primary">{pageTitle}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-sm border border-success/30 bg-success/10 px-1.5 py-0.5 font-mono text-[10px] text-success">
            <span className="inline-block size-1.5 animate-pulse rounded-full bg-success" />
            prod · healthy
          </span>
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label="Open command palette"
            className="inline-flex size-8 items-center justify-center rounded-sm border border-border bg-background/60 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <Search className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="inline-flex size-8 items-center justify-center rounded-sm border border-border bg-background/60 text-foreground transition-colors hover:bg-sidebar-accent"
          >
            {drawerOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </header>

      {/* Mobile slide-in navigation drawer */}
      {drawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            id="mobile-nav-drawer"
            className="drawer-enter relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-sidebar shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <div className="flex items-center gap-2">
                <Terminal className="glow size-5 rounded-sm text-primary" />
                <span className="cursor-blink font-mono font-semibold">PipelineOps</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex size-8 items-center justify-center rounded-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="px-4 pt-3">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-warning/30 bg-warning/10 px-2 py-0.5 font-mono text-[11px] text-warning">
                <Database className="size-3" />
                sample data
              </span>
            </div>

            <nav
              className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
              aria-label="Main navigation"
            >
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
                const active = isRouteActive(path, to);
                return (
                  <Link
                    key={to}
                    to={to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors",
                      active
                        ? "bg-sidebar-accent font-medium text-primary"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="nav-indicator absolute inset-y-1.5 left-0 w-1 rounded-r bg-primary shadow-[0_0_10px_var(--primary)]"
                      />
                    )}
                    <Icon className="size-4 shrink-0" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-border px-4 py-3 font-mono text-xs text-muted-foreground">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-success">
                  <span className="inline-block size-2 animate-pulse rounded-full bg-success" />
                  prod · healthy
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setCmdOpen(true);
                  }}
                  className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] hover:border-primary/50 hover:text-foreground"
                >
                  ⌘K
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop sidebar (>= md) */}
      <aside className="no-print hidden border-r border-border bg-sidebar md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="flex items-center justify-between px-5 py-5">
          <Link to="/" className="flex items-center gap-2 rounded-sm">
            <Terminal className="glow size-5 rounded-sm text-primary" />
            <span className="cursor-blink font-mono font-semibold">PipelineOps</span>
          </Link>
        </div>

        <div className="mb-3 px-4">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="flex w-full items-center justify-between rounded-sm border border-border bg-background/60 px-2.5 py-1.5 font-mono text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            <span className="flex items-center gap-2">
              <Search className="size-3.5" />
              Jump to page…
            </span>
            <kbd className="rounded-sm border border-border bg-muted px-1.5 py-0.5 text-[10px]">
              ⌘K
            </kbd>
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 pb-3" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = isRouteActive(path, to);
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent font-medium text-primary"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="nav-indicator absolute inset-y-1.5 left-0 w-1 rounded-r bg-primary shadow-[0_0_10px_var(--primary)]"
                  />
                )}
                <Icon className="size-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border px-5 py-4 font-mono text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 animate-pulse rounded-full bg-success" />
            <span>prod · healthy</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-sm border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] text-warning">
            <Database className="size-3" />
            sample data
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-col">
        {/* Top utility bar on desktop showing sample data chip & quick jump */}
        <div className="no-print hidden items-center justify-between border-b border-border/60 bg-background/70 px-10 py-2.5 backdrop-blur-sm md:flex">
          <p className="font-mono text-xs text-muted-foreground">
            workspace / <span className="text-foreground">{pageTitle.toLowerCase()}</span>
          </p>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-warning/30 bg-warning/10 px-2 py-0.5 font-mono text-[11px] text-warning">
              <Database className="size-3" />
              sample data · front-end only
            </span>
          </div>
        </div>

        <main
          key={path}
          className="page-enter mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-5 sm:py-8 md:px-10"
        >
          {children}
        </main>
      </div>

      {/* Back to top floating button */}
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="no-print fixed bottom-5 right-5 z-40 inline-flex size-10 items-center justify-center rounded-full border border-primary/50 bg-sidebar/95 text-primary shadow-lg backdrop-blur transition-transform hover:-translate-y-0.5 hover:bg-primary hover:text-primary-foreground"
        >
          <ArrowUp className="size-4" />
        </button>
      )}

      {/* Command Palette (Cmd+K / Ctrl+K) */}
      <CommandDialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <CommandInput placeholder="Jump to any PipelineOps page…" />
        <CommandList>
          <CommandEmpty>No matching pages found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <CommandItem
                key={to}
                value={label}
                onSelect={() => {
                  setCmdOpen(false);
                  void navigate({ to });
                }}
              >
                <Icon className="mr-2 size-4 text-primary" />
                <span>{label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}
