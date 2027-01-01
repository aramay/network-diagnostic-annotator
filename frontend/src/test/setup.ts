import "@testing-library/jest-dom/vitest";

if (typeof globalThis.ResizeObserver === "undefined") {
  class ResizeObserverPolyfill implements ResizeObserver {
    observe(): void {
      // No-op in jsdom test environment.
    }

    unobserve(): void {
      // No-op in jsdom test environment.
    }

    disconnect(): void {
      // No-op in jsdom test environment.
    }
  }

  globalThis.ResizeObserver = ResizeObserverPolyfill;
}
