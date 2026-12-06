import { sandboxOpen, sandboxProgress, sandboxPublish, sandboxRounds, type SandboxState } from "@/app/symulator/actions";
import type { AdsBackend } from "../backend";

const KEY = "study-ads-sandbox:";
const EMPTY: SandboxState = { draft: null, published: null, publishes: 0, decisions: [], day: null };

/** Stan piaskownicy w przeglądarce (per scenariusz). Gdy pamięć jest niedostępna, działa do odświeżenia strony. */
const memory = new Map<string, SandboxState>();

export function loadState(id: string): SandboxState {
  try {
    const raw = window.localStorage.getItem(KEY + id);
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Partial<SandboxState>) };
  } catch {
    /* prywatne okno, zablokowana pamięć: zostaje kopia w pamięci */
  }
  return memory.get(id) ?? EMPTY;
}

export function storeState(id: string, state: SandboxState): void {
  memory.set(id, state);
  try {
    window.localStorage.setItem(KEY + id, JSON.stringify(state));
  } catch {
    /* jw. */
  }
}

export function clearState(id?: string): void {
  try {
    const keys = Object.keys(window.localStorage).filter((k) => k.startsWith(KEY) && (!id || k === KEY + id));
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {
    /* jw. */
  }
  if (id) memory.delete(id);
  else memory.clear();
}

/** Backend workspace'u bez sesji gry: zapis w przeglądarce, ocena i symulacja bezstanowo na serwerze. */
export function sandboxBackend(): AdsBackend {
  let revision = 0;
  return {
    local: true,
    open: (id) => sandboxOpen(id, loadState(id)),
    save: async (id, _rev, draft) => {
      storeState(id, { ...loadState(id), draft: draft as SandboxState["draft"] });
      return { ok: true, revision: ++revision };
    },
    publish: async (id, draft) => {
      const state = loadState(id);
      const r = await sandboxPublish(id, draft, state.publishes);
      if (r.ok && "grade" in r.outcome) storeState(id, { ...state, draft: draft as SandboxState["draft"], published: draft as SandboxState["published"], publishes: r.outcome.publishes });
      return r;
    },
    reset: async (id) => {
      storeState(id, { ...loadState(id), draft: null });
      const r = await sandboxOpen(id, loadState(id));
      return r.ok ? { ok: true, draft: r.opened.draft, revision: ++revision } : r;
    },
    decide: async (id, decision) => {
      const r = await sandboxRounds(id, loadState(id), { decision });
      if (!r.ok) return r;
      storeState(id, r.state);
      return { ok: true, results: r.results };
    },
    next: async (id) => {
      const r = await sandboxRounds(id, loadState(id), { advance: true });
      if (!r.ok) return r;
      storeState(id, r.state);
      return { ok: true, results: r.results };
    },
    progress: (id, draft) => sandboxProgress(id, draft),
  };
}
