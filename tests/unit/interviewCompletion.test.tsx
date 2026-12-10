// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { InterviewThread } from "@/app/(workspace)/interview/InterviewThread";

const store = vi.hoisted(() => ({ value: null as unknown }));

vi.mock("@/engine/store/BriefProvider", () => ({
  useBrief: () => store.value,
}));

// Plain elements so the test does not depend on WebGL or liquid-glass rendering.
vi.mock("@/components/glass/GlassButton", () => ({
  GlassButton: ({
    children,
    href,
    onClick,
  }: {
    children?: ReactNode;
    href?: string;
    onClick?: () => void;
  }) =>
    href ? (
      <a href={href}>{children}</a>
    ) : (
      <button type="button" onClick={onClick}>
        {children}
      </button>
    ),
}));

afterEach(() => {
  cleanup();
});

function readyBrief() {
  return {
    request: "Bakery request",
    clarity: 0.9,
    questions: [],
    clientQuestions: ["Who writes the website copy?"],
    points: [
      { id: "p1", status: "confirmed", priority: "must" },
      { id: "p2", status: "confirmed", priority: "should" },
      { id: "p3", status: "on_hold", priority: "could" },
    ],
  };
}

describe("InterviewThread completion state", () => {
  it("shows the Brief is ready state with counts and both continue options", () => {
    store.value = {
      brief: readyBrief(),
      dispatch: vi.fn(),
      skippedIds: [],
      skip: vi.fn(),
    };

    render(<InterviewThread onActivePointChange={() => {}} />);

    expect(screen.getByText("Brief is ready for review")).toBeTruthy();
    expect(screen.getByText("90%")).toBeTruthy();
    expect(screen.getByText("Confirmed").nextElementSibling?.textContent).toBe("2");
    expect(screen.getByText("On hold").nextElementSibling?.textContent).toBe("1");
    expect(screen.getByText("Who writes the website copy?")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Continue to read-back" }).getAttribute("href")
    ).toBe("/readback");
    expect(screen.getByRole("button", { name: "Keep refining" })).toBeTruthy();
  });
});
