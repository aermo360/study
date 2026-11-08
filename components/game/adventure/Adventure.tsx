"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAdventure, reportAchievement, type AdventureState } from "@/app/gra/actions";
import { ACHIEVEMENTS, type AchievementKey } from "@/lib/game/adventure/achievements";
import { store } from "@/lib/game/storage";
import { findPath, key, parseMap, reveal, revealedShare, step, walkable } from "@/lib/game/adventure/grid";
import type { Region } from "@/lib/game/adventure/types";
import { useT } from "../lang-context";
import { usePack } from "../pack-context";
import { monsterVisible, questProgress } from "@/lib/game/adventure/quests";
import type { Dir, Entity, MonsterEntity, NpcEntity, Pos } from "@/lib/game/adventure/types";
import type { Feedback } from "@/lib/game/feedback";
import type { WorldId } from "@/lib/game/types";
import { Minimap } from "./Minimap";
import { DialogueBox, Encounter, QuestLog, WorldMapModal, type Dialog, type Foe } from "./Overlays";
import { WorldView, type Sprite } from "./WorldView";

export type Mate = { id: number; nickname: string; emoji: string; region: number; x: number; y: number; dir: Dir; help: boolean };

type Saved = {
  region: WorldId;
  pos: Pos;
  dir: Dir;
  fog: string[];
  accepted: string[];
  acceptedAt: Record<string, number>;
  talked: string[];
  rewarded: string[];
  hats: string[];
  hat: string;
  steps: number;
  /** Gdzie odrodziła się Zemsta Buga (rewanż): najbliższy wolny punkt przy graczu w chwili odrodzenia. */
  rematchAt?: Record<string, Pos>;
  /** Mgła i pozycja w pozostałych regionach (po powrocie mapa jest odkryta tak, jak ją zostawiono). */
  others?: Record<string, { fog: string[]; pos: Pos }>;
};

const STEP_MS = 125;
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const KEY_DIR: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
const rematchFoe = (t: (pl: string) => string) => ({
  name: t("Zemsta Buga"),
  emoji: "😈",
  taunt: t("Pamiętasz mnie? Wróciłem z kuzynem z tego samego tematu. Rewanż, bambiku!"),
  defeat: t("Zemsta odparta. Ten temat masz już w małym palcu. Aura +100."),
});

function load(storeKey: string): Saved | null {
  try {
    const raw = localStorage.getItem(storeKey);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

/** Stan z przeglądarki po zmianie mapy (wdrożenie) może wskazywać ścianę albo nieistniejący region: wtedy start regionu. */
function sanitize(REGIONS: Record<number, Region>, s: Saved | null): Saved | null {
  if (!s) return null;
  const r = REGIONS[s.region];
  if (!r) return null;
  const g = parseMap(r.map);
  return walkable(g, s.pos) ? s : { ...s, pos: r.spawn, dir: "down" };
}

function fresh(REGIONS: Record<number, Region>, region: WorldId): Saved {
  const r = REGIONS[region]!;
  return { region, pos: r.spawn, dir: "down", fog: [], accepted: [], acceptedAt: {}, talked: [], rewarded: [], hats: [], hat: "", steps: 0 };
}

export function Adventure({
  code,
  me,
  mates,
  reversed,
  paused,
  onToast,
  onListMode,
  onRegion,
}: {
  code: string;
  me: { id: number; emoji: string };
  mates: Mate[];
  reversed: boolean;
  /** Pauza prowadzącego: mapa stoi (bez ruchu i rozmów). */
  paused: boolean;
  onToast: (text: string) => void;
  onListMode: (world: WorldId) => void;
  /** Region, w którym jest gracz (np. w zamku bossa karty chaosu nie działają). */
  onRegion?: (world: WorldId) => void;
}) {
  const t = useT();
  const storeKey = `gra-adv-${code}-${me.id}`;
  // Mapy regionów z paczki gry tej sesji (HTML albo SEO).
  const REGIONS = usePack().regions;
  const firstRegion = Number(Object.keys(REGIONS)[0] ?? 1);
  const [saved, setSaved] = useState<Saved>(() => sanitize(REGIONS, load(storeKey)) ?? fresh(REGIONS, firstRegion));
  const region = REGIONS[saved.region] ?? REGIONS[firstRegion]!;
  const grid = useMemo(() => parseMap(region.map), [region]);
  const fog = useMemo(() => reveal(new Set(saved.fog), grid, saved.pos), [saved.fog, grid, saved.pos]);
  const [adv, setAdv] = useState<AdventureState | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [foe, setFoe] = useState<Foe | null>(null);
  const [log, setLog] = useState(false);
  const [worldMap, setWorldMap] = useState(false);

  const walking = useRef<Pos[]>([]);
  const lastMove = useRef(0);
  const konami = useRef<string[]>([]);
  const lastSent = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => onRegion?.(region.id), 0);
    return () => clearTimeout(timer);
  }, [region.id, onRegion]);

  // Zapis stanu (pozycja, mgła, questy) w przeglądarce gracza.
  useEffect(() => {
    store.set(storeKey, JSON.stringify(saved));
  }, [saved, storeKey]);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/gra/${code}/przygoda`, { cache: "no-store" });
      const r = (await res.json()) as Awaited<ReturnType<typeof getAdventure>>;
      if (r.ok) setAdv(r);
    } catch {
      /* chwilowy brak sieci: następne odpytanie spróbuje ponownie */
    }
  }, [code]);
  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  const statuses = useMemo(() => adv?.statuses ?? {}, [adv]);
  const accepted = useMemo(() => new Set(saved.accepted), [saved.accepted]);
  const achievements = useMemo(() => new Set(adv?.achievements ?? []), [adv]);

  const achieve = useCallback(
    (k: AchievementKey) => {
      if (achievements.has(k)) return;
      const a = ACHIEVEMENTS[k];
      onToast(t("🏆 Osiągnięcie: {emoji} {title}", { emoji: a.emoji, title: t(a.title) }));
      setAdv((x) => (x ? { ...x, achievements: [...x.achievements, k] } : x));
      void reportAchievement(code, k);
    },
    [achievements, code, onToast, t],
  );

  // Encje widoczne teraz: potwory dopiero po przyjęciu questa, rewanże po odrodzeniu.
  const entities = useMemo(() => {
    const list: (Entity | (MonsterEntity & { rematch: true }))[] = region.entities.filter(
      (e) => e.kind !== "monster" || (adv !== null && monsterVisible(region, e.taskId, statuses, accepted)),
    );
    (adv?.rematches ?? [])
      .filter((r) => r.world === region.id && r.due)
      .forEach((r, i) => {
        const p = saved.rematchAt?.[r.taskId] ?? region.rematchSpawns[i % region.rematchSpawns.length];
        list.push({ kind: "monster", id: `rematch-${r.taskId}`, x: p.x, y: p.y, taskId: r.taskId, ...rematchFoe(t), rematch: true });
      });
    return list;
  }, [region, adv, statuses, accepted, saved.rematchAt, t]);
  const at = useMemo(() => new Map(entities.map((e) => [key(e), e])), [entities]);
  const blockers = useMemo(() => new Set(at.keys()), [at]);
  const quests = useMemo(() => region.quests.map((q) => questProgress(q, statuses, accepted)), [region, statuses, accepted]);

  // Pozycja dla drużyny: wysyłana po zmianie (najwyżej co ~1 s) i co 8 s jako „żyję”, także gdy gracz stoi
  // (wpis na serwerze wygasa po 20 s). Pierwsza wysyłka od razu po wejściu, więc widać też nowo dołączonych.
  const latest = useRef(saved);
  useEffect(() => {
    latest.current = saved;
  });
  useEffect(() => {
    let sentKey = "";
    const tick = () => {
      const s = latest.current;
      const k = `${s.region}:${s.pos.x},${s.pos.y}:${s.dir}`;
      const now = Date.now();
      if (k === sentKey && now - lastSent.current < 8000) return;
      sentKey = k;
      lastSent.current = now;
      void fetch(`/api/gra/${code}/pozycja`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region: s.region, x: s.pos.x, y: s.pos.y, dir: s.dir }),
      }).catch(() => undefined);
    };
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [code]);

  // Nowa Zemsta Buga odradza się w najbliższym wolnym punkcie przy graczu (a nie gdzieś we mgle).
  useEffect(() => {
    const fresh = (adv?.rematches ?? []).filter((r) => r.world === region.id && r.due && !saved.rematchAt?.[r.taskId]);
    if (!fresh.length) return;
    const timer = setTimeout(() => {
      const taken = new Set(Object.values(saved.rematchAt ?? {}).map(key));
      const spots = [...region.rematchSpawns, ...region.entities.filter((e) => e.kind === "monster").map((e) => ({ x: e.x, y: e.y }))]
        .filter((p) => !region.entities.some((e) => e.kind !== "monster" && e.x === p.x && e.y === p.y))
        .sort((a, b) => Math.abs(a.x - saved.pos.x) + Math.abs(a.y - saved.pos.y) - (Math.abs(b.x - saved.pos.x) + Math.abs(b.y - saved.pos.y)));
      const assigned: Record<string, Pos> = { ...saved.rematchAt };
      for (const r of fresh) {
        const spot = spots.find((p) => !taken.has(key(p)) && !blockers.has(key(p)) && key(p) !== key(saved.pos));
        if (!spot) continue;
        taken.add(key(spot));
        assigned[r.taskId] = spot;
      }
      setSaved((x) => ({ ...x, rematchAt: assigned }));
      onToast(t("😈 Zemsta Buga się odrodziła! Jest gdzieś blisko (czerwona kropka na minimapie)."));
    }, 0);
    return () => clearTimeout(timer);
  }, [adv, region, saved.rematchAt, saved.pos, blockers, onToast, t]);

  /** Przejście do innego regionu: zapamiętuje mgłę i pozycję w obecnym, wczytuje zapamiętane w docelowym. */
  const travel = useCallback((to: WorldId) => {
    setSaved((s) => {
      const others: Record<string, { fog: string[]; pos: Pos }> = { ...s.others, [s.region]: { fog: s.fog, pos: s.pos } };
      const back = others[String(to)];
      return { ...s, others, region: to, pos: back?.pos ?? REGIONS[to]!.spawn, fog: back?.fog ?? [], dir: "down" };
    });
  }, [REGIONS]);

  /** Krok na nowe pole: mgła, licznik kroków (osiągnięcie 67), pozycja dla drużyny. */
  const goTo = useCallback(
    (pos: Pos, dir: Dir) => {
      const nextFog = reveal(fog, grid, pos);
      const next = { ...saved, pos, dir, steps: saved.steps + 1, fog: [...nextFog] };
      setSaved(next);
      if (next.steps === 67) achieve("six-seven");
    },
    [fog, grid, saved, achieve],
  );

  // ---- Interakcje ----

  const talk = useCallback(
    (npc: NpcEntity) => {
      // Rozmowy liczone per region: te same postacie (cameo) mają w różnych regionach te same id.
      const tag = (id: string) => `${region.id}:${id}`;
      const talked = saved.talked.includes(tag(npc.id)) ? saved.talked : [...saved.talked, tag(npc.id)];
      setSaved((s) => ({ ...s, talked }));
      const npcs = region.entities.filter((e) => e.kind === "npc");
      if (npcs.every((n) => talked.includes(tag(n.id)))) achieve("all-npcs");
      const base = { speaker: npc.name, emoji: npc.emoji, role: npc.role };

      if (npc.id === "straznik") {
        const gate = region.entities.find((e) => e.kind === "gate");
        const next = adv?.worlds.find((w) => w.world === (gate?.kind === "gate" ? gate.to : region.id + 1));
        const mine = adv?.worlds.find((w) => w.world === region.id);
        const pct = mine && mine.total ? Math.round((mine.done / mine.total) * 100) : 0;
        setDialog({
          ...base,
          lines: next?.unlocked
            ? [t("Sześć… siedem. 🤷"), t("Masz {pct}% regionu. Przechodzisz, brama stoi otworem.", { pct })]
            : [...npc.lines, t("Na razie masz {pct}%. Wróć z 67%, bambiku.", { pct })],
        });
        return;
      }
      const qp = quests.find((q) => q.quest.id === npc.questId);
      if (!qp) return setDialog({ ...base, lines: npc.lines });
      const q = qp.quest;
      if (!qp.started) {
        setDialog({
          ...base,
          lines: q.intro,
          choices: [
            {
              label: t("Przyjmuję questa ⚔️"),
              primary: true,
              onPick: () => {
                setSaved((s) => ({ ...s, accepted: [...new Set([...s.accepted, q.id])], acceptedAt: { ...s.acceptedAt, [q.id]: Date.now() } }));
                setDialog(null);
                onToast(t("📜 Nowy quest: {title}. Bugi wyszły z krzaków!", { title: q.title }));
              },
            },
            { label: t("Może później"), onPick: () => setDialog(null) },
          ],
        });
        return;
      }
      if (!qp.complete) {
        const left = region.entities.filter((e): e is MonsterEntity => e.kind === "monster" && q.taskIds.includes(e.taskId) && !["solved", "failed"].includes(statuses[e.taskId] ?? ""));
        setDialog({ ...base, lines: [t("Zostało {n}: {list}.", { n: qp.total - qp.done, list: left.map((m) => `${m.emoji} ${m.name}`).join(", ") }), t("Dasz radę. Fr.")] });
        return;
      }
      if (!saved.rewarded.includes(q.id)) {
        setSaved((s) => ({ ...s, rewarded: [...s.rewarded, q.id], hats: [...s.hats, q.reward.hat], hat: q.reward.hat }));
        setDialog({ ...base, lines: [...q.outro, t("🎁 Nagroda: {hat} „{title}” (czapka nad Twoim ludzikiem).", { hat: q.reward.hat, title: q.reward.title })] });
        achieve("quest-done");
        const t0 = saved.acceptedAt[q.id];
        if (t0 && Date.now() - t0 < 4 * 60_000) achieve("speedrun");
        return;
      }
      setDialog({ ...base, lines: npc.lines });
    },
    [saved, region, quests, adv, statuses, achieve, onToast, t],
  );

  const interact = useCallback(
    (e: Entity) => {
      switch (e.kind) {
        case "npc":
          return talk(e);
        case "sign":
          return setDialog({ speaker: e.title, emoji: "🪧", lines: [e.text] });
        case "chest": {
          const opened = saved.hats.includes(e.hat);
          if (!opened) {
            setSaved((s) => ({ ...s, hats: [...s.hats, e.hat], hat: e.hat }));
            achieve(e.achievement as AchievementKey);
          }
          return setDialog({ speaker: t("Skrzynia"), emoji: opened ? "📭" : "🎁", lines: [opened ? t("Pusta. Ktoś tu był. Ty.") : e.text] });
        }
        case "gate": {
          const next = adv?.worlds.find((w) => w.world === e.to);
          if (!next?.unlocked) return setDialog({ speaker: e.name, emoji: "🚪", lines: [t("Zamknięte na cztery spusty. Strażnik obok mówi coś o 67%.")] });
          if (REGIONS[e.to]) {
            travel(e.to);
            onToast(`🌀 ${REGIONS[e.to]!.name}`);
            return;
          }
          return setDialog({
            speaker: e.name,
            emoji: "🚧",
            lines: [t("Brama otwarta, ale za nią… plac budowy. Ten region jeszcze się renderuje."), t("Ten świat zagrasz w trybie listy. Punkty liczą się tak samo.")],
            choices: [
              { label: t("📋 Graj ten świat w trybie listy"), primary: true, onPick: () => onListMode(e.to) },
              { label: t("Zostaję tutaj"), onPick: () => setDialog(null) },
            ],
          });
        }
        case "monster":
          return setFoe({ taskId: e.taskId, name: e.name, emoji: e.emoji, taunt: e.taunt, defeat: e.defeat });
      }
    },
    [talk, saved.hats, achieve, adv, onListMode, travel, onToast, REGIONS, t],
  );

  const busy = paused || !!dialog || !!foe || log || worldMap;

  const move = useCallback(
    (d: Dir) => {
      const dir: Dir = reversed && (d === "left" || d === "right") ? (d === "left" ? "right" : "left") : d;
      const target = step(saved.pos, dir);
      const ent = at.get(key(target));
      if (ent) {
        setSaved((s) => ({ ...s, dir }));
        interact(ent);
        return;
      }
      if (!walkable(grid, target)) return setSaved((s) => ({ ...s, dir }));
      goTo(target, dir);
    },
    [saved.pos, at, grid, interact, reversed, goTo],
  );

  // Klawiatura: ruch, akcja, dziennik, mapa świata, kod Konami. Wyłączona w polach tekstowych i oknach.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el?.closest?.("input, textarea, select, [contenteditable]")) return;
      konami.current = [...konami.current, e.key].slice(-KONAMI.length);
      if (konami.current.join() === KONAMI.join()) achieve("konami");
      if (busy) return;
      const d = KEY_DIR[e.key] ?? KEY_DIR[e.key.toLowerCase()];
      if (d) {
        e.preventDefault();
        walking.current = [];
        const now = performance.now();
        if (now - lastMove.current < STEP_MS) return;
        lastMove.current = now;
        move(d);
        return;
      }
      if (["e", "E", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        const ent = at.get(key(step(saved.pos, saved.dir)));
        if (ent) interact(ent);
      }
      if (e.key === "q" || e.key === "Q") setLog(true);
      if (e.key === "m" || e.key === "M") setWorldMap(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, move, at, saved.pos, saved.dir, interact, achieve]);

  // Klik w kafelek: ludzik idzie najkrótszą drogą, a na końcu zagaduje albo walczy.
  const clickTile = (p: Pos) => {
    if (busy) return;
    const path = findPath(grid, saved.pos, p, blockers);
    if (!path) return onToast(t("Tam się nie dojdzie. Nawet Flexata by nie dała rady."));
    walking.current = path;
    const target = at.get(key(p));
    if (!path.length && target) interact(target);
  };
  useEffect(() => {
    const timer = setInterval(() => {
      if (busy || !walking.current.length) return;
      const nextPos = walking.current.shift()!;
      const d: Dir = nextPos.x > saved.pos.x ? "right" : nextPos.x < saved.pos.x ? "left" : nextPos.y > saved.pos.y ? "down" : "up";
      goTo(nextPos, d);
      if (!walking.current.length) {
        const ahead = at.get(key(step(nextPos, d)));
        if (ahead) interact(ahead);
      }
    }, STEP_MS + 15);
    return () => clearInterval(timer);
  }, [busy, saved.pos, at, interact, goTo]);

  // Osiągnięcia odkrywcy i regionu.
  // (setTimeout: osiągnięcie zmienia stan, a nie wolno tego robić synchronicznie w efekcie)
  useEffect(() => {
    if (revealedShare(grid, fog) < 0.98) return;
    const timer = setTimeout(() => achieve("touch-grass"), 0);
    return () => clearTimeout(timer);
  }, [fog, grid, achieve]);
  useEffect(() => {
    if (!adv?.worlds.find((x) => x.world === region.id)?.complete) return;
    const timer = setTimeout(() => achieve("region-done"), 0);
    return () => clearTimeout(timer);
  }, [adv, region.id, achieve]);

  const closeEncounter = (result: Feedback | null) => {
    if (result) {
      if (result.correct) {
        achieve("first-kill");
        onToast(`⚔️ ${foe?.defeat ?? "GG"} ${t("{points} pkt", { points: `+${result.points}` })}`);
      } else onToast(`💨 ${t("{foe} uciekł…", { foe: foe?.name ?? "" })} ${result.rematchScheduled ? t("Wróci jako Zemsta Buga.") : "Press F."}`);
    }
    setFoe(null);
    void refresh();
  };

  // ---- Sprite'y ----
  const sprites: Sprite[] = [];
  for (const e of entities) {
    if (!fog.has(key(e))) continue;
    if (e.kind === "npc") {
      const qp = quests.find((q) => q.quest.id === e.questId);
      const badge = qp ? (!qp.started ? "❗" : qp.complete && !saved.rewarded.includes(qp.quest.id) ? "❓" : undefined) : undefined;
      sprites.push({ id: e.id, x: e.x, y: e.y, emoji: e.emoji, label: e.name, badge, kind: "npc" });
    } else if (e.kind === "monster") {
      sprites.push({ id: e.id, x: e.x, y: e.y, emoji: e.emoji, label: e.name, kind: "rematch" in e ? "rematch" : "monster" });
    } else if (e.kind === "sign") sprites.push({ id: e.id, x: e.x, y: e.y, emoji: "🪧", kind: "sign" });
    else if (e.kind === "chest") sprites.push({ id: e.id, x: e.x, y: e.y, emoji: saved.hats.includes(e.hat) ? "📭" : "🎁", kind: "chest" });
    else if (e.kind === "gate") {
      const open = adv?.worlds.find((w) => w.world === e.to)?.unlocked;
      sprites.push({ id: e.id, x: e.x, y: e.y, emoji: open ? "⛩️" : "🚪", label: e.name, kind: "gate" });
    }
  }
  const here = mates.filter((m) => m.region === region.id);
  for (const m of here) sprites.push({ id: `mate-${m.id}`, x: m.x, y: m.y, emoji: m.emoji, label: m.nickname, badge: m.help ? "🆘" : undefined, kind: "mate" });

  const active = quests.filter((q) => q.started && !q.complete);
  // Wskazówka z bieżącego regionu, zmienia się co 16 kroków.
  const tip = region.tips[Math.floor(saved.steps / 16) % region.tips.length];
  const done = adv?.worlds.find((w) => w.world === region.id);

  return (
    <div className="adv">
      <div className="adv-top">
        <span className="adv-region">
          📍 {region.name} · {done ? t("{done}/{total} bugów", { done: done.done, total: done.total }) : "…"}
        </span>
        <span className="gra-push" />
        <button type="button" className="gra-btn gra-btn--ghost gra-btn--sm" onClick={() => setLog(true)}>
          {t("📜 Questy (Q)")}
        </button>
        <button type="button" className="gra-btn gra-btn--ghost gra-btn--sm" onClick={() => setWorldMap(true)}>
          {t("🗺️ Świat (M)")}
        </button>
      </div>
      <div className="adv-stage">
        <WorldView grid={grid} fog={fog} player={saved.pos} dir={saved.dir} playerEmoji={me.emoji} hat={saved.hat} sprites={sprites} theme={region.theme} onTileClick={clickTile} />
        <div className="adv-hud">
          <Minimap
            grid={grid}
            fog={fog}
            me={saved.pos}
            mates={here}
            dots={sprites.filter((s) => s.kind === "monster" || (s.kind === "npc" && s.badge)).map((s) => ({ p: s, color: s.kind === "npc" ? "#a78bfa" : "#ff3d71" }))}
            alerts={entities.filter((e) => e.kind === "monster" && "rematch" in e).map((e) => ({ x: e.x, y: e.y }))}
          />
          {active.length > 0 && (
            <ul className="adv-tracker">
              {active.map((q) => (
                <li key={q.quest.id}>
                  ⚔️ {q.quest.title} <strong>{q.done}/{q.total}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
        {!active.length && tip && <p className="adv-tip">💡 {tip}</p>}
        <DPad onMove={move} onAction={() => {
          const ent = at.get(key(step(saved.pos, saved.dir)));
          if (ent) interact(ent);
        }} onLog={() => setLog(true)} disabled={busy} />
      </div>
      {dialog && <DialogueBox key={dialog.speaker + dialog.lines[0]} dialog={dialog} onClose={() => setDialog(null)} />}
      {foe && <Encounter code={code} foe={foe} onClose={closeEncounter} onToast={onToast} />}
      {log && <QuestLog progress={quests} achievements={adv?.achievements ?? []} onClose={() => setLog(false)} />}
      {worldMap && adv && (
        <WorldMapModal
          adv={adv}
          current={region.id}
          onClose={() => setWorldMap(false)}
          onList={(w) => onListMode(w)}
          onTravel={(w) => {
            travel(w);
            setWorldMap(false);
          }}
        />
      )}
    </div>
  );
}

/** Krzyżyk i przyciski na telefonie. Przytrzymanie strzałki = bieg. */
function DPad({ onMove, onAction, onLog, disabled }: { onMove: (d: Dir) => void; onAction: () => void; onLog: () => void; disabled: boolean }) {
  const t = useT();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const start = (d: Dir) => {
    if (disabled) return;
    stop();
    onMove(d);
    timer.current = setInterval(() => onMove(d), STEP_MS + 20);
  };
  useEffect(() => stop, []);
  const btn = (d: Dir, label: string) => (
    <button type="button" className={`adv-pad__btn adv-pad__btn--${d}`} aria-label={label} onPointerDown={() => start(d)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      {{ up: "▲", down: "▼", left: "◀", right: "▶" }[d]}
    </button>
  );
  return (
    <div className="adv-pad" aria-label={t("Sterowanie")}>
      <div className="adv-pad__cross">
        {btn("up", t("Do góry"))}
        {btn("left", t("W lewo"))}
        {btn("right", t("W prawo"))}
        {btn("down", t("W dół"))}
      </div>
      <div className="adv-pad__actions">
        <button type="button" className="adv-pad__a" onClick={onAction} disabled={disabled} aria-label={t("Akcja: rozmowa albo walka")}>
          A
        </button>
        <button type="button" className="adv-pad__b" onClick={onLog} disabled={disabled} aria-label={t("Dziennik questów")}>
          📜
        </button>
      </div>
    </div>
  );
}
