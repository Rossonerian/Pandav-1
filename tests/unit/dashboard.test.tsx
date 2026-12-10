// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bakery from "../../fixtures/mockBriefs/bakery.json";
import { BriefProvider } from "@/engine/store/BriefProvider";
import { STORAGE_KEY_V2, makeEntry } from "@/engine/store/briefCollection";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { computeStats, deriveStage, relativeTime } from "@/components/dashboard/briefMeta";
import type { Brief } from "@/engine/types";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/dashboard",
}));

vi.mock("@/components/glass/GlassButton", () => ({
  GlassButton: ({
    children,
    onClick,
    href,
  }: {
    children?: ReactNode;
    onClick?: () => void;
    href?: string;
  }) =>
    href ? (
      <a href={href}>{children}</a>
    ) : (
      <button type="button" onClick={onClick}>
        {children}
      </button>
    ),
}));

const bakeryBrief = bakery as unknown as Brief;
const blank: Brief = {
  ...bakeryBrief,
  request: "",
  intake: { who: "", action: "", byWhen: "" },
  points: [],
  questions: [],
  clarity: 0,
};

function seed(items: { title: string; state: Brief; updatedAt: string }[]) {
  const briefs: Record<string, unknown> = {};
  items.forEach((item, i) => {
    const entry = makeEntry(item.state, { id: `id${i}`, title: item.title });
    briefs[entry.id] = { ...entry, updatedAt: item.updatedAt };
  });
  window.localStorage.setItem(
    STORAGE_KEY_V2,
    JSON.stringify({ version: 2, activeId: null, briefs })
  );
}

function renderDashboard() {
  return render(
    <BriefProvider>
      <DashboardView />
    </BriefProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  push.mockClear();
});
afterEach(cleanup);

describe("Dashboard", () => {
  it("shows the empty state and the sample starts a brief", async () => {
    renderDashboard();
    expect(await screen.findByText("Start your first brief", { selector: "h2" })).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Try the sample request" }));
    expect(push).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("list", { name: "Summary" })).toBeTruthy());
  });

  it("New brief creates and routes to intake", async () => {
    renderDashboard();
    await screen.findByText("Start your first brief", { selector: "h2" });
    fireEvent.click(screen.getAllByRole("button", { name: /New brief/ })[0]);
    expect(push).toHaveBeenCalledWith("/intake");
  });

  it("lists briefs with stats and filters by title", async () => {
    seed([
      { title: "Rosie's Bakery", state: bakeryBrief, updatedAt: "2026-01-02T00:00:00Z" },
      { title: "Garage Co", state: blank, updatedAt: "2026-01-03T00:00:00Z" },
    ]);
    renderDashboard();
    const summary = await screen.findByRole("list", { name: "Summary" });
    expect(within(summary).getByText("Briefs").nextElementSibling?.textContent).toBe("2");
    expect(screen.getByRole("button", { name: "Rosie's Bakery" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Garage Co" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search briefs by title"), {
      target: { value: "garage" },
    });
    expect(screen.queryByRole("button", { name: "Rosie's Bakery" })).toBeNull();
    expect(screen.getByRole("button", { name: "Garage Co" })).toBeTruthy();
  });

  it("opens a brief at its stage route", async () => {
    seed([{ title: "Garage Co", state: blank, updatedAt: "2026-01-03T00:00:00Z" }]);
    renderDashboard();
    fireEvent.click(await screen.findByRole("button", { name: "Garage Co" }));
    expect(push).toHaveBeenCalledWith("/intake");
  });

  it("deletes after confirmation", async () => {
    seed([{ title: "Garage Co", state: blank, updatedAt: "2026-01-03T00:00:00Z" }]);
    renderDashboard();
    fireEvent.click(await screen.findByRole("button", { name: "Actions for Garage Co" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(await screen.findByText("Delete this brief?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete brief" }));
    await waitFor(() =>
      expect(screen.getByText("Start your first brief", { selector: "h2" })).toBeTruthy()
    );
  });
});

describe("briefMeta", () => {
  it("computes stats, stage and relative time", () => {
    const stats = computeStats([
      makeEntry(bakeryBrief, { id: "a" }),
      makeEntry(blank, { id: "b" }),
    ]);
    expect(stats.briefs).toBe(2);
    expect(stats.openQuestions).toBeGreaterThanOrEqual(0);
    expect(deriveStage(blank)).toBe("Intake");
    const now = Date.parse("2026-01-01T01:00:00Z");
    expect(relativeTime("2026-01-01T00:57:00Z", now)).toBe("Updated 3 minutes ago");
  });
});
