// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import bakery from "../../fixtures/mockBriefs/bakery.json";
import type { Brief, Status } from "@/engine/types";
import { BriefProvider, STORAGE_KEY } from "@/engine/store/BriefProvider";
import { StatusChip } from "@/components/feedback/StatusChip";
import { ClarityBar } from "@/components/feedback/ClarityBar";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import { BriefEditor } from "@/app/(workspace)/interview/BriefEditor";
import { InterviewThread } from "@/app/(workspace)/interview/InterviewThread";

// jsdom shims (test-file only).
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
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver =
      ResizeObserverShim;
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  if (!navigator.clipboard) {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  }
});

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const bakeryBrief = bakery as unknown as Brief;

function withProviders(children: ReactNode, initialBrief: Brief = bakeryBrief) {
  return (
    <ToastProvider>
      <BriefProvider initialBrief={initialBrief}>{children}</BriefProvider>
    </ToastProvider>
  );
}

describe("StatusChip", () => {
  const cases: [Status, string][] = [
    ["confirmed", "Confirmed"],
    ["unclear", "Unclear"],
    ["missing", "Missing"],
    ["on_hold", "On hold"],
  ];

  it.each(cases)("renders the word for status %s", (status, word) => {
    render(<StatusChip status={status} />);
    expect(screen.getByText(word)).toBeTruthy();
  });
});

describe("ClarityBar", () => {
  it("exposes a progressbar labelled Clarity with the rounded value", () => {
    render(<ClarityBar value={0.36} />);
    const bar = screen.getByRole("progressbar", { name: "Clarity" });
    expect(bar.getAttribute("aria-valuenow")).toBe("36");
    expect(screen.getByText(/36%/)).toBeTruthy();
  });
});

describe("Toast", () => {
  function ShowButton({ message }: { message: string }) {
    const { show } = useToast();
    return (
      <button type="button" onClick={() => show(message)}>
        trigger
      </button>
    );
  }

  it("shows the message in a polite live region and dismisses it after 5s", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ShowButton message="Brief copied" />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "trigger" }));

    const region = document.querySelector('[aria-live="polite"]');
    expect(region).not.toBeNull();
    expect(within(region as HTMLElement).getByText("Brief copied")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.queryByText("Brief copied")).toBeNull();
  });
});

describe("BriefEditor", () => {
  it("marks non-confirmed points as To be confirmed", () => {
    render(withProviders(<BriefEditor activePointId={null} />));
    expect(screen.getAllByText("To be confirmed").length).toBeGreaterThan(0);
    // P3 is unclear in the fixture.
    expect(screen.getByRole("button", { name: "Edit P3" })).toBeTruthy();
  });

  it("opens an input for P3 and commits typed text on Enter", () => {
    render(withProviders(<BriefEditor activePointId={null} />));

    fireEvent.click(screen.getByRole("button", { name: "Edit P3" }));
    const input = screen.getByRole("textbox", {
      name: "Edit P3",
    }) as HTMLInputElement;
    expect(input.value).toBe(bakeryBrief.points[2].text);

    fireEvent.change(input, { target: { value: "Open 8am to 4pm, closed Sundays" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.queryByRole("textbox", { name: "Edit P3" })).toBeNull();
    expect(screen.getByText("Open 8am to 4pm, closed Sundays")).toBeTruthy();
  });

  it("cancels an edit on Escape and keeps the original text", () => {
    render(withProviders(<BriefEditor activePointId={null} />));
    const original = bakeryBrief.points[2].text;

    fireEvent.click(screen.getByRole("button", { name: "Edit P3" }));
    const input = screen.getByRole("textbox", { name: "Edit P3" });
    fireEvent.change(input, { target: { value: "Something else entirely" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(screen.queryByRole("textbox", { name: "Edit P3" })).toBeNull();
    expect(screen.getByText(original)).toBeTruthy();
    expect(screen.queryByText("Something else entirely")).toBeNull();
  });
});

describe("InterviewThread", () => {
  const question = {
    text: "What does modern mean?",
    why: "Because.",
    quickReplies: ["Clean", "Warm"],
    type: "pin_down",
  };

  beforeEach(() => {
    // Start with no questions so the thread asks for the next one.
    const emptyQuestions: Brief = { ...bakeryBrief, questions: [] };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyQuestions));
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => question,
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  function renderThread() {
    return render(
      withProviders(
        <InterviewThread onActivePointChange={() => {}} />,
        { ...bakeryBrief, questions: [] }
      )
    );
  }

  it("renders the question, quick replies, submit and the Alt+A shortcut", async () => {
    renderThread();

    expect(await screen.findByText("What does modern mean?")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Clean" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Warm" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Submit answer" })).toBeTruthy();

    const shortcut = document.querySelector('[aria-keyshortcuts="Alt+A"]');
    expect(shortcut).not.toBeNull();
  });

  it("shows a live change message after submitting an answer", async () => {
    const { container } = renderThread();
    await screen.findByText("What does modern mean?");

    const input = screen.getByRole("textbox", { name: "Your answer" });
    fireEvent.change(input, { target: { value: "Clean and simple" } });
    // jsdom does not perform implicit form submission on Enter, so submit the form.
    const form = input.closest("form") as HTMLFormElement;
    fireEvent.submit(form);

    const live = container.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    await screen.findByText(/→|Noted, nothing changed/, {
      selector: '[aria-live="polite"]',
    });
    const text = live?.textContent ?? "";
    expect(text.includes("→") || text.includes("Noted, nothing changed")).toBe(true);
  });
});
