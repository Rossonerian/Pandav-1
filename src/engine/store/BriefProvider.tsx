"use client";
// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";
import bakery from "../../../fixtures/mockBriefs/bakery.json";
import { reducer, type Action } from "../reducer";
import type { Brief } from "../types";

export const STORAGE_KEY = "briefready:v1";

function isValidBrief(value: unknown): value is Brief {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { version?: unknown; points?: unknown };
  return candidate.version === 1 && Array.isArray(candidate.points);
}

const DEFAULT_FIXTURE: Brief = isValidBrief(bakery)
  ? (bakery as unknown as Brief)
  : {
      version: 1,
      request: "",
      intake: { who: "", action: "", byWhen: "" },
      points: [],
      questions: [],
      clientQuestions: [],
      team: [],
      tasks: [],
      clarity: 0,
      readback: { status: "draft", corrections: [] },
      createdAt: "",
      updatedAt: "",
    };

type BriefContextValue = {
  brief: Brief;
  dispatch: (a: Action) => void;
  skippedIds: string[];
  skip: (pointId: string) => void;
  clearEverything: () => void;
  hydrated: boolean;
};

const BriefContext = createContext<BriefContextValue | null>(null);

export function BriefProvider({
  children,
  initialBrief,
}: {
  children: React.ReactNode;
  initialBrief?: Brief;
}) {
  const [brief, rawDispatch] = useReducer(
    reducer,
    initialBrief ?? DEFAULT_FIXTURE
  );
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidBrief(parsed)) {
          rawDispatch({ type: "LOAD", brief: parsed });
        }
      }
    } catch {
      // Ignore storage or parse errors and keep initial/fixture brief
    } finally {
      setHydrated(true);
    }
  }, []);

  const dispatch = useCallback(
    (action: Action) => {
      rawDispatch(action);
    },
    []
  );

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(brief));
    } catch {
      // Ignore storage quota errors
    }
  }, [brief, hydrated]);

  const skip = useCallback((pointId: string) => {
    setSkippedIds((prev) =>
      prev.includes(pointId) ? prev : [...prev, pointId]
    );
  }, []);

  const clearEverything = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    setSkippedIds([]);
    rawDispatch({ type: "RESET", brief: DEFAULT_FIXTURE });
  }, []);

  return (
    <BriefContext.Provider
      value={{
        brief,
        dispatch,
        skippedIds,
        skip,
        clearEverything,
        hydrated,
      }}
    >
      {children}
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
