"use client";
// Multi-brief local store. Everything stays in this browser (localStorage,
// "briefready:" prefix). No network, no logging of request text.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import bakery from "../../../fixtures/mockBriefs/bakery.json";
import type { Action } from "../reducer";
import type { Brief } from "../types";
import {
  EMPTY_COLLECTION,
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  collectionReducer,
  createEmptyBrief,
  isValidBrief,
  loadCollection,
  makeEntry,
  newId,
  saveCollection,
  sortedBriefs,
  type BriefCollection,
  type BriefEntry,
} from "./briefCollection";

/** Legacy key, kept exported for callers that seed v1 data (it is migrated on load). */
export const STORAGE_KEY = STORAGE_KEY_V1;
export { STORAGE_KEY_V2 };

/** The bakery request used for "Try the sample request". */
export const SAMPLE_BRIEF: Brief = isValidBrief(bakery)
  ? (bakery as unknown as Brief)
  : createEmptyBrief();

type BriefContextValue = {
  brief: Brief;
  dispatch: (a: Action) => void;
  skippedIds: string[];
  skip: (pointId: string) => void;
  clearEverything: () => void;
  hydrated: boolean;
};

export type BriefsContextValue = {
  /** Sorted by updatedAt, newest first. */
  briefs: BriefEntry[];
  activeId: string | null;
  hydrated: boolean;
  /** Creates a blank brief (or one seeded with `state`), makes it active, returns its id. */
  createBrief: (state?: Brief, title?: string) => string;
  openBrief: (id: string) => void;
  renameBrief: (id: string, title: string) => void;
  deleteBrief: (id: string) => void;
  duplicateBrief: (id: string) => string | null;
};

const BriefContext = createContext<BriefContextValue | null>(null);
const BriefsContext = createContext<BriefsContextValue | null>(null);

function initialCollection(initialBrief?: Brief): BriefCollection {
  if (!initialBrief) return EMPTY_COLLECTION;
  const entry = makeEntry(initialBrief);
  return { version: 2, activeId: entry.id, briefs: { [entry.id]: entry } };
}

export function BriefProvider({
  children,
  initialBrief,
}: {
  children: React.ReactNode;
  initialBrief?: Brief;
}) {
  const [collection, rawDispatch] = useReducer(
    collectionReducer,
    initialBrief,
    initialCollection
  );
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  // Set after a v1 -> v2 migration so v1 is removed only once v2 is written.
  const pendingV1Removal = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const result = loadCollection(window.localStorage);
      if (result.collection) {
        pendingV1Removal.current = result.migrated;
        rawDispatch({ type: "HYDRATE", collection: result.collection });
      }
    } catch {
      // Never crash on storage problems; keep the in-memory default.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    const ok = saveCollection(window.localStorage, collection, {
      removeV1: pendingV1Removal.current,
    });
    if (ok) pendingV1Removal.current = false;
  }, [collection, hydrated]);

  const active = collection.activeId ? collection.briefs[collection.activeId] : undefined;
  const emptyBrief = useMemo(() => createEmptyBrief(""), []);
  const brief = active ? active.state : emptyBrief;

  // Lazy id for the first edit made before any brief exists.
  const dispatch = useCallback((action: Action) => {
    rawDispatch({
      type: "BRIEF",
      action,
      now: new Date().toISOString(),
      id: newId(),
    });
  }, []);

  const skip = useCallback((pointId: string) => {
    setSkippedIds((prev) => (prev.includes(pointId) ? prev : [...prev, pointId]));
  }, []);

  /** Clears the ACTIVE brief only; other briefs are untouched. */
  const clearEverything = useCallback(() => {
    setSkippedIds([]);
    rawDispatch({ type: "CLEAR_ACTIVE", now: new Date().toISOString() });
  }, []);

  const createBrief = useCallback((state?: Brief, title?: string) => {
    const id = newId();
    const now = new Date().toISOString();
    rawDispatch({
      type: "CREATE",
      id,
      now,
      state: state ?? createEmptyBrief(now),
      title,
    });
    setSkippedIds([]);
    return id;
  }, []);

  const openBrief = useCallback((id: string) => {
    setSkippedIds([]);
    rawDispatch({ type: "OPEN", id });
  }, []);

  const renameBrief = useCallback((id: string, title: string) => {
    rawDispatch({ type: "RENAME", id, title, now: new Date().toISOString() });
  }, []);

  const deleteBrief = useCallback((id: string) => {
    rawDispatch({ type: "DELETE", id });
  }, []);

  const duplicateBrief = useCallback(
    (id: string) => {
      if (!collection.briefs[id]) return null;
      const copyId = newId();
      rawDispatch({
        type: "DUPLICATE",
        id,
        newId: copyId,
        now: new Date().toISOString(),
      });
      return copyId;
    },
    [collection.briefs]
  );

  const briefList = useMemo(() => sortedBriefs(collection), [collection]);

  const briefValue = useMemo<BriefContextValue>(
    () => ({ brief, dispatch, skippedIds, skip, clearEverything, hydrated }),
    [brief, dispatch, skippedIds, skip, clearEverything, hydrated]
  );

  const briefsValue = useMemo<BriefsContextValue>(
    () => ({
      briefs: briefList,
      activeId: collection.activeId,
      hydrated,
      createBrief,
      openBrief,
      renameBrief,
      deleteBrief,
      duplicateBrief,
    }),
    [
      briefList,
      collection.activeId,
      hydrated,
      createBrief,
      openBrief,
      renameBrief,
      deleteBrief,
      duplicateBrief,
    ]
  );

  return (
    <BriefContext.Provider value={briefValue}>
      <BriefsContext.Provider value={briefsValue}>{children}</BriefsContext.Provider>
    </BriefContext.Provider>
  );
}

export function useBrief(): BriefContextValue {
  const ctx = useContext(BriefContext);
  if (!ctx) {
    throw new Error("useBrief must be used within a BriefProvider");
  }
  return ctx;
}

export function useBriefs(): BriefsContextValue {
  const ctx = useContext(BriefsContext);
  if (!ctx) {
    throw new Error("useBriefs must be used within a BriefProvider");
  }
  return ctx;
}

/** Title of the active brief, or null when there is none. */
export function useActiveBriefTitle(): string | null {
  const { briefs, activeId } = useBriefs();
  return briefs.find((b) => b.id === activeId)?.title ?? null;
}
