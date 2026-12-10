// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bakery from "../../fixtures/mockBriefs/bakery.json";
import { BriefProvider } from "@/engine/store/BriefProvider";
import type { Brief } from "@/engine/types";
import IntakePage from "@/app/(workspace)/intake/page";
import ReviewPage from "@/app/(workspace)/review/page";
import InterviewPage from "@/app/(workspace)/interview/page";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/ui/Toast";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

const nav = vi.hoisted(() => ({ push: vi.fn(), pathname: "/intake" }));
const auth = vi.hoisted(() => ({ useAuth: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  usePathname: () => nav.pathname,
}));
vi.mock("@/lib/auth", () => ({ useAuth: auth.useAuth }));
vi.mock("@/components/glass/GlassButton", () => ({
  GlassButton: ({
    children,
    onClick,
    href,
    disabled,
    type,
    "aria-label": ariaLabel,
  }: {
    children?: ReactNode;
    onClick?: () => void;
    href?: string;
    disabled?: boolean;
    type?: "button" | "submit";
    "aria-label"?: string;
  }) =>
    href ? (
      <a href={href}>{children}</a>
    ) : (
      <button type={type ?? "button"} onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
        {children}
      </button>
    ),
}));

const sample = bakery as unknown as Brief;

function wrap(children: ReactNode, initialBrief?: Brief) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BriefProvider initialBrief={initialBrief}>{children}</BriefProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  nav.push.mockClear();
  Element.prototype.scrollIntoView = vi.fn();
  nav.pathname = "/intake";
  window.matchMedia ??= ((q: string) =>
    ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
  auth.useAuth.mockReturnValue({
    session: { user: { id: "1", name: "Ava Lindqvist", email: "a@example.com", initials: "AL" } },
    status: "authenticated",
    signOut: vi.fn().mockResolvedValue(undefined),
  });
});
afterEach(cleanup);

describe("intake", () => {
  it("shows the empty form and gates Analyse on length", async () => {
    render(wrap(<IntakePage />));
    const box = await screen.findByLabelText(/Paste the client/);
    const analyse = screen.getByRole("button", { name: "Analyse request" }) as HTMLButtonElement;
    expect(analyse.disabled).toBe(true);
    fireEvent.change(box, { target: { value: "Short" } });
    expect(screen.getByText(/at least 20 characters/)).toBeTruthy();
    fireEvent.change(box, { target: { value: "I need a website for my bakery with ordering." } });
    expect(analyse.disabled).toBe(false);
    expect(screen.getByLabelText("Who")).toBeTruthy();
    expect(screen.getByLabelText("By when")).toBeTruthy();
  });

  it("Analyse saves the request and shows the honest not-connected note", async () => {
    render(wrap(<IntakePage />));
    const box = await screen.findByLabelText(/Paste the client/);
    fireEvent.change(box, { target: { value: "I need a website for my bakery with ordering." } });
    fireEvent.click(screen.getByRole("button", { name: "Analyse request" }));
    await waitFor(() => expect(screen.getByText(/Automatic analysis isn't connected yet/)).toBeTruthy());
    expect(screen.getByRole("link", { name: "Review requirements" })).toBeTruthy();
  });

  it("sample path loads the sample brief and goes to review", async () => {
    render(wrap(<IntakePage />));
    fireEvent.click(await screen.findByRole("button", { name: "Use the sample request" }));
    expect(nav.push).toHaveBeenCalledWith("/review");
  });
});

describe("empty states", () => {
  it("review and interview show No brief open", async () => {
    const r = render(wrap(<ReviewPage />));
    expect(await screen.findByText("No brief open")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to dashboard" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start a new brief" })).toBeTruthy();
    r.unmount();
    render(wrap(<InterviewPage />));
    expect(await screen.findByText("No brief open")).toBeTruthy();
  });
});

describe("AppShell", () => {
  it("marks the current step, renders the theme toggle and uses useAuth", async () => {
    nav.pathname = "/review";
    render(wrap(<AppShell>content</AppShell>, sample));
    const current = await screen.findByRole("link", { name: /Review/, current: "step" });
    expect(current.getAttribute("aria-current")).toBe("step");
    expect(document.querySelectorAll('[aria-current="step"]').length).toBe(1);
    expect(screen.getByRole("link", { name: /Intake/ }).textContent).toContain("Done");
    expect(screen.getByRole("button", { name: /theme/i })).toBeTruthy();
    expect(auth.useAuth).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete this brief" })).toBeTruthy();
  });
});
