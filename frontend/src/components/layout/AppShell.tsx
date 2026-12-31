import * as React from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FileCode2,
  LayoutDashboard,
  Loader2,
  Network,
  Ticket,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ConnectionStatus = "loading" | "healthy" | "error";

interface UpcomingSection {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const UPCOMING_SECTIONS: readonly UpcomingSection[] = [
  {
    id: "support-tickets",
    label: "Support Tickets",
    description: "Correlate incident reports & timelines",
    icon: Ticket,
  },
  {
    id: "device-configs",
    label: "Device Configs",
    description: "Inspect point-in-time device state",
    icon: FileCode2,
  },
  {
    id: "telemetry",
    label: "Telemetry",
    description: "Review synchronized routing & interface metrics",
    icon: Activity,
  },
  {
    id: "diagnostic-annotations",
    label: "Diagnostic Annotations",
    description: "Author structured root-cause reasoning",
    icon: ClipboardCheck,
  },
];

interface AppShellProps {
  connectionStatus: ConnectionStatus;
  children: React.ReactNode;
}

function ConnectionStatusBadge({ status }: { status: ConnectionStatus }) {
  if (status === "loading") {
    return (
      <Badge variant="secondary" className="gap-1.5 px-2.5 py-1" aria-live="polite">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        <span>Checking API</span>
      </Badge>
    );
  }

  if (status === "healthy") {
    return (
      <Badge
        variant="outline"
        className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-400"
        aria-live="polite"
      >
        <CheckCircle2 className="size-3.5" aria-hidden="true" />
        <span>API Connected</span>
      </Badge>
    );
  }

  return (
    <Badge variant="destructive" className="gap-1.5 px-2.5 py-1" aria-live="polite">
      <AlertCircle className="size-3.5" aria-hidden="true" />
      <span>API Offline</span>
    </Badge>
  );
}

export function AppShell({ connectionStatus, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-muted/30 text-foreground flex flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Network className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                  Network Diagnostic Annotator
                </h1>
                <Badge variant="secondary" className="hidden sm:inline-flex">
                  Diagnostic Workspace
                </Badge>
              </div>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Structured network incident correlation &amp; reasoning platform
              </p>
            </div>
          </div>

          <ConnectionStatusBadge status={connectionStatus} />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row lg:px-8">
        <aside className="w-full shrink-0 md:w-72">
          <nav
            aria-label="Workspace navigation"
            className="rounded-xl border bg-card p-3 shadow-xs space-y-5"
          >
            <div>
              <p className="px-2.5 pb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Workspace
              </p>
              <div
                aria-current="page"
                className="flex items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground"
              >
                <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                <span>System Overview</span>
              </div>
            </div>

            <div>
              <p className="px-2.5 pb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Upcoming Modules
              </p>
              <ul className="space-y-1.5">
                {UPCOMING_SECTIONS.map((section) => {
                  const Icon = section.icon;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className={cn(
                          "w-full rounded-lg border border-transparent px-3 py-2 text-left transition-colors",
                          "cursor-not-allowed opacity-70",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                            <Icon
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span>{section.label}</span>
                          </span>
                          <Badge variant="outline" className="text-[10px] font-normal">
                            Soon
                          </Badge>
                        </div>
                        <p className="mt-1 pl-6 text-xs text-muted-foreground">
                          {section.description}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">{children}</main>
      </div>
    </div>
  );
}
