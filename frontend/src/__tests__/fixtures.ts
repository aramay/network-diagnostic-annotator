import type {
  DiagnosticAnnotation,
  DiagnosticContext,
  HealthResponse,
  TicketSummary,
} from "@/lib/api";

export const HEALTH_FIXTURE: HealthResponse = {
  status: "ok",
  service: "network-diagnostic-annotator-api",
  version: "0.1.0",
  timestamp: "2026-01-15T12:34:56Z",
};

export const TICKETS_FIXTURE: TicketSummary[] = [
  {
    ticket_id: "INC-1001",
    title: "External reachability loss for 198.51.100.0/24 after invalid origin announcement",
    severity: "critical",
    created_at: "2026-01-15T10:15:00Z",
    site: "us-east-edge-01",
    device_id: "edge-rtr-01",
    affected_prefix: "198.51.100.0/24",
    annotation_status: "unreviewed",
    annotation_count: 0,
  },
  {
    ticket_id: "INC-1002",
    title: "Elevated packet loss and CRC errors on uplink et-0/0/1",
    severity: "high",
    created_at: "2026-01-15T09:00:00Z",
    site: "eu-west-core-02",
    device_id: "core-rtr-02",
    affected_prefix: "203.0.113.0/24",
    annotation_status: "annotated",
    annotation_count: 1,
  },
];

export const CONTEXT_INC_1001: DiagnosticContext = {
  ticket: {
    ticket_id: "INC-1001",
    title: "External reachability loss for 198.51.100.0/24 after invalid origin announcement",
    summary:
      "Customers behind 198.51.100.0/24 report abrupt external reachability loss and elevated RTT.",
    symptoms: [
      "External probes fail to reach 198.51.100.10 from multiple transit networks",
      "Latency spikes from 18 ms baseline to over 160 ms on surviving paths",
    ],
    severity: "critical",
    created_at: "2026-01-15T10:15:00Z",
    incident_window_start: "2026-01-15T10:00:00Z",
    incident_window_end: "2026-01-15T10:45:00Z",
    site: "us-east-edge-01",
    device_id: "edge-rtr-01",
    affected_prefix: "198.51.100.0/24",
  },
  device_config: {
    device_id: "edge-rtr-01",
    hostname: "edge-rtr-01.us-east.example.net",
    role: "border-router",
    captured_at: "2026-01-15T10:15:00Z",
    last_change_summary: "No configuration changes in the past 14 days",
    last_changed_at: "2026-01-01T08:00:00Z",
    config_snippet: [
      "router bgp 64512",
      " neighbor 192.0.2.1 remote-as 64520",
      " address-family ipv4 unicast",
      "  network 198.51.100.0/24",
    ].join("\n"),
  },
  telemetry: {
    device_id: "edge-rtr-01",
    interface_name: "et-0/0/0",
    points: [
      {
        timestamp: "2026-01-15T10:05:00Z",
        latency_ms: 18.2,
        packet_loss_pct: 0.0,
        interface_errors: 0,
      },
      {
        timestamp: "2026-01-15T10:15:00Z",
        latency_ms: 164.5,
        packet_loss_pct: 12.4,
        interface_errors: 0,
      },
      {
        timestamp: "2026-01-15T10:25:00Z",
        latency_ms: 172.0,
        packet_loss_pct: 14.8,
        interface_errors: 0,
      },
    ],
  },
  routing: {
    snapshot: {
      prefix: "198.51.100.0/24",
      origin_asn: 64599,
      rpki_status: "invalid",
      rpki_detail: "ROA expects AS64512 maxLength /24; observed unauthorized origin AS64599",
      peer_count: 142,
      observed_as_paths: ["3356 64520 64599", "174 64599"],
      collector: "route-views2",
      captured_at: "2026-01-15T10:16:00Z",
    },
    update_events: [],
  },
  annotations: [],
  annotation_status: "unreviewed",
};

export const CONTEXT_INC_1002: DiagnosticContext = {
  ticket: {
    ticket_id: "INC-1002",
    title: "Elevated packet loss and CRC errors on uplink et-0/0/1",
    summary: "Sustained 8% packet loss observed across eu-west-core-02 transit uplink.",
    symptoms: [
      "Customer voice traffic experiencing severe jitter",
      "Optical transceiver RX power degraded below threshold",
    ],
    severity: "high",
    created_at: "2026-01-15T09:00:00Z",
    incident_window_start: "2026-01-15T08:45:00Z",
    incident_window_end: "2026-01-15T09:30:00Z",
    site: "eu-west-core-02",
    device_id: "core-rtr-02",
    affected_prefix: "203.0.113.0/24",
  },
  device_config: {
    device_id: "core-rtr-02",
    hostname: "core-rtr-02.eu-west.example.net",
    role: "core-router",
    captured_at: "2026-01-15T09:00:00Z",
    last_change_summary: "Routine NTP server sync update",
    last_changed_at: "2026-01-10T04:00:00Z",
    config_snippet: [
      "interface et-0/0/1",
      " description transit-uplink-eu-west",
      " mtu 9192",
    ].join("\n"),
  },
  telemetry: {
    device_id: "core-rtr-02",
    interface_name: "et-0/0/1",
    points: [
      {
        timestamp: "2026-01-15T08:50:00Z",
        latency_ms: 11.4,
        packet_loss_pct: 0.1,
        interface_errors: 1,
      },
      {
        timestamp: "2026-01-15T09:00:00Z",
        latency_ms: 42.8,
        packet_loss_pct: 8.5,
        interface_errors: 312,
      },
    ],
  },
  routing: {
    snapshot: {
      prefix: "203.0.113.0/24",
      origin_asn: 64512,
      rpki_status: "valid",
      rpki_detail: "ROA matches AS64512 maxLength /24",
      peer_count: 210,
      observed_as_paths: ["1299 64512", "3356 64512"],
      collector: "route-views.amsix",
      captured_at: "2026-01-15T09:01:00Z",
    },
    update_events: [],
  },
  annotations: [
    {
      annotation_id: "ann-0001",
      ticket_id: "INC-1002",
      revision: 1,
      root_cause_category: "interface_degradation",
      evidence_references: [
        { source: "telemetry", detail: "312 interface CRC errors coinciding with 8.5% loss" },
      ],
      ruled_out_hypotheses: ["External BGP routing healthy with RPKI valid"],
      reasoning: "Physical layer degradation on et-0/0/1 caused packet loss while BGP stayed clean.",
      author: "network-engineer",
      created_at: "2026-01-15T09:20:00Z",
    },
  ],
  annotation_status: "annotated",
};

export const CREATED_ANNOTATION_INC_1001: DiagnosticAnnotation = {
  annotation_id: "ann-0002",
  ticket_id: "INC-1001",
  revision: 1,
  root_cause_category: "rpki_invalid_or_hijack",
  evidence_references: [
    { source: "routing", detail: "RouteViews shows RPKI invalid with origin AS64599" },
  ],
  ruled_out_hypotheses: ["Local edge-rtr-01 config unchanged for 14 days"],
  reasoning:
    "Unauthorized origin AS64599 triggered RPKI invalid state and blackholed external traffic.",
  author: "oncall-engineer",
  created_at: "2026-01-15T10:30:00Z",
};
