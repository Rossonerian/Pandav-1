import { useSyncExternalStore } from "react";
import { z } from "zod";

/**
 * Simulated sign-in for the demo workspace. Nothing here talks to a server,
 * a provider or a cookie. The identity lives in sessionStorage only, so it
 * clears when the tab closes and never leaves the browser.
 */

export type DemoProvider = "google" | "github" | "email";

export type DemoIdentity = {
  provider: DemoProvider;
  name: string;
  email: string;
  initials: string;
};

export const KEY = "briefready:demo-identity";

const PROVIDERS = ["google", "github", "email"] as const satisfies readonly DemoProvider[];

const IDENTITY_SCHEMA = z.object({
  provider: z.enum(PROVIDERS),
  name: z.string().max(60),
  email: z.string().max(120).email(),
  initials: z.string().regex(/^[A-Z]{1,2}$/),
});

const FIXED_IDENTITIES: Record<DemoProvider, Omit<DemoIdentity, "provider">> = {
  google: { name: "Ava Lindqvist", email: "ava@example.com", initials: "AL" },
  github: { name: "Ava Lindqvist", email: "ava@example.com", initials: "AL" },
  email: { name: "Demo user", email: "demo@example.com", initials: "DU" },
};

const listeners = new Set<() => void>();

/** Allow-list check. Anything that is not a known provider returns null. */
export function parseProvider(v: string | null | undefined): DemoProvider | null {
  return (PROVIDERS as readonly string[]).includes(v ?? "") ? (v as DemoProvider) : null;
}

/** The fixed demo identity for a provider. Pure: reads and writes nothing. */
export function demoIdentityFor(provider: DemoProvider): DemoIdentity {
  return { provider, ...FIXED_IDENTITIES[provider] };
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  try {
    return getStorage()?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

function removeKey(): void {
  try {
    getStorage()?.removeItem(KEY);
  } catch {
    // Storage unavailable: nothing stored, nothing to remove.
  }
}

function notify(): void {
  for (const listener of [...listeners]) listener();
}

/** Parses and validates a stored value. Invalid or tampered input returns null. */
function parseRaw(raw: string): DemoIdentity | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = IDENTITY_SCHEMA.safeParse(parsed);
  return result.success ? result.data : null;
}

/** Returns the stored identity. Tampered or invalid data is removed and returns null. */
export function readDemoIdentity(): DemoIdentity | null {
  const raw = readRaw();
  if (raw === null) return null;
  const identity = parseRaw(raw);
  if (identity === null) removeKey();
  return identity;
}

/** Simulated sign-in. Writes sessionStorage only and notifies subscribers. */
export function signInDemo(provider: DemoProvider): DemoIdentity {
  const identity = demoIdentityFor(provider);
  try {
    getStorage()?.setItem(KEY, JSON.stringify(identity));
  } catch {
    // Storage unavailable: the identity is returned but not persisted.
  }
  notify();
  return identity;
}

/** Clears the demo identity and notifies subscribers. */
export function signOutDemo(): void {
  removeKey();
  notify();
}

/**
 * Subscribes to demo identity changes. Same-tab changes come from the
 * in-memory listener set; changes from other tabs come from the storage event.
 */
export function subscribeDemoIdentity(fn: () => void): () => void {
  listeners.add(fn);

  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) fn();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(fn);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

// Cache keyed by the raw stored string, so useSyncExternalStore gets a stable
// snapshot and does not loop when nothing has changed.
let cachedRaw: string | null | undefined = undefined;
let cachedIdentity: DemoIdentity | null = null;

function getSnapshot(): DemoIdentity | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedIdentity = readDemoIdentity();
  }
  return cachedIdentity;
}

function getServerSnapshot(): DemoIdentity | null {
  return null;
}

/** React hook for the current demo identity. Null on the server and when signed out. */
export function useDemoIdentity(): DemoIdentity | null {
  return useSyncExternalStore(subscribeDemoIdentity, getSnapshot, getServerSnapshot);
}
