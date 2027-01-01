import {
  AlertTriangle,
  Inbox,
  Loader2,
  MapPin,
  Network,
  RefreshCw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AnnotationStatus, TicketSummary } from "@/lib/api";
import {
  ANNOTATION_STATUS_BADGE_CLASSES,
  ANNOTATION_STATUS_LABELS,
  SEVERITY_BADGE_CLASSES,
  SEVERITY_LABELS,
  formatUtcTimestamp,
} from "@/lib/labels";
import { cn } from "@/lib/utils";

export type QueueFilter = "all" | AnnotationStatus;

interface IncidentQueueProps {
  tickets: TicketSummary[];
  status: "loading" | "loaded" | "error";
  errorMessage?: string | null;
  filter: QueueFilter;
  onFilterChange: (filter: QueueFilter) => void;
  selectedTicketId: string | null;
  onSelectTicket: (ticketId: string) => void;
  onRetry: () => void;
}

export function IncidentQueue({
  tickets,
  status,
  errorMessage,
  filter,
  onFilterChange,
  selectedTicketId,
  onSelectTicket,
  onRetry,
}: IncidentQueueProps) {
  const unreviewedCount = tickets.filter((t) => t.annotation_status === "unreviewed").length;
  const annotatedCount = tickets.filter((t) => t.annotation_status === "annotated").length;

  const filteredTickets =
    filter === "all"
      ? tickets
      : tickets.filter((ticket) => ticket.annotation_status === filter);

  const filterOptions: ReadonlyArray<{
    id: QueueFilter;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "All", count: tickets.length },
    { id: "unreviewed", label: "Unreviewed", count: unreviewedCount },
    { id: "annotated", label: "Annotated", count: annotatedCount },
  ];

  return (
    <section
      aria-label="Incident Queue"
      className="flex flex-col rounded-xl border bg-card shadow-xs overflow-hidden"
    >
      <div className="border-b px-4 py-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-semibold tracking-tight">Incident Queue</h2>
            <Badge variant="secondary" className="font-mono text-[11px]">
              {tickets.length}
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground"
            onClick={onRetry}
            disabled={status === "loading"}
            aria-label="Refresh incident queue"
          >
            <RefreshCw
              className={cn("size-3.5", status === "loading" && "animate-spin")}
              aria-hidden="true"
            />
          </Button>
        </div>

        <div
          role="group"
          aria-label="Filter incidents by annotation status"
          className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
        >
          {filterOptions.map((option) => {
            const isActive = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(option.id)}
                className={cn(
                  "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  isActive
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{option.label}</span>
                <span className="font-mono text-[10px] opacity-75">({option.count})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {status === "loading" && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Loading incidents...</span>
          </div>
        )}

        {status === "error" && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 space-y-3"
          >
            <div className="flex items-start gap-2 text-destructive">
              <AlertTriangle className="size-4 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1 text-xs">
                <p className="font-medium">Unable to load incident queue</p>
                <p className="text-muted-foreground">
                  {errorMessage ?? "An unexpected error occurred."}
                </p>
              </div>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={onRetry} className="w-full">
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Retry Queue</span>
            </Button>
          </div>
        )}

        {status === "loaded" && filteredTickets.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            <Inbox className="size-5 opacity-60" aria-hidden="true" />
            <p>
              {filter === "all"
                ? "No incidents available."
                : `No ${filter} incidents in the queue.`}
            </p>
          </div>
        )}

        {status === "loaded" &&
          filteredTickets.map((ticket) => {
            const isSelected = ticket.ticket_id === selectedTicketId;
            return (
              <button
                key={ticket.ticket_id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectTicket(ticket.ticket_id)}
                className={cn(
                  "w-full rounded-lg border p-3 text-left transition-all cursor-pointer space-y-2",
                  isSelected
                    ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                    : "border-border bg-background hover:border-foreground/25 hover:bg-muted/40",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {ticket.ticket_id}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]", SEVERITY_BADGE_CLASSES[ticket.severity])}
                    >
                      {SEVERITY_LABELS[ticket.severity]}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        ANNOTATION_STATUS_BADGE_CLASSES[ticket.annotation_status],
                      )}
                    >
                      {ANNOTATION_STATUS_LABELS[ticket.annotation_status]}
                      {ticket.annotation_count > 0 ? ` (${ticket.annotation_count})` : ""}
                    </Badge>
                  </div>
                </div>

                <p className="text-sm font-medium leading-snug text-foreground line-clamp-2">
                  {ticket.title}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3 shrink-0" aria-hidden="true" />
                    <span>{ticket.site}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Network className="size-3 shrink-0" aria-hidden="true" />
                    <span>{ticket.affected_prefix}</span>
                  </span>
                </div>

                <p className="font-mono text-[10px] text-muted-foreground">
                  {formatUtcTimestamp(ticket.created_at)}
                </p>
              </button>
            );
          })}
      </div>
    </section>
  );
}
