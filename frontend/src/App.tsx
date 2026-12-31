import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
  Server,
  Tag,
} from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiError, fetchHealth, type HealthResponse } from "@/lib/api";

type HealthState =
  | { status: "loading" }
  | { status: "healthy"; data: HealthResponse }
  | { status: "error"; message: string };

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function App() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });
  const abortControllerRef = useRef<AbortController | null>(null);

  const checkHealth = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setHealth({ status: "loading" });

    try {
      const data = await fetchHealth(controller.signal);
      if (!controller.signal.aborted) {
        setHealth({ status: "healthy", data });
      }
    } catch (error: unknown) {
      if (controller.signal.aborted || isAbortError(error)) {
        return;
      }

      const message =
        error instanceof ApiError
          ? error.message
          : "Unexpected error while verifying backend availability.";
      setHealth({ status: "error", message });
    }
  }, []);

  useEffect(() => {
    void checkHealth();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [checkHealth]);

  return (
    <AppShell connectionStatus={health.status}>
      <section className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">System Overview</h2>
        <p className="text-sm text-muted-foreground">
          Verify live connectivity between the frontend workspace and the FastAPI diagnostic
          backend before upcoming incident annotation modules are enabled.
        </p>
      </section>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1.5">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Server className="size-5 text-muted-foreground" aria-hidden="true" />
              <span>Backend Service Status</span>
            </CardTitle>
            <CardDescription>
              Live health verification via <code className="font-mono text-xs">GET /api/v1/health</code>
            </CardDescription>
          </div>

          {health.status === "healthy" && (
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              <span>Healthy</span>
            </Badge>
          )}
          {health.status === "error" && (
            <Badge variant="destructive">
              <AlertTriangle className="size-3.5" aria-hidden="true" />
              <span>Offline</span>
            </Badge>
          )}
          {health.status === "loading" && (
            <Badge variant="secondary">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              <span>Checking</span>
            </Badge>
          )}
        </CardHeader>

        <CardContent>
          {health.status === "loading" && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-3 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 shrink-0 animate-spin text-foreground" aria-hidden="true" />
              <span>Checking backend availability...</span>
            </div>
          )}

          {health.status === "healthy" && (
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border bg-muted/30 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <Server className="size-3.5" aria-hidden="true" />
                  <span>Service</span>
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-medium text-foreground break-all">
                  {health.data.service}
                </dd>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <Tag className="size-3.5" aria-hidden="true" />
                  <span>Version</span>
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-medium text-foreground">
                  {health.data.version}
                </dd>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden="true" />
                  <span>Timestamp (UTC)</span>
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-medium text-foreground break-all">
                  {health.data.timestamp}
                </dd>
              </div>
            </dl>
          )}

          {health.status === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 space-y-2"
            >
              <p className="text-sm font-medium text-destructive">
                Backend service is currently unreachable
              </p>
              <p className="text-sm text-muted-foreground">{health.message}</p>
              <p className="text-xs text-muted-foreground">
                Ensure the local FastAPI backend is running on{" "}
                <code className="font-mono">http://127.0.0.1:8000</code>, then select Retry to
                re-check connectivity.
              </p>
            </div>
          )}
        </CardContent>

        <CardFooter className="justify-between gap-4 border-t pt-4">
          <p className="text-xs text-muted-foreground">
            {health.status === "healthy"
              ? "Frontend-to-backend REST contract verified."
              : health.status === "loading"
                ? "Waiting for health response..."
                : "Live workspace features require an active backend connection."}
          </p>

          {health.status === "error" ? (
            <Button type="button" onClick={() => void checkHealth()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={health.status === "loading"}
              onClick={() => void checkHealth()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Re-check</span>
            </Button>
          )}
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Layers className="size-4 text-muted-foreground" aria-hidden="true" />
            <span>Phase 1 Foundation Scope</span>
          </CardTitle>
          <CardDescription>
            This foundation establishes the local monorepo architecture, design system primitives,
            and typed health contract.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Upcoming phases will populate the navigation modules with multi-source network incident
          views, synchronized telemetry timelines, point-in-time configuration comparisons, and
          structured ML diagnostic annotation workflows.
        </CardContent>
      </Card>
    </AppShell>
  );
}

export default App;
