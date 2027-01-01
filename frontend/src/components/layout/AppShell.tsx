import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Network,
  RefreshCw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { HealthResponse } from "@/lib/api";

export type ConnectionStatus = "loading" | "healthy" | "error";

interface AppShellProps {
  connectionStatus: ConnectionStatus;
  serviceInfo?: HealthResponse | null;
  healthError?: string | null;
  onRetryHealth?: () => void;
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

export function AppShell({
  connectionStatus,
  serviceInfo,
  healthError,
  onRetryHealth,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-muted/30 text-foreground flex flex-col">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-[1680px] items-center justify-between gap-4 px-4 sm:px-6">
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
                Cross-layer network incident correlation &amp; structured root-cause annotation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {connectionStatus === "healthy" && serviceInfo && (
              <span className="hidden font-mono text-xs text-muted-foreground md:inline">
                {serviceInfo.service} v{serviceInfo.version}
              </span>
            )}
            <ConnectionStatusBadge status={connectionStatus} />
          </div>
        </div>
      </header>

      {connectionStatus === "error" && (
        <div
          role="alert"
          className="border-b border-destructive/30 bg-destructive/10 text-destructive"
        >
          <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm sm:px-6">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <p className="truncate sm:whitespace-normal">
                <span className="font-medium">Backend service is unreachable.</span>{" "}
                {healthError ?? "Confirm the local FastAPI server is running."}
              </p>
            </div>
            {onRetryHealth && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-destructive/40 bg-background text-foreground hover:bg-destructive/10"
                onClick={onRetryHealth}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-4 sm:px-6">
        {children}
      </main>
    </div>
  );
}
