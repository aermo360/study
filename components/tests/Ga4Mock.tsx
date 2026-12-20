/**
 * Makieta ekranu GA4 do podpowiedzi „Gdzie to znaleźć?”: menu raportów z zaznaczoną ścieżką, zakres dat,
 * wymiar w pierwszej kolumnie i kolumna z odpowiedzią, każde z numerem objaśnionym pod spodem. To rysunek, nie zrzut ekranu.
 */
import type { ReactNode } from "react";
import type { Hint } from "@/lib/tests/model";

type Node = { label: string; children?: string[] };
type Group = { title?: string; items: Node[] };

const REPORTS: Group[] = [
  { items: [{ label: "Przegląd raportów" }, { label: "Czas rzeczywisty" }] },
  {
    title: "Cykl życia",
    items: [
      { label: "Pozyskiwanie", children: ["Przegląd", "Pozyskiwanie użytkowników", "Pozyskiwanie ruchu"] },
      { label: "Zaangażowanie", children: ["Przegląd", "Zdarzenia", "Strony i ekrany"] },
      { label: "Generowanie przychodu", children: ["Przegląd", "Zakupy e-commerce", "Ścieżka zakupu"] },
      { label: "Utrzymanie" },
    ],
  },
  {
    title: "Użytkownik",
    items: [
      { label: "Atrybuty użytkownika", children: ["Przegląd", "Szczegóły demograficzne"] },
      { label: "Technologia", children: ["Przegląd", "Szczegóły technologii"] },
    ],
  },
];

const EXPLORE: Group[] = [{ title: "Utwórz eksplorację", items: [{ label: "Pusty" }, { label: "Dowolny format" }, { label: "Eksploracja ścieżki" }, { label: "Eksploracja ścieżki do konwersji" }] }];

const RAIL = [
  { id: "home", label: "Strona główna", d: "M3 11 12 4l9 7M5 10v10h14V10" },
  { id: "reports", label: "Raporty", d: "M5 20V10M12 20V4M19 20v-7" },
  { id: "explore", label: "Eksploracje", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" },
  { id: "ads", label: "Reklamy", d: "M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 0 1 0 6" },
];

function Marker({ n }: { n: number }) {
  return (
    <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-sky text-[10px] leading-none font-bold text-white" aria-hidden>
      {n}
    </span>
  );
}

function Hl({ on, n, children, className = "" }: { on: boolean; n?: number; children: ReactNode; className?: string }) {
  return (
    <span className={`relative inline-flex items-center gap-1 rounded-md ${on ? "bg-sky-soft font-semibold text-sky ring-2 ring-sky" : ""} ${className}`}>
      {children}
      {on && n !== undefined && <Marker n={n} />}
    </span>
  );
}

const Bar = ({ w }: { w: string }) => <span className="block h-2 rounded-full bg-line" style={{ width: w }} />;

export function Ga4Mock({ hint }: { hint: Hint }) {
  const explore = hint.area === "explore";
  const groups = explore ? EXPLORE : REPORTS;
  const path = hint.path.slice(hint.path[0] === "Raporty" || hint.path[0] === "Eksploracje" ? 1 : 0);
  const leaf = path[path.length - 1] ?? "";
  const pathSet = new Set(path);

  // Numery w kolejności czynności: menu, daty, wymiar, kolumna.
  let next = 1;
  const nMenu = next++;
  const nDates = hint.dates ? next++ : 0;
  const nDim = hint.dimension ? next++ : 0;
  const nMetric = hint.metric ? next++ : 0;

  const legend: { n: number; text: ReactNode }[] = [
    { n: nMenu, text: <>W menu po lewej: {hint.path.join(" → ")}</> },
    ...(nDates ? [{ n: nDates, text: <>Zakres dat w prawym górnym rogu: {hint.dates}</> }] : []),
    ...(nDim ? [{ n: nDim, text: <>Pierwsza kolumna tabeli, kliknij strzałkę i wybierz wymiar: {hint.dimension}</> }] : []),
    ...(nMetric ? [{ n: nMetric, text: <>Odpowiedź odczytasz tu: {hint.metric}</> }] : []),
  ];

  return (
    <figure className="m-0">
      <div className="overflow-hidden rounded-xl border border-line bg-paper text-[11px] leading-tight text-ink-2 shadow-[var(--shadow)]" aria-hidden>
        {/* Pasek górny */}
        <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
          <span className="truncate">
            <b className="text-ink">Analytics</b> <span className="text-muted">· Demo GA4 · Google Merchandise Store</span>
          </span>
          {hint.area !== "realtime" && (
            <Hl on={!!hint.dates} n={nDates} className="shrink-0 border border-line px-2 py-1">
              📅 {hint.dates || "Ostatnie 28 dni"}
            </Hl>
          )}
        </div>
        <div className="flex min-h-[220px] flex-col sm:flex-row">
          {/* Pasek ikon */}
          <div className="hidden w-9 shrink-0 flex-col items-center gap-2 border-r border-line py-2 sm:flex">
            {RAIL.map((r) => {
              const on = explore ? r.id === "explore" : r.id === "reports";
              return (
                <span key={r.id} title={r.label} className={`flex size-6 items-center justify-center rounded-full ${on ? "bg-sky-soft text-sky" : "text-muted"}`}>
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={r.d} />
                  </svg>
                </span>
              );
            })}
          </div>
          {/* Menu raportów */}
          <div className="shrink-0 border-b border-line px-2 py-2 sm:w-[42%] sm:border-r sm:border-b-0">
            {groups.map((g, gi) => (
              <div key={gi} className="mb-1.5">
                {g.title && <div className="px-1 pb-0.5 text-[10px] font-semibold tracking-wide text-muted uppercase">{g.title}</div>}
                {g.items.map((it) => {
                  const open = pathSet.has(it.label);
                  const isLeaf = it.label === leaf && !it.children;
                  return (
                    <div key={it.label}>
                      <div className={`px-1 py-0.5 ${open ? "font-semibold text-ink" : ""}`}>
                        {isLeaf ? (
                          <Hl on n={nMenu} className="px-1">
                            {it.label}
                          </Hl>
                        ) : (
                          <>
                            {it.children ? (open ? "▾ " : "▸ ") : ""}
                            {it.label}
                          </>
                        )}
                      </div>
                      {open &&
                        it.children?.map((c) => (
                          <div key={c} className="py-0.5 pl-4">
                            {c === leaf ? (
                              <Hl on n={nMenu} className="px-1">
                                {c}
                              </Hl>
                            ) : (
                              c
                            )}
                          </div>
                        ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {/* Raport */}
          <div className="min-w-0 flex-1 p-2.5">
            <div className="mb-2 truncate text-[13px] font-semibold text-ink">{leaf || "Raport"}</div>
            {hint.dimension ? (
              <div className="rounded-lg border border-line">
                <div className="flex items-start gap-2 border-b border-line px-2 py-1.5 font-semibold">
                  <Hl on n={nDim} className="min-w-0 flex-1 px-1 py-0.5">
                    <span className="min-w-0">{hint.dimension} ▾</span>
                  </Hl>
                  <Hl on={!!hint.metric} n={nMetric} className="max-w-[45%] shrink-0 justify-end px-1 py-0.5 text-right">
                    <span>{hint.metric || "Wartość"}</span>
                  </Hl>
                </div>
                {["70%", "55%", "40%"].map((w, i) => (
                  <div key={i} className="flex items-center gap-2 border-b border-line px-2 py-1.5 last:border-0">
                    <span className="flex-1">
                      <Bar w={w} />
                    </span>
                    <span className="flex w-[38%] justify-end">
                      <Bar w="40%" />
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className={`rounded-lg border p-2 ${hint.metric ? "border-sky bg-sky-soft ring-2 ring-sky" : "border-line"}`}>
                  <div className="flex items-start justify-between gap-1">
                    <span className={hint.metric ? "font-semibold text-sky" : ""}>{hint.metric || "Wskaźnik"}</span>
                    {hint.metric && <Marker n={nMetric} />}
                  </div>
                  <div className="mt-2 text-lg font-bold text-ink">▒▒▒</div>
                </div>
                <div className="rounded-lg border border-line p-2">
                  <Bar w="70%" />
                  <div className="mt-3">
                    <Bar w="45%" />
                  </div>
                </div>
              </div>
            )}
            <div className="mt-2 flex h-10 items-end gap-1">
              {[30, 55, 40, 70, 50, 80, 60].map((h, i) => (
                <span key={i} className="flex-1 rounded-sm bg-line" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3">
        <ol className="space-y-1.5 text-sm text-ink-2">
          {legend.map((l) => (
            <li key={l.n} className="flex items-start gap-2">
              <span className="mt-0.5">
                <Marker n={l.n} />
              </span>
              <span>{l.text}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
