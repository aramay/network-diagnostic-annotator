export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  timestamp: string;
}

export type AnnotationStatus = "unreviewed" | "annotated";
export type TicketSeverity = "low" | "medium" | "high" | "critical";
export type RpkiStatus = "valid" | "invalid" | "not_found" | "unknown";
export type RootCauseCategory =
  | "rpki_invalid_or_hijack"
  | "bgp_path_or_peering_anomaly"
  | "interface_degradation"
  | "config_misconfiguration"
  | "hardware_fault"
  | "other";
export type EvidenceSource = "ticket" | "config" | "telemetry" | "routing";

export interface TicketSummary {
  ticket_id: string;
  title: string;
  severity: TicketSeverity;
  created_at: string;
  site: string;
  device_id: string;
  affected_prefix: string;
  annotation_status: AnnotationStatus;
  annotation_count: number;
}

export interface SupportTicket {
  ticket_id: string;
  title: string;
  summary: string;
  symptoms: string[];
  severity: TicketSeverity;
  created_at: string;
  incident_window_start: string;
  incident_window_end: string;
  site: string;
  device_id: string;
  affected_prefix: string;
}

export interface DeviceConfigSnapshot {
  device_id: string;
  hostname: string;
  role: string;
  captured_at: string;
  last_change_summary: string;
  last_changed_at: string;
  config_snippet: string;
}

export interface TelemetryPoint {
  timestamp: string;
  latency_ms: number;
  packet_loss_pct: number;
  interface_errors: number;
}

export interface TelemetrySeries {
  device_id: string;
  interface_name: string;
  points: TelemetryPoint[];
}

export interface RoutingSnapshot {
  prefix: string;
  origin_asn: number;
  rpki_status: RpkiStatus;
  rpki_detail: string;
  peer_count: number;
  observed_as_paths: string[];
  collector: string;
  captured_at: string;
}

export interface BgpUpdateEvent {
  timestamp: string;
  event_type: "announce" | "withdraw";
  prefix: string;
  peer_asn: number;
  as_path: number[];
  collector: string;
}

export interface RoutingContext {
  snapshot: RoutingSnapshot;
  update_events: BgpUpdateEvent[];
}

export interface EvidenceReference {
  source: EvidenceSource;
  detail: string;
}

export interface DiagnosticAnnotationCreate {
  root_cause_category: RootCauseCategory;
  evidence_references: EvidenceReference[];
  ruled_out_hypotheses: string[];
  reasoning: string;
  author?: string;
}

export interface DiagnosticAnnotation {
  annotation_id: string;
  ticket_id: string;
  revision: number;
  root_cause_category: RootCauseCategory;
  evidence_references: EvidenceReference[];
  ruled_out_hypotheses: string[];
  reasoning: string;
  author: string;
  created_at: string;
}

export interface DiagnosticContext {
  ticket: SupportTicket;
  device_config: DeviceConfigSnapshot;
  telemetry: TelemetrySeries;
  routing: RoutingContext;
  annotations: DiagnosticAnnotation[];
  annotation_status: AnnotationStatus;
}

export class ApiError extends Error {
  readonly status?: number;
  readonly cause?: unknown;

  constructor(message: string, options?: { status?: number; cause?: unknown }) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status;
    this.cause = options?.cause;
  }
}

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (!configured) {
    return "";
  }
  return configured.trim().replace(/\/+$/, "");
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isHealthResponse(value: unknown): value is HealthResponse {
  if (!isRecord(value)) {
    return false;
  }

  return (
    value.status === "ok" &&
    typeof value.service === "string" &&
    value.service.length > 0 &&
    typeof value.version === "string" &&
    value.version.length > 0 &&
    typeof value.timestamp === "string" &&
    value.timestamp.length > 0
  );
}

function isTicketSummary(value: unknown): value is TicketSummary {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.ticket_id === "string" &&
    typeof value.title === "string" &&
    typeof value.severity === "string" &&
    typeof value.created_at === "string" &&
    typeof value.site === "string" &&
    typeof value.device_id === "string" &&
    typeof value.affected_prefix === "string" &&
    (value.annotation_status === "unreviewed" || value.annotation_status === "annotated") &&
    typeof value.annotation_count === "number"
  );
}

function isDiagnosticAnnotation(value: unknown): value is DiagnosticAnnotation {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.annotation_id === "string" &&
    typeof value.ticket_id === "string" &&
    typeof value.revision === "number" &&
    typeof value.root_cause_category === "string" &&
    Array.isArray(value.evidence_references) &&
    Array.isArray(value.ruled_out_hypotheses) &&
    typeof value.reasoning === "string" &&
    typeof value.author === "string" &&
    typeof value.created_at === "string"
  );
}

function isDiagnosticContext(value: unknown): value is DiagnosticContext {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isRecord(value.ticket) &&
    typeof value.ticket.ticket_id === "string" &&
    isRecord(value.device_config) &&
    typeof value.device_config.device_id === "string" &&
    isRecord(value.telemetry) &&
    Array.isArray(value.telemetry.points) &&
    isRecord(value.routing) &&
    isRecord(value.routing.snapshot) &&
    Array.isArray(value.routing.update_events) &&
    Array.isArray(value.annotations) &&
    (value.annotation_status === "unreviewed" || value.annotation_status === "annotated")
  );
}

async function extractErrorDetail(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    if (!isRecord(body) || !("detail" in body)) {
      return null;
    }

    const { detail } = body;
    if (typeof detail === "string" && detail.trim().length > 0) {
      return detail.trim();
    }

    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) => {
          if (isRecord(item) && typeof item.msg === "string") {
            return item.msg;
          }
          return null;
        })
        .filter((msg): msg is string => msg !== null);
      if (messages.length > 0) {
        return messages.join("; ");
      }
    }
  } catch {
    // Response body is not valid JSON; fall back to HTTP status.
  }

  return null;
}

async function requestJson(
  path: string,
  options: {
    method: "GET" | "POST";
    body?: unknown;
    signal?: AbortSignal;
    contextLabel: string;
  },
): Promise<{ status: number; payload: unknown }> {
  const url = `${getApiBaseUrl()}${path}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error: unknown) {
    if (options.signal?.aborted || isAbortError(error)) {
      throw error;
    }
    throw new ApiError(
      "Unable to reach the backend API. Confirm that the FastAPI server is running.",
      { cause: error },
    );
  }

  if (!response.ok) {
    const statusLabel = response.statusText
      ? `${response.status} ${response.statusText}`
      : `${response.status}`;
    const detail = await extractErrorDetail(response);
    const message = detail
      ? `${options.contextLabel} failed (${statusLabel}): ${detail}`
      : `${options.contextLabel} failed with HTTP ${statusLabel}.`;
    throw new ApiError(message, { status: response.status });
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error: unknown) {
    throw new ApiError(`Backend returned malformed JSON for ${options.contextLabel.toLowerCase()}.`, {
      status: response.status,
      cause: error,
    });
  }

  return { status: response.status, payload };
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const { status, payload } = await requestJson("/api/v1/health", {
    method: "GET",
    signal,
    contextLabel: "Backend health check",
  });

  if (!isHealthResponse(payload)) {
    throw new ApiError("Backend health response did not match the expected contract.", {
      status,
    });
  }

  return payload;
}

export async function fetchTickets(
  status?: AnnotationStatus,
  signal?: AbortSignal,
): Promise<TicketSummary[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const { status: httpStatus, payload } = await requestJson(`/api/v1/tickets${query}`, {
    method: "GET",
    signal,
    contextLabel: "Ticket queue request",
  });

  if (!Array.isArray(payload) || !payload.every(isTicketSummary)) {
    throw new ApiError("Ticket queue response did not match the expected contract.", {
      status: httpStatus,
    });
  }

  return payload;
}

export async function fetchDiagnosticContext(
  ticketId: string,
  signal?: AbortSignal,
): Promise<DiagnosticContext> {
  const encodedId = encodeURIComponent(ticketId);
  const { status, payload } = await requestJson(`/api/v1/tickets/${encodedId}/context`, {
    method: "GET",
    signal,
    contextLabel: "Diagnostic context request",
  });

  if (!isDiagnosticContext(payload)) {
    throw new ApiError("Diagnostic context response did not match the expected contract.", {
      status,
    });
  }

  return payload;
}

export async function submitDiagnosticAnnotation(
  ticketId: string,
  body: DiagnosticAnnotationCreate,
  signal?: AbortSignal,
): Promise<DiagnosticAnnotation> {
  const encodedId = encodeURIComponent(ticketId);
  const { status, payload } = await requestJson(`/api/v1/tickets/${encodedId}/annotations`, {
    method: "POST",
    body,
    signal,
    contextLabel: "Annotation submission",
  });

  if (!isDiagnosticAnnotation(payload)) {
    throw new ApiError("Annotation response did not match the expected contract.", {
      status,
    });
  }

  return payload;
}
