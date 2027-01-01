import { useCallback, useEffect, useRef, useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { AnnotationPanel } from "@/components/workspace/AnnotationPanel";
import { ContextView } from "@/components/workspace/ContextView";
import { IncidentQueue, type QueueFilter } from "@/components/workspace/IncidentQueue";
import {
  ApiError,
  fetchDiagnosticContext,
  fetchHealth,
  fetchTickets,
  submitDiagnosticAnnotation,
  type DiagnosticAnnotationCreate,
  type DiagnosticContext,
  type HealthResponse,
  type TicketSummary,
} from "@/lib/api";

type HealthState =
  | { status: "loading" }
  | { status: "healthy"; data: HealthResponse }
  | { status: "error"; message: string };

type TicketsState =
  | { status: "loading"; data: TicketSummary[] }
  | { status: "loaded"; data: TicketSummary[] }
  | { status: "error"; data: TicketSummary[]; message: string };

type ContextState =
  | { status: "idle"; data: null }
  | { status: "loading"; data: null }
  | { status: "loaded"; data: DiagnosticContext }
  | { status: "error"; data: null; message: string };

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function App() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });
  const [ticketsState, setTicketsState] = useState<TicketsState>({
    status: "loading",
    data: [],
  });
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [contextState, setContextState] = useState<ContextState>({
    status: "idle",
    data: null,
  });

  const healthAbortRef = useRef<AbortController | null>(null);
  const ticketsAbortRef = useRef<AbortController | null>(null);
  const contextAbortRef = useRef<AbortController | null>(null);

  const checkHealth = useCallback(async () => {
    healthAbortRef.current?.abort();
    const controller = new AbortController();
    healthAbortRef.current = controller;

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

  const loadTickets = useCallback(async () => {
    ticketsAbortRef.current?.abort();
    const controller = new AbortController();
    ticketsAbortRef.current = controller;

    setTicketsState((prev) => ({ status: "loading", data: prev.data }));

    try {
      const tickets = await fetchTickets(undefined, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      setTicketsState({ status: "loaded", data: tickets });
      setSelectedTicketId((current) => {
        if (current && tickets.some((ticket) => ticket.ticket_id === current)) {
          return current;
        }
        return tickets.length > 0 ? tickets[0].ticket_id : null;
      });
    } catch (error: unknown) {
      if (controller.signal.aborted || isAbortError(error)) {
        return;
      }

      const message =
        error instanceof ApiError
          ? error.message
          : "Unexpected error while loading the incident queue.";
      setTicketsState({ status: "error", data: [], message });
    }
  }, []);

  const loadContext = useCallback(async (ticketId: string) => {
    contextAbortRef.current?.abort();
    const controller = new AbortController();
    contextAbortRef.current = controller;

    setContextState({ status: "loading", data: null });

    try {
      const context = await fetchDiagnosticContext(ticketId, controller.signal);
      if (!controller.signal.aborted) {
        setContextState({ status: "loaded", data: context });
      }
    } catch (error: unknown) {
      if (controller.signal.aborted || isAbortError(error)) {
        return;
      }

      const message =
        error instanceof ApiError
          ? error.message
          : "Unexpected error while loading diagnostic context.";
      setContextState({ status: "error", data: null, message });
    }
  }, []);

  useEffect(() => {
    void checkHealth();
    void loadTickets();

    return () => {
      healthAbortRef.current?.abort();
      ticketsAbortRef.current?.abort();
      contextAbortRef.current?.abort();
    };
  }, [checkHealth, loadTickets]);

  useEffect(() => {
    if (!selectedTicketId) {
      setContextState({ status: "idle", data: null });
      return;
    }

    void loadContext(selectedTicketId);
  }, [selectedTicketId, loadContext]);

  const handleRetryHealth = useCallback(() => {
    void checkHealth();
    if (ticketsState.status === "error") {
      void loadTickets();
    }
  }, [checkHealth, loadTickets, ticketsState.status]);

  const handleSubmitAnnotation = useCallback(
    async (payload: DiagnosticAnnotationCreate) => {
      if (!selectedTicketId) {
        throw new Error("No incident selected.");
      }

      const created = await submitDiagnosticAnnotation(selectedTicketId, payload);

      setContextState((prev) => {
        if (prev.status !== "loaded" || prev.data.ticket.ticket_id !== selectedTicketId) {
          return prev;
        }
        return {
          status: "loaded",
          data: {
            ...prev.data,
            annotation_status: "annotated",
            annotations: [...prev.data.annotations, created],
          },
        };
      });

      setTicketsState((prev) => ({
        ...prev,
        data: prev.data.map((ticket) =>
          ticket.ticket_id === selectedTicketId
            ? {
                ...ticket,
                annotation_status: "annotated",
                annotation_count: ticket.annotation_count + 1,
              }
            : ticket,
        ),
      }));
    },
    [selectedTicketId],
  );

  return (
    <AppShell
      connectionStatus={health.status}
      serviceInfo={health.status === "healthy" ? health.data : null}
      healthError={health.status === "error" ? health.message : null}
      onRetryHealth={handleRetryHealth}
    >
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[320px_minmax(0,1fr)_380px]">
        <div className="xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:flex xl:flex-col">
          <IncidentQueue
            tickets={ticketsState.data}
            status={ticketsState.status}
            errorMessage={ticketsState.status === "error" ? ticketsState.message : null}
            filter={queueFilter}
            onFilterChange={setQueueFilter}
            selectedTicketId={selectedTicketId}
            onSelectTicket={setSelectedTicketId}
            onRetry={() => void loadTickets()}
          />
        </div>

        <ContextView
          context={contextState.status === "loaded" ? contextState.data : null}
          status={contextState.status}
          errorMessage={contextState.status === "error" ? contextState.message : null}
          onRetry={() => {
            if (selectedTicketId) {
              void loadContext(selectedTicketId);
            }
          }}
        />

        <div className="xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <AnnotationPanel
            ticketId={selectedTicketId}
            annotations={contextState.status === "loaded" ? contextState.data.annotations : []}
            isLoadingContext={contextState.status === "loading"}
            onSubmitAnnotation={handleSubmitAnnotation}
          />
        </div>
      </div>
    </AppShell>
  );
}

export default App;
