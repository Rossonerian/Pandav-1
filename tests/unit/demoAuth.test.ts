// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KEY,
  parseProvider,
  readDemoIdentity,
  signInDemo,
  signOutDemo,
  subscribeDemoIdentity,
} from "@/lib/demoAuth";

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

afterEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe("parseProvider", () => {
  it("accepts only the allow-listed providers", () => {
    expect(parseProvider("google")).toBe("google");
    expect(parseProvider("github")).toBe("github");
    expect(parseProvider("email")).toBe("email");
  });

  it("rejects unknown, empty and missing values", () => {
    expect(parseProvider("evil")).toBeNull();
    expect(parseProvider("Google")).toBeNull();
    expect(parseProvider("")).toBeNull();
    expect(parseProvider(null)).toBeNull();
    expect(parseProvider(undefined)).toBeNull();
  });
});

describe("signInDemo", () => {
  it("writes sessionStorage only: no localStorage, no cookies", () => {
    signInDemo("google");

    const stored = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
    expect(stored).toEqual({
      provider: "google",
      name: "Ava Lindqvist",
      email: "ava@example.com",
      initials: "AL",
    });
    expect(window.localStorage.length).toBe(0);
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(document.cookie).toBe("");
  });

  it("uses the fixed email identity for the email provider", () => {
    const identity = signInDemo("email");
    expect(identity).toEqual({
      provider: "email",
      name: "Demo user",
      email: "demo@example.com",
      initials: "DU",
    });
  });
});

describe("readDemoIdentity", () => {
  it("returns the identity after sign-in", () => {
    signInDemo("github");
    expect(readDemoIdentity()).toEqual({
      provider: "github",
      name: "Ava Lindqvist",
      email: "ava@example.com",
      initials: "AL",
    });
  });

  it("returns null when nothing is stored", () => {
    expect(readDemoIdentity()).toBeNull();
  });

  it("returns null and removes the key when JSON is malformed", () => {
    window.sessionStorage.setItem(KEY, "{not json");
    expect(readDemoIdentity()).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it("returns null and removes the key when the provider is not allow-listed", () => {
    window.sessionStorage.setItem(
      KEY,
      JSON.stringify({ provider: "evil", name: "X", email: "x@example.com", initials: "X" }),
    );
    expect(readDemoIdentity()).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it("returns null and removes the key when the email is invalid", () => {
    window.sessionStorage.setItem(
      KEY,
      JSON.stringify({ provider: "google", name: "X", email: "not-an-email", initials: "X" }),
    );
    expect(readDemoIdentity()).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });

  it("returns null and removes the key when initials are not uppercase letters", () => {
    window.sessionStorage.setItem(
      KEY,
      JSON.stringify({ provider: "google", name: "X", email: "x@example.com", initials: "al" }),
    );
    expect(readDemoIdentity()).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });
});

describe("signOutDemo", () => {
  it("clears the identity", () => {
    signInDemo("google");
    signOutDemo();
    expect(readDemoIdentity()).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });
});

describe("subscribeDemoIdentity", () => {
  it("fires on sign-in and sign-out, and stops after unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeDemoIdentity(listener);

    signInDemo("google");
    expect(listener).toHaveBeenCalledTimes(1);

    signOutDemo();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    signInDemo("email");
    signOutDemo();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("fires on a storage event for the demo key from another tab", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeDemoIdentity(listener);

    window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    expect(listener).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new StorageEvent("storage", { key: "unrelated" }));
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });
});
