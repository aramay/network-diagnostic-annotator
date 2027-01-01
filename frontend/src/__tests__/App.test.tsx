import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import {
  CONTEXT_INC_1001,
  CONTEXT_INC_1002,
  CREATED_ANNOTATION_INC_1001,
  HEALTH_FIXTURE,
  TICKETS_FIXTURE,
} from "@/__tests__/fixtures";

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.toString();
  }
  return input.url;
}

function createWorkspaceFetchMock(overrides?: {
  onPostAnnotation?: (url: string, init?: RequestInit) => Promise<Response>;
}) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = getRequestUrl(input);
    const method = init?.method ?? "GET";

    if (url === "/api/v1/health" && method === "GET") {
      return jsonResponse(HEALTH_FIXTURE);
    }

    if (url === "/api/v1/tickets" && method === "GET") {
      return jsonResponse(TICKETS_FIXTURE);
    }

    if (url === "/api/v1/tickets/INC-1001/context" && method === "GET") {
      return jsonResponse(CONTEXT_INC_1001);
    }

    if (url === "/api/v1/tickets/INC-1002/context" && method === "GET") {
      return jsonResponse(CONTEXT_INC_1002);
    }

    if (url === "/api/v1/tickets/INC-1001/annotations" && method === "POST") {
      if (overrides?.onPostAnnotation) {
        return overrides.onPostAnnotation(url, init);
      }
      return jsonResponse(CREATED_ANNOTATION_INC_1001, { status: 201 });
    }

    return jsonResponse({ detail: `Unhandled route: ${method} ${url}` }, { status: 404 });
  });
}

describe("<App /> Milestone 1 Diagnostic Workspace", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("displays live API health status and recovers from an offline state on Retry", async () => {
    const user = userEvent.setup();
    let healthAttempt = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = getRequestUrl(input);
      if (url === "/api/v1/health") {
        healthAttempt += 1;
        if (healthAttempt === 1) {
          throw new TypeError("Failed to fetch");
        }
        return jsonResponse(HEALTH_FIXTURE);
      }
      if (url === "/api/v1/tickets") {
        return jsonResponse(TICKETS_FIXTURE);
      }
      if (url === "/api/v1/tickets/INC-1001/context") {
        return jsonResponse(CONTEXT_INC_1001);
      }
      return jsonResponse({ detail: "Not found" }, { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      screen.getByRole("heading", { name: /network diagnostic annotator/i }),
    ).toBeInTheDocument();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/backend service is unreachable/i);
    expect(screen.getByText(/api offline/i)).toBeInTheDocument();

    await user.click(within(alert).getByRole("button", { name: /retry/i }));

    expect(await screen.findByText(/api connected/i)).toBeInTheDocument();
    expect(screen.getByText(/network-diagnostic-annotator-api v0\.1\.0/i)).toBeInTheDocument();
  });

  it("loads and filters the Incident Queue by All, Unreviewed, and Annotated", async () => {
    const user = userEvent.setup();
    const fetchMock = createWorkspaceFetchMock();
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const queue = screen.getByRole("region", { name: /incident queue/i });
    expect(await within(queue).findByText("INC-1001")).toBeInTheDocument();
    expect(within(queue).getByText("INC-1002")).toBeInTheDocument();

    await user.click(within(queue).getByRole("button", { name: /^unreviewed/i }));
    expect(within(queue).getByText("INC-1001")).toBeInTheDocument();
    expect(within(queue).queryByText("INC-1002")).not.toBeInTheDocument();

    await user.click(within(queue).getByRole("button", { name: /^annotated/i }));
    expect(within(queue).getByText("INC-1002")).toBeInTheDocument();
    expect(within(queue).queryByText("INC-1001")).not.toBeInTheDocument();

    await user.click(within(queue).getByRole("button", { name: /^all/i }));
    expect(within(queue).getByText("INC-1001")).toBeInTheDocument();
    expect(within(queue).getByText("INC-1002")).toBeInTheDocument();
  });

  it("renders correlated context for a selected incident and hides BGP Update Timeline when update_events is empty", async () => {
    const user = userEvent.setup();
    const fetchMock = createWorkspaceFetchMock();
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const contextRegion = screen.getByRole("region", { name: /correlated context view/i });
    expect(
      await within(contextRegion).findByText(/external probes fail to reach 198\.51\.100\.10/i),
    ).toBeInTheDocument();

    expect(within(contextRegion).getByText(/data-plane telemetry/i)).toBeInTheDocument();
    expect(within(contextRegion).getByText(/^latency \(ms\)$/i)).toBeInTheDocument();
    expect(within(contextRegion).getByText(/^packet loss \(%\)$/i)).toBeInTheDocument();
    expect(within(contextRegion).getByText(/^interface errors$/i)).toBeInTheDocument();

    expect(within(contextRegion).getByText(/point-in-time device configuration/i)).toBeInTheDocument();
    expect(within(contextRegion).getByText(/router bgp 64512/i)).toBeInTheDocument();

    expect(within(contextRegion).getByText(/external routing snapshot/i)).toBeInTheDocument();
    expect(within(contextRegion).getByText(/^rpki invalid$/i)).toBeInTheDocument();
    expect(within(contextRegion).getByText(/^AS64599$/)).toBeInTheDocument();

    // Critical Milestone 1 invariant: BGP Update Timeline must NOT be rendered when update_events is empty.
    expect(screen.queryByText(/bgp update timeline/i)).not.toBeInTheDocument();

    // Switch to INC-1002 and verify context updates to the second incident.
    const queue = screen.getByRole("region", { name: /incident queue/i });
    await user.click(within(queue).getByRole("button", { name: /INC-1002/i }));

    expect(
      await within(contextRegion).findByText(/customer voice traffic experiencing severe jitter/i),
    ).toBeInTheDocument();
    expect(within(contextRegion).getByText(/interface et-0\/0\/1/i)).toBeInTheDocument();
    expect(within(contextRegion).getByText(/^rpki valid$/i)).toBeInTheDocument();
    expect(screen.queryByText(/bgp update timeline/i)).not.toBeInTheDocument();
  });

  it("submits a valid annotation, updates the queue badge to Annotated, and renders the new revision", async () => {
    const user = userEvent.setup();
    const fetchMock = createWorkspaceFetchMock();
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const panel = screen.getByRole("region", { name: /diagnostic annotation panel/i });
    expect(
      await screen.findByText(/external probes fail to reach 198\.51\.100\.10/i),
    ).toBeInTheDocument();

    await user.type(
      within(panel).getByLabelText(/evidence detail 1/i),
      "RouteViews shows RPKI invalid with origin AS64599",
    );
    await user.type(
      within(panel).getByLabelText(/ruled-out hypothesis 1/i),
      "Local edge-rtr-01 config unchanged for 14 days",
    );
    await user.type(
      within(panel).getByLabelText(/diagnostic reasoning/i),
      "Unauthorized origin AS64599 triggered RPKI invalid state and blackholed external traffic.",
    );
    await user.type(within(panel).getByLabelText(/author/i), "oncall-engineer");

    await user.click(within(panel).getByRole("button", { name: /save annotation/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/tickets/INC-1001/annotations",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            root_cause_category: "rpki_invalid_or_hijack",
            evidence_references: [
              {
                source: "routing",
                detail: "RouteViews shows RPKI invalid with origin AS64599",
              },
            ],
            ruled_out_hypotheses: ["Local edge-rtr-01 config unchanged for 14 days"],
            reasoning:
              "Unauthorized origin AS64599 triggered RPKI invalid state and blackholed external traffic.",
            author: "oncall-engineer",
          }),
        }),
      );
    });

    expect(await within(panel).findByText("Revision #1")).toBeInTheDocument();
    expect(
      within(panel).getByText(
        /unauthorized origin AS64599 triggered RPKI invalid state and blackholed external traffic\./i,
      ),
    ).toBeInTheDocument();

    const queue = screen.getByRole("region", { name: /incident queue/i });
    const inc1001Button = within(queue).getByRole("button", { name: /INC-1001/i });
    expect(within(inc1001Button).getByText(/annotated \(1\)/i)).toBeInTheDocument();
  });

  it("validates non-empty reasoning client-side and preserves user input on API submission error", async () => {
    const user = userEvent.setup();
    const postSpy = vi.fn(async () =>
      jsonResponse(
        { detail: "Disk persistence temporarily unavailable" },
        { status: 500, statusText: "Internal Server Error" },
      ),
    );
    const fetchMock = createWorkspaceFetchMock({ onPostAnnotation: postSpy });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const panel = screen.getByRole("region", { name: /diagnostic annotation panel/i });
    expect(
      await screen.findByText(/external probes fail to reach 198\.51\.100\.10/i),
    ).toBeInTheDocument();

    // 1. Submit empty reasoning -> client-side validation error, no POST sent.
    await user.click(within(panel).getByRole("button", { name: /save annotation/i }));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      /diagnostic reasoning is required/i,
    );
    expect(postSpy).not.toHaveBeenCalled();

    // 2. Fill reasoning and trigger server 500 -> error alert shown and input preserved.
    const draftReasoning = "Preserved reasoning text when backend persistence fails.";
    const reasoningInput = within(panel).getByLabelText(/diagnostic reasoning/i);
    await user.type(reasoningInput, draftReasoning);
    await user.click(within(panel).getByRole("button", { name: /save annotation/i }));

    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      /disk persistence temporarily unavailable/i,
    );
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(reasoningInput).toHaveValue(draftReasoning);
  });
});
