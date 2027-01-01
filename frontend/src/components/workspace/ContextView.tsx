import {
  AlertTriangle,
  Clock,
  FileCode2,
  Globe,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Ticket,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TelemetryCharts } from "@/components/workspace/TelemetryCharts";
import type { DiagnosticContext } from "@/lib/api";
import {
  ANNOTATION_STATUS_BADGE_CLASSES,
  ANNOTATION_STATUS_LABELS,
  RPKI_STATUS_BADGE_CLASSES,
  RPKI_STATUS_LABELS,
  SEVERITY_BADGE_CLASSES,
  SEVERITY_LABELS,
  formatUtcTimestamp,
} from "@/lib/labels";
import { cn } from "@/lib/utils";

interface ContextViewProps {
  context: DiagnosticContext | null;
  status: "idle" | "loading" | "loaded" | "error";
  errorMessage?: string | null;
  onRetry: () => void;
}

export function ContextView({
  context,
  status,
  errorMessage,
  onRetry,
}: ContextViewProps) {
  if (status === "idle") {
    return (
      <section
        aria-label="Correlated Context View"
        className="flex min-h-80 items-center justify-center rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground"
      >
        Select an incident from the queue to inspect correlated ticket, telemetry, device
        configuration, and external routing data.
      </section>
    );
  }

  if (status === "loading") {
    return (
      <section
        aria-label="Correlated Context View"
        className="flex min-h-80 items-center justify-center rounded-xl border bg-card p-8"
      >
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin text-foreground" aria-hidden="true" />
          <span>Loading diagnostic context...</span>
        </div>
      </section>
    );
  }

  if (status === "error" || !context) {
    return (
      <section aria-label="Correlated Context View">
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 space-y-3"
        >
          <div className="flex items-start gap-2.5 text-destructive">
            <AlertTriangle className="size-5 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">Failed to load diagnostic context</h2>
              <p className="text-sm text-muted-foreground">
                {errorMessage ?? "Unable to retrieve incident details from the backend."}
              </p>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>Retry Context</span>
          </Button>
        </div>
      </section>
    );
  }

  const { ticket, device_config: deviceConfig, telemetry, routing } = context;
  const { snapshot, update_events: updateEvents } = routing;

  return (
    <section aria-label="Correlated Context View" className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Ticket className="size-4 text-muted-foreground" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold text-muted-foreground">
                  {ticket.ticket_id}
                </span>
                <Badge
                  variant="outline"
                  className={cn(SEVERITY_BADGE_CLASSES[ticket.severity])}
                >
                  {SEVERITY_LABELS[ticket.severity]}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(ANNOTATION_STATUS_BADGE_CLASSES[context.annotation_status])}
                >
                  {ANNOTATION_STATUS_LABELS[context.annotation_status]}
                </Badge>
              </div>
              <CardTitle className="text-lg leading-snug">{ticket.title}</CardTitle>
            </div>
          </div>
          <CardDescription className="text-sm text-foreground/85 pt-1">
            {ticket.summary}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Site
              </dt>
              <dd className="mt-0.5 text-sm font-medium">{ticket.site}</dd>
            </div>
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Device
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-medium">{ticket.device_id}</dd>
            </div>
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Affected Prefix
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-medium">{ticket.affected_prefix}</dd>
            </div>
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Incident Onset
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-medium">
                {formatUtcTimestamp(ticket.created_at)}
              </dd>
            </div>
          </dl>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Incident window:{" "}
              <span className="font-mono text-foreground">
                {formatUtcTimestamp(ticket.incident_window_start)}
              </span>{" "}
              to{" "}
              <span className="font-mono text-foreground">
                {formatUtcTimestamp(ticket.incident_window_end)}
              </span>
            </span>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Reported Symptoms
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
              {ticket.symptoms.map((symptom, index) => (
                <li key={`${ticket.ticket_id}-symptom-${index}`}>{symptom}</li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <TelemetryCharts telemetry={telemetry} incidentTimestamp={ticket.created_at} />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileCode2 className="size-4 text-muted-foreground" aria-hidden="true" />
            <span>Point-in-Time Device Configuration</span>
          </CardTitle>
          <CardDescription>
            <span className="font-mono text-xs text-foreground">{deviceConfig.hostname}</span> (
            {deviceConfig.role}) · Captured {formatUtcTimestamp(deviceConfig.captured_at)}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="rounded-lg border bg-muted/30 px-3 py-2.5 text-xs space-y-1">
            <p className="font-medium text-foreground">
              Last Change: <span className="font-normal">{deviceConfig.last_change_summary}</span>
            </p>
            <p className="font-mono text-muted-foreground">
              Changed at {formatUtcTimestamp(deviceConfig.last_changed_at)}
            </p>
          </div>

          <pre className="overflow-x-auto rounded-lg border bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
            <code>{deviceConfig.config_snippet}</code>
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="size-4 text-muted-foreground" aria-hidden="true" />
              <span>External Routing Snapshot</span>
            </CardTitle>
            <Badge
              variant="outline"
              className={cn(RPKI_STATUS_BADGE_CLASSES[snapshot.rpki_status])}
            >
              {RPKI_STATUS_LABELS[snapshot.rpki_status]}
            </Badge>
          </div>
          <CardDescription className="font-mono text-xs">
            Collector {snapshot.collector} · Captured {formatUtcTimestamp(snapshot.captured_at)}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Prefix
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold">{snapshot.prefix}</dd>
            </div>
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Origin ASN
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold">AS{snapshot.origin_asn}</dd>
            </div>
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Peer Visibility
              </dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold">
                {snapshot.peer_count} peers
              </dd>
            </div>
          </dl>

          <div className="rounded-lg border bg-muted/30 px-3 py-2.5 text-xs">
            <span className="font-medium text-foreground">RPKI Validation Detail: </span>
            <span className="text-muted-foreground">{snapshot.rpki_detail}</span>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Observed AS Paths
            </h3>
            <ul className="space-y-1">
              {snapshot.observed_as_paths.map((asPath, index) => (
                <li
                  key={`${snapshot.prefix}-path-${index}`}
                  className="rounded-md border bg-muted/20 px-2.5 py-1.5 font-mono text-xs text-foreground"
                >
                  {asPath}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {updateEvents.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="size-4 text-muted-foreground" aria-hidden="true" />
              <span>BGP Update Timeline</span>
            </CardTitle>
            <CardDescription>
              Historical BGP announcements and withdrawals correlated to the incident window
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {updateEvents.map((event, index) => (
                <li
                  key={`${event.timestamp}-${event.peer_asn}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant={event.event_type === "withdraw" ? "destructive" : "secondary"}>
                      {event.event_type}
                    </Badge>
                    <span className="font-mono">{event.prefix}</span>
                    <span className="font-mono text-muted-foreground">
                      AS Path: {event.as_path.join(" ")}
                    </span>
                  </div>
                  <span className="font-mono text-muted-foreground">
                    {formatUtcTimestamp(event.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
