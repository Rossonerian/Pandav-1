// Pure multi-brief collection logic (no React, no network). Request content
// stays in this browser only: nothing here logs or transmits brief text.
import { z } from "zod";
import { reducer, type Action } from "../reducer";
import type { Brief } from "../types";

export const STORAGE_KEY_V1 = "briefready:v1";
export const STORAGE_KEY_V2 = "briefready:v2";
// Raw copy of an unreadable v2 payload, kept so the user's data is never destroyed.
export const STORAGE_KEY_V2_CORRUPT = "briefready:v2:corrupt";

export const UNTITLED = "Untitled brief";

/** Existing lenient check, now expressed as a schema. State is kept as-is. */
const briefStateSchema = z
  .object({ version: z.literal(1), points: z.array(z.unknown()) })
  .passthrough();

const entrySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  titleEdited: z.boolean().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  state: briefStateSchema,
});

const collectionShapeSchema = z.object({
  version: z.literal(2),
  activeId: z.string().nullable(),
  briefs: z.record(z.string(), z.unknown()),
});

export type BriefEntry = {
  id: string;
  title: string;
  /** True once the user renamed it; auto-derived titles stop updating. */
  titleEdited?: boolean;
  createdAt: string;
  updatedAt: string;
  state: Brief;
};

export type BriefCollection = {
  version: 2;
  activeId: string | null;
  briefs: Record<string, BriefEntry>;
};

export const EMPTY_COLLECTION: BriefCollection = {
  version: 2,
  activeId: null,
  briefs: {},
};

export function createEmptyBrief(now: string = new Date().toISOString()): Brief {
  return {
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
    createdAt: now,
    updatedAt: now,
  };
}

export function isValidBrief(value: unknown): value is Brief {
  return briefStateSchema.safeParse(value).success;
}

/** "Rosie, owner of Rosie's Bakery" -> "Rosie's Bakery". Falls back to "Untitled brief". */
export function deriveTitle(brief: Brief): string {
  const who = typeof brief.intake?.who === "string" ? brief.intake.who.trim() : "";
  if (!who) return UNTITLED;
  const ofIndex = who.toLowerCase().lastIndexOf(" of ");
  const name = ofIndex >= 0 ? who.slice(ofIndex + 4).trim() : who;
  const clean = (name || who).replace(/[.\s]+$/, "");
  return clean.length > 60 ? `${clean.slice(0, 59).trimEnd()}…` : clean || UNTITLED;
}

export function newId(): string {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function makeEntry(
  state: Brief,
  opts: { id?: string; now?: string; title?: string } = {}
): BriefEntry {
  const now = opts.now ?? new Date().toISOString();
  return {
    id: opts.id ?? newId(),
    title: opts.title ?? deriveTitle(state),
    ...(opts.title !== undefined ? { titleEdited: true } : {}),
    createdAt: state.createdAt || now,
    updatedAt: state.updatedAt || now,
    state,
  };
}

// ---------- persistence helpers ----------

export type LoadResult = {
  /** null means: nothing usable in storage, keep the in-memory default. */
  collection: BriefCollection | null;
  migrated: boolean;
  corrupt: boolean;
};

function safeGet(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/** Parse a v2 payload. Valid entries survive; invalid ones are dropped. */
export function parseCollection(raw: unknown): BriefCollection | null {
  const shape = collectionShapeSchema.safeParse(raw);
  if (!shape.success) return null;
  const briefs: Record<string, BriefEntry> = {};
  for (const [key, value] of Object.entries(shape.data.briefs)) {
    const entry = entrySchema.safeParse(value);
    if (entry.success && entry.data.id === key) {
      briefs[key] = entry.data as unknown as BriefEntry;
    }
  }
  const activeId =
    shape.data.activeId && briefs[shape.data.activeId] ? shape.data.activeId : null;
  return { version: 2, activeId, briefs };
}

/** Read v2, migrating v1 once. Never throws. Never deletes unreadable data. */
export function loadCollection(storage: Storage): LoadResult {
  const rawV2 = safeGet(storage, STORAGE_KEY_V2);
  if (rawV2 !== null) {
    try {
      const parsed = parseCollection(JSON.parse(rawV2));
      if (parsed) return { collection: parsed, migrated: false, corrupt: false };
    } catch {
      // fall through to the corrupt branch
    }
    try {
      // Preserve the unreadable payload once, then start empty.
      if (safeGet(storage, STORAGE_KEY_V2_CORRUPT) === null) {
        storage.setItem(STORAGE_KEY_V2_CORRUPT, rawV2);
      }
    } catch {
      // ignore quota errors
    }
    return { collection: { ...EMPTY_COLLECTION, briefs: {} }, migrated: false, corrupt: true };
  }

  const rawV1 = safeGet(storage, STORAGE_KEY_V1);
  if (rawV1 !== null) {
    try {
      const parsed: unknown = JSON.parse(rawV1);
      if (isValidBrief(parsed)) {
        const entry = makeEntry(parsed);
        const collection: BriefCollection = {
          version: 2,
          activeId: entry.id,
          briefs: { [entry.id]: entry },
        };
        return { collection, migrated: true, corrupt: false };
      }
    } catch {
      // invalid v1 is left untouched
    }
  }
  return { collection: null, migrated: false, corrupt: false };
}

/** Write v2 and, once that succeeded, drop v1 (migration). Returns success. */
export function saveCollection(
  storage: Storage,
  collection: BriefCollection,
  opts: { removeV1?: boolean } = {}
): boolean {
  try {
    storage.setItem(STORAGE_KEY_V2, JSON.stringify(collection));
  } catch {
    return false;
  }
  if (opts.removeV1) {
    try {
      storage.removeItem(STORAGE_KEY_V1);
    } catch {
      // ignore
    }
  }
  return true;
}

// ---------- reducer ----------

export type CollectionAction =
  | { type: "HYDRATE"; collection: BriefCollection }
  | { type: "BRIEF"; action: Action; now: string; id: string }
  | { type: "CREATE"; id: string; state: Brief; now: string; title?: string }
  | { type: "OPEN"; id: string }
  | { type: "RENAME"; id: string; title: string; now: string }
  | { type: "DELETE"; id: string }
  | { type: "DUPLICATE"; id: string; newId: string; now: string }
  | { type: "CLEAR_ACTIVE"; now: string };

export function collectionReducer(
  state: BriefCollection,
  action: CollectionAction
): BriefCollection {
  switch (action.type) {
    case "HYDRATE":
      return action.collection;

    case "BRIEF": {
      const current = state.activeId ? state.briefs[state.activeId] : undefined;
      if (!current) {
        // First edit with no brief yet: lazily create one from an empty brief.
        const next = reducer(createEmptyBrief(action.now), action.action);
        const entry = makeEntry(next, { id: action.id, now: action.now });
        return {
          ...state,
          activeId: entry.id,
          briefs: { ...state.briefs, [entry.id]: { ...entry, updatedAt: action.now } },
        };
      }
      const next = reducer(current.state, action.action);
      if (next === current.state) return state;
      return {
        ...state,
        briefs: {
          ...state.briefs,
          [current.id]: {
            ...current,
            state: next,
            title: current.titleEdited ? current.title : deriveTitle(next),
            updatedAt: action.now,
          },
        },
      };
    }

    case "CREATE": {
      const entry = makeEntry(action.state, {
        id: action.id,
        now: action.now,
        title: action.title,
      });
      return {
        ...state,
        activeId: entry.id,
        briefs: { ...state.briefs, [entry.id]: { ...entry, createdAt: action.now, updatedAt: action.now } },
      };
    }

    case "OPEN":
      if (!state.briefs[action.id] || state.activeId === action.id) return state;
      return { ...state, activeId: action.id };

    case "RENAME": {
      const entry = state.briefs[action.id];
      if (!entry) return state;
      const trimmed = action.title.trim();
      const edited = trimmed.length > 0;
      return {
        ...state,
        briefs: {
          ...state.briefs,
          [entry.id]: {
            ...entry,
            title: edited ? trimmed.slice(0, 120) : deriveTitle(entry.state),
            titleEdited: edited,
            updatedAt: action.now,
          },
        },
      };
    }

    case "DELETE": {
      if (!state.briefs[action.id]) return state;
      const rest = { ...state.briefs };
      delete rest[action.id];
      return {
        ...state,
        activeId: state.activeId === action.id ? null : state.activeId,
        briefs: rest,
      };
    }

    case "DUPLICATE": {
      const source = state.briefs[action.id];
      if (!source) return state;
      const copyState = structuredCloneSafe(source.state);
      const copy: BriefEntry = {
        ...source,
        id: action.newId,
        title: `${source.title} (copy)`.slice(0, 120),
        titleEdited: true,
        createdAt: action.now,
        updatedAt: action.now,
        state: copyState,
      };
      return { ...state, briefs: { ...state.briefs, [copy.id]: copy } };
    }

    case "CLEAR_ACTIVE": {
      // Back-compat for useBrief().clearEverything(): wipe the active brief only.
      if (!state.activeId) return state;
      const rest = { ...state.briefs };
      delete rest[state.activeId];
      return { ...state, activeId: null, briefs: rest };
    }
  }
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function sortedBriefs(collection: BriefCollection): BriefEntry[] {
  return Object.values(collection.briefs).sort((a, b) =>
    a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0
  );
}
