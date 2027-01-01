import type {
  AnnotationStatus,
  EvidenceSource,
  RootCauseCategory,
  RpkiStatus,
  TicketSeverity,
} from "@/lib/api";

export const SEVERITY_LABELS: Record<TicketSeverity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const SEVERITY_BADGE_CLASSES: Record<TicketSeverity, string> = {
  low: "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  high: "border-orange-500/30 bg-orange-500/10 text-orange-800 dark:text-orange-300",
  critical: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
};

export const ANNOTATION_STATUS_LABELS: Record<AnnotationStatus, string> = {
  unreviewed: "Unreviewed",
  annotated: "Annotated",
};

export const ANNOTATION_STATUS_BADGE_CLASSES: Record<AnnotationStatus, string> = {
  unreviewed: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  annotated: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

export const RPKI_STATUS_LABELS: Record<RpkiStatus, string> = {
  valid: "RPKI Valid",
  invalid: "RPKI Invalid",
  not_found: "RPKI Not Found",
  unknown: "RPKI Unknown",
};

export const RPKI_STATUS_BADGE_CLASSES: Record<RpkiStatus, string> = {
  valid: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  invalid: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
  not_found: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  unknown: "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
};

export const ROOT_CAUSE_LABELS: Record<RootCauseCategory, string> = {
  rpki_invalid_or_hijack: "RPKI Invalid / Route Hijack",
  bgp_path_or_peering_anomaly: "BGP Path / Peering Anomaly",
  interface_degradation: "Interface Degradation",
  config_misconfiguration: "Config Misconfiguration",
  hardware_fault: "Hardware Fault",
  other: "Other",
};

export const ROOT_CAUSE_OPTIONS: ReadonlyArray<{
  value: RootCauseCategory;
  label: string;
}> = [
  { value: "rpki_invalid_or_hijack", label: ROOT_CAUSE_LABELS.rpki_invalid_or_hijack },
  { value: "bgp_path_or_peering_anomaly", label: ROOT_CAUSE_LABELS.bgp_path_or_peering_anomaly },
  { value: "interface_degradation", label: ROOT_CAUSE_LABELS.interface_degradation },
  { value: "config_misconfiguration", label: ROOT_CAUSE_LABELS.config_misconfiguration },
  { value: "hardware_fault", label: ROOT_CAUSE_LABELS.hardware_fault },
  { value: "other", label: ROOT_CAUSE_LABELS.other },
];

export const EVIDENCE_SOURCE_LABELS: Record<EvidenceSource, string> = {
  ticket: "Ticket",
  config: "Device Config",
  telemetry: "Telemetry",
  routing: "Routing",
};

export const EVIDENCE_SOURCE_OPTIONS: ReadonlyArray<{
  value: EvidenceSource;
  label: string;
}> = [
  { value: "ticket", label: EVIDENCE_SOURCE_LABELS.ticket },
  { value: "config", label: EVIDENCE_SOURCE_LABELS.config },
  { value: "telemetry", label: EVIDENCE_SOURCE_LABELS.telemetry },
  { value: "routing", label: EVIDENCE_SOURCE_LABELS.routing },
];

export function formatUtcTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const seconds = String(date.getUTCSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} UTC`;
}

export function formatUtcTimeShort(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }

  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}
