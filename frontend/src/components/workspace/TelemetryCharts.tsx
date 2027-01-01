import { Activity } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TelemetrySeries } from "@/lib/api";
import { formatUtcTimeShort } from "@/lib/labels";

interface TelemetryChartsProps {
  telemetry: TelemetrySeries;
  incidentTimestamp: string;
}

interface ChartDatum {
  timeLabel: string;
  timestamp: string;
  latency_ms: number;
  packet_loss_pct: number;
  interface_errors: number;
}

function findClosestTimeLabel(points: ChartDatum[], targetIso: string): string | null {
  if (points.length === 0) {
    return null;
  }

  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) {
    return null;
  }

  let closestLabel = points[0].timeLabel;
  let smallestDiff = Number.POSITIVE_INFINITY;

  for (const point of points) {
    const pointMs = Date.parse(point.timestamp);
    if (Number.isNaN(pointMs)) {
      continue;
    }
    const diff = Math.abs(pointMs - targetMs);
    if (diff < smallestDiff) {
      smallestDiff = diff;
      closestLabel = point.timeLabel;
    }
  }

  return closestLabel;
}

export function TelemetryCharts({ telemetry, incidentTimestamp }: TelemetryChartsProps) {
  const chartData: ChartDatum[] = telemetry.points.map((point) => ({
    timeLabel: formatUtcTimeShort(point.timestamp),
    timestamp: point.timestamp,
    latency_ms: point.latency_ms,
    packet_loss_pct: point.packet_loss_pct,
    interface_errors: point.interface_errors,
  }));

  const onsetLabel = findClosestTimeLabel(chartData, incidentTimestamp);
  const peakLatency = chartData.reduce((max, item) => Math.max(max, item.latency_ms), 0);
  const peakPacketLoss = chartData.reduce((max, item) => Math.max(max, item.packet_loss_pct), 0);
  const totalInterfaceErrors = chartData.reduce((sum, item) => sum + item.interface_errors, 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="size-4 text-muted-foreground" aria-hidden="true" />
          <span>Data-Plane Telemetry</span>
        </CardTitle>
        <CardDescription className="font-mono text-xs">
          {telemetry.device_id} · {telemetry.interface_name} · Onset marker at{" "}
          {formatUtcTimeShort(incidentTimestamp)} UTC
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Peak Latency
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
              {peakLatency.toFixed(1)} ms
            </dd>
          </div>
          <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Peak Packet Loss
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
              {peakPacketLoss.toFixed(2)}%
            </dd>
          </div>
          <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Total Interface Errors
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-foreground">
              {totalInterfaceErrors}
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Latency (ms)</span>
              <span className="text-muted-foreground">UTC (HH:MM)</span>
            </div>
            <div className="h-44 w-full rounded-lg border bg-background p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.35} />
                  <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={42} unit="ms" />
                  <Tooltip />
                  {onsetLabel && (
                    <ReferenceLine
                      x={onsetLabel}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      label={{ value: "Onset", position: "top", fill: "#dc2626", fontSize: 10 }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="latency_ms"
                    name="Latency"
                    unit=" ms"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Packet Loss (%)</span>
              <span className="text-muted-foreground">UTC (HH:MM)</span>
            </div>
            <div className="h-44 w-full rounded-lg border bg-background p-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.35} />
                  <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={42} unit="%" />
                  <Tooltip />
                  {onsetLabel && (
                    <ReferenceLine
                      x={onsetLabel}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      label={{ value: "Onset", position: "top", fill: "#dc2626", fontSize: 10 }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="packet_loss_pct"
                    name="Packet Loss"
                    unit="%"
                    stroke="#d97706"
                    fill="#f59e0b"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Interface Errors</span>
              <span className="text-muted-foreground">UTC (HH:MM)</span>
            </div>
            <div className="h-44 w-full rounded-lg border bg-background p-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.35} />
                  <XAxis dataKey="timeLabel" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={42} allowDecimals={false} />
                  <Tooltip />
                  {onsetLabel && (
                    <ReferenceLine
                      x={onsetLabel}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      label={{ value: "Onset", position: "top", fill: "#dc2626", fontSize: 10 }}
                    />
                  )}
                  <Bar
                    dataKey="interface_errors"
                    name="Interface Errors"
                    fill="#dc2626"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
