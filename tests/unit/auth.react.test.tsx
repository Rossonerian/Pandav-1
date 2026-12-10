// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AuthProvider, RequireAuth, useAuth } from "@/lib/auth";

beforeEach(() => window.sessionStorage.clear());
afterEach(cleanup);

describe("useAuth (demo)", () => {
  it("works without a provider and follows sign in/out", async () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.mode).toBe("demo");
    expect(result.current.status).toBe("unauthenticated");
    expect(result.current.providers.map((p) => p.id)).toEqual(["google", "github", "email"]);

    await act(async () => {
      await result.current.signIn("google");
    });
    expect(result.current.status).toBe("authenticated");
    expect(result.current.session?.provider).toBe("google");

    await act(async () => {
      await result.current.signOut();
    });
    expect(result.current.status).toBe("unauthenticated");
  });

  it("works under AuthProvider", () => {
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    expect(result.current.mode).toBe("demo");
  });
});

describe("RequireAuth", () => {
  it("never blocks in demo mode", () => {
    render(
      <RequireAuth>
        <p>secret</p>
      </RequireAuth>,
    );
    expect(screen.getByText("secret")).toBeTruthy();
  });
});
