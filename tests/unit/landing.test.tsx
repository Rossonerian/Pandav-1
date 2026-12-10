// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import Home from "@/app/page";

// The glass layer uses WebGL and liquid-glass chunks that jsdom cannot run.
// Swap them for plain elements so the landing markup is what gets tested.
vi.mock("@/components/theme/ThemeToggle", () => ({ ThemeToggle: () => null }));

vi.mock("@/components/glass", async () => {
  const React = await import("react");
  return {
    Backdrop: ({ children, className }: { children?: ReactNode; className?: string }) =>
      React.createElement("div", { className }, children),
    GlassPanel: ({ children, className }: { children?: ReactNode; className?: string }) =>
      React.createElement("div", { className }, children),
    GlassButton: ({
      href,
      children,
      // variant is a styling prop only; drop it so it does not reach the DOM.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      variant: _variant,
      ...rest
    }: {
      href?: string;
      children?: ReactNode;
      variant?: string;
      [key: string]: unknown;
    }) =>
      href !== undefined
        ? React.createElement("a", { href, ...rest }, children)
        : React.createElement("button", { type: "button", ...rest }, children),
  };
});

beforeAll(() => {
  if (!window.matchMedia) {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList;
  }
  if (!("ResizeObserver" in window)) {
    class ResizeObserverShim {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverShim;
  }
  if (!("IntersectionObserver" in window)) {
    class IntersectionObserverShim {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
      IntersectionObserverShim;
  }
});

afterEach(() => {
  cleanup();
});

describe("Landing page", () => {
  it("renders exactly one h1 with the hero headline", () => {
    render(<Home />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toBe("Client requests in. Buildable briefs out.");
  });

  it("links Try the demo to /intake and Sign in to /signin in the nav", () => {
    render(<Home />);
    const nav = within(screen.getByRole("navigation", { name: "Primary" }));
    expect(nav.getByRole("link", { name: "Try the demo" }).getAttribute("href")).toBe("/intake");
    expect(nav.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/signin");
  });

  it("lists the four loop steps in #how", () => {
    const { container } = render(<Home />);
    const how = container.querySelector("#how") as HTMLElement;
    expect(how).not.toBeNull();
    const steps = within(how).getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps.map((step) => step.querySelector("h3")?.textContent)).toEqual([
      "Paste the request",
      "Review",
      "Ask",
      "Hand off",
    ]);
  });

  it("shows the privacy lines in #privacy", () => {
    const { container } = render(<Home />);
    const privacy = container.querySelector("#privacy") as HTMLElement;
    expect(privacy).not.toBeNull();
    expect(within(privacy).getByText("No database.")).toBeTruthy();
    expect(within(privacy).getByText("No accounts needed to try it.")).toBeTruthy();
    expect(within(privacy).getByText("Request text never logged.")).toBeTruthy();
    expect(within(privacy).getByText("Demo sign-in is simulated. Nothing is sent.")).toBeTruthy();
  });

  it("renders landmarks: header, main, footer and labelled sections", () => {
    render(<Home />);
    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.getByRole("main")).toBeTruthy();
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    expect(screen.getByRole("region", { name: "From request to brief in four steps." })).toBeTruthy();
  });
});
