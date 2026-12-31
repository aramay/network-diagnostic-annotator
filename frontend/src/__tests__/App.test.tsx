import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import App from "@/App";

const HEALTH_PAYLOAD = {
  status: "ok",
  service: "network-diagnostic-annotator-api",
  version: "0.1.0",
  timestamp: "2026-01-15T12:34:56Z",
} as const;

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

describe("<App />", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders the application shell and upcoming section placeholders", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(HEALTH_PAYLOAD));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      screen.getByRole("heading", { name: /network diagnostic annotator/i }),
    ).toBeInTheDocument();

    for (const section of [
      "Support Tickets",
      "Device Configs",
      "Telemetry",
      "Diagnostic Annotations",
    ]) {
      const button = screen.getByRole("button", { name: new RegExp(section, "i") });
      expect(button).toBeInTheDocument();
      expect(button).toBeDisabled();
    }

    await waitFor(() => {
      expect(screen.getByText(HEALTH_PAYLOAD.service)).toBeInTheDocument();
    });
  });

  it("shows a loading state while /api/v1/health is pending", () => {
    const pendingFetch = vi.fn(
      () =>
        new Promise<Response>(() => {
          // Intentionally unresolved to assert loading state.
        }),
    );
    vi.stubGlobal("fetch", pendingFetch);

    render(<App />);

    expect(pendingFetch).toHaveBeenCalledWith(
      "/api/v1/health",
      expect.objectContaining({ method: "GET" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(/checking backend availability/i);
    expect(screen.getByText(/checking api/i)).toBeInTheDocument();
  });

  it("transitions to healthy state displaying backend service, version, and timestamp on 200 OK", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(HEALTH_PAYLOAD));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(await screen.findByText(HEALTH_PAYLOAD.service)).toBeInTheDocument();
    expect(screen.getByText(HEALTH_PAYLOAD.version)).toBeInTheDocument();
    expect(screen.getByText(HEALTH_PAYLOAD.timestamp)).toBeInTheDocument();
    expect(screen.getByText(/api connected/i)).toBeInTheDocument();
    expect(screen.getByText(/^healthy$/i)).toBeInTheDocument();
  });

  it("transitions to offline state on network rejection and recovers when Retry succeeds", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(jsonResponse(HEALTH_PAYLOAD));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/backend service is currently unreachable/i);
    expect(alert).toHaveTextContent(/unable to reach the backend api/i);
    expect(screen.getByText(/api offline/i)).toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: /retry/i });
    await user.click(retryButton);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await screen.findByText(HEALTH_PAYLOAD.service)).toBeInTheDocument();
    expect(screen.getByText(HEALTH_PAYLOAD.version)).toBeInTheDocument();
    expect(screen.getByText(HEALTH_PAYLOAD.timestamp)).toBeInTheDocument();
    expect(screen.getByText(/api connected/i)).toBeInTheDocument();
  });

  it("transitions to offline state on non-2xx HTTP responses and recovers on Retry", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          { detail: "Service temporarily unavailable" },
          { status: 503, statusText: "Service Unavailable" },
        ),
      )
      .mockResolvedValueOnce(jsonResponse(HEALTH_PAYLOAD));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/503 service unavailable/i);

    await user.click(screen.getByRole("button", { name: /retry/i }));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await screen.findByText(HEALTH_PAYLOAD.service)).toBeInTheDocument();
    expect(screen.getByText(/api connected/i)).toBeInTheDocument();
  });
});
