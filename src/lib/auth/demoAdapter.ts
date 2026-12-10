import {
  readDemoIdentity,
  signInDemo,
  signOutDemo,
  subscribeDemoIdentity,
  type DemoIdentity,
} from "@/lib/demoAuth";
import type { AuthAdapter, Session } from "./types";

function toSession(identity: DemoIdentity): Session {
  return {
    user: { id: `demo-${identity.provider}`, name: identity.name, email: identity.email, initials: identity.initials },
    provider: identity.provider,
    mode: "demo",
  };
}

let cachedKey: string | null | undefined = undefined;
let cachedSession: Session | null = null;

/** Stable snapshot: the Session object only changes when the stored identity does. */
function getSession(): Session | null {
  const identity = readDemoIdentity();
  const key = identity === null ? null : `${identity.provider}|${identity.name}|${identity.email}|${identity.initials}`;
  if (key !== cachedKey) {
    cachedKey = key;
    cachedSession = identity === null ? null : toSession(identity);
  }
  return cachedSession;
}

/** Simulated sign-in. No network, no cookies; sessionStorage only. */
export const demoAdapter: AuthAdapter = {
  mode: "demo",
  providers: [
    { id: "google", label: "Google (demo)" },
    { id: "github", label: "GitHub (demo)" },
    { id: "email", label: "Email (demo)" },
  ],
  getSession,
  subscribe: subscribeDemoIdentity,
  async refresh() {
    // Nothing remote to refresh.
  },
  /** Only call after the user pressed Allow on the consent page. */
  async signIn(provider) {
    signInDemo(provider);
  },
  async signOut() {
    signOutDemo();
  },
};
