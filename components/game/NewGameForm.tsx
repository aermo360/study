"use client";

import { useState } from "react";
import { Field, btnCls } from "@/components/panel/ui";

export type PackChoice = { id: string; kind: "quest" | "sim" | "agency" | "gtm" | "auto" | "content" | "abtest" | "clarity"; name: string; course: string; defaultTitle: string; defaultMinutes: number; teamNames: string[]; tasks: number; minutes: number };

/** Formularz nowej gry: wybór gry podstawia domyślny tytuł, czas i nazwy drużyn. */
export function NewGameForm({
  packs,
  groups,
  action,
}: {
  packs: PackChoice[];
  groups: { id: number; label: string }[];
  action: (form: FormData) => void | Promise<void>;
}) {
  const [packId, setPackId] = useState(packs[0]?.id ?? "html");
  const pack = packs.find((p) => p.id === packId) ?? packs[0];
  const [teamMode, setTeamMode] = useState<"fixed" | "open">(pack.kind === "agency" ? "open" : "fixed");
  const open = teamMode === "open";
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" key={pack.id}>
      <fieldset className="flex flex-wrap gap-2 sm:col-span-2">
        <legend className="mb-2 text-xs font-semibold text-ink-2">Gra</legend>
        {packs.map((p) => (
          <label key={p.id} className={`flex cursor-pointer flex-col rounded-xl border px-4 py-3 text-sm ${p.id === pack.id ? "border-accent bg-accent-soft" : "border-line"}`}>
            <span className="flex items-center gap-2 font-semibold">
              <input type="radio" name="game" value={p.id} checked={p.id === pack.id} onChange={() => {
                  setPackId(p.id);
                  setTeamMode(p.kind === "agency" ? "open" : "fixed");
                }} /> {p.name}
            </span>
            <span className="text-xs text-muted">
              {p.course} · {p.tasks} {p.kind === "sim" || p.kind === "gtm" || p.kind === "auto" || p.kind === "content" ? "scenariuszy" : p.kind === "agency" ? "klientów" : p.kind === "abtest" || p.kind === "clarity" ? "rund" : "zadań"}, ok. {p.minutes} min
            </span>
          </label>
        ))}
      </fieldset>
      <Field label="Tytuł">
        <input name="title" className="input" defaultValue={pack.defaultTitle} required maxLength={120} />
      </Field>
      <Field label="Grupa (opcjonalnie)">
        <select name="groupId" className="input" defaultValue="">
          <option value="">—</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </Field>
      {/* Gry nie kończą się same. „Wojna agencji” potrzebuje tylko tempa rund; po finale gra trwa dalej. */}
      {pack.kind === "agency" ? (
        <Field label="Tempo rund (min do finału)">
          <input name="durationMin" type="number" min={5} max={720} defaultValue={pack.defaultMinutes} className="input" required />
          <span className="mt-1 block text-xs text-muted">Rundy zmieniają się z czasem. Po ostatniej gra trwa dalej, kończysz ją przyciskiem „Koniec”.</span>
        </Field>
      ) : (
        <Field label="Czas gry">
          <p className="text-sm text-muted">Bez limitu: studenci grają, ile chcą. Grę kończysz przyciskiem „Koniec” i możesz ją potem otworzyć ponownie.</p>
        </Field>
      )}
      <Field label="Maks. osób w drużynie">
        <input name="maxTeamSize" type="number" min={1} max={12} defaultValue={pack.kind === "sim" || pack.kind === "gtm" || pack.kind === "auto" || pack.kind === "content" ? 12 : 4} className="input" required />
      </Field>
      {pack.kind === "quest" && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="cardsEnabled" defaultChecked /> Karty chaosu (łagodny sabotaż, bez odbierania punktów)
        </label>
      )}
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="chatEnabled" defaultChecked /> Czat (drużyna i wszyscy, z cenzurą przekleństw)
      </label>
      <fieldset className="flex flex-col gap-2 text-sm sm:col-span-2">
        <legend className="mb-2 text-xs font-semibold text-ink-2">Kto zakłada drużyny</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="teamMode" value="fixed" checked={!open} onChange={() => setTeamMode("fixed")} /> Ja (nazwy poniżej), studenci tylko wybierają
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="teamMode" value="open" checked={open} onChange={() => setTeamMode("open")} /> Studenci zakładają własne przy dołączaniu (mogą też dołączyć do drużyn z listy poniżej)
        </label>
        {open && (
          <label className="flex items-center gap-2">
            Maks. liczba drużyn
            <input name="maxTeams" type="number" min={1} max={12} defaultValue={8} className="input w-24" required />
          </label>
        )}
      </fieldset>
      <fieldset className="grid gap-2 sm:col-span-2 sm:grid-cols-2" key={teamMode}>
        <legend className="mb-2 text-xs font-semibold text-ink-2">
          {open ? "Drużyny na start (opcjonalnie; puste pola pomijam)" : pack.kind === "sim" || pack.kind === "gtm" || pack.kind === "auto" || pack.kind === "content" ? "Grupy (symulator nie ma rankingu drużyn; min. 2 grupy po maks. 12 osób)" : "Drużyny (puste pola pomijam, min. 2)"}
        </legend>
        {pack.teamNames.map((name, i) => (
          <input key={i} name={`team${i}`} className="input" defaultValue={!open && i < 6 ? name : ""} placeholder={name} maxLength={40} />
        ))}
      </fieldset>
      <div className="sm:col-span-2">
        <button type="submit" className={btnCls}>
          Załóż grę
        </button>
      </div>
    </form>
  );
}
