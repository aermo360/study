"use client";

import type { ClientPin } from "@/app/gra/agency-actions";
import { useFmt, useTx } from "@/components/ads/i18n";

const PLATFORM_LABEL: Record<string, string> = { meta: "Meta", tiktok: "TikTok", google: "Google", reddit: "Reddit", linkedin: "LinkedIn" };

/** Nazwa platformy na pinezce i w kartach (finał: „3 platformy” w języku gracza). */
export function usePlatformLabel(): (platform: string) => string {
  const t = useTx();
  return (platform) => (platform === "multi" ? t("3 platformy") : (PLATFORM_LABEL[platform] ?? platform));
}

/** Kwartały miasta (dekoracja planszy): prostokąty budynków w stałych miejscach, bez losowania. */
const BLOCKS: [number, number, number, number][] = [
  [6, 8, 14, 10], [24, 6, 10, 14], [38, 8, 16, 9], [58, 6, 12, 12], [74, 8, 18, 10],
  [6, 24, 10, 14], [20, 24, 14, 9], [44, 22, 10, 12], [62, 24, 12, 8], [80, 22, 12, 12],
  [8, 44, 16, 10], [28, 42, 10, 14], [48, 46, 14, 10], [66, 40, 10, 12], [82, 46, 10, 10],
  [6, 58, 12, 8], [22, 60, 14, 8], [50, 60, 12, 6], [68, 58, 10, 8], [84, 60, 10, 6],
];

/**
 * Mapa miasta: plansza SVG (rzeka, ulice, kwartały) i pinezki klientów jako przyciski nad nią.
 * Pinezka pokazuje platformę, honorarium i flagi agencji, które już obsługują klienta.
 */
export function CityMap({ clients, myTeam, selected, onPick, big }: { clients: ClientPin[]; myTeam?: number; selected?: string | null; onPick?: (id: string) => void; big?: boolean }) {
  const t = useTx();
  const fmt = useFmt();
  const platformLabel = usePlatformLabel();
  return (
    <div className={`agency-map${big ? " agency-map--big" : ""}`}>
      <svg className="agency-map__art" viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true">
        <rect width="100" height="70" className="agency-map__ground" />
        <path d="M-2 52 C 18 46, 30 58, 48 52 S 78 40, 102 46 L 102 52 C 80 46, 66 58, 48 58 S 16 52, -2 58 Z" className="agency-map__river" />
        {[20, 40, 60, 78].map((x) => (
          <rect key={`v${x}`} x={x - 0.8} y={0} width={1.6} height={70} className="agency-map__road" />
        ))}
        {[20, 40].map((y) => (
          <rect key={`h${y}`} x={0} y={y - 0.8} width={100} height={1.6} className="agency-map__road" />
        ))}
        {BLOCKS.map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx={1.2} className={`agency-map__block agency-map__block--${i % 4}`} />
        ))}
      </svg>
      {clients.map((c) => {
        const mine = myTeam !== undefined && c.takers.some((t) => t.teamId === myTeam);
        const full = c.slots !== null && c.takers.length >= c.slots;
        return (
          <button
            key={c.id}
            type="button"
            className={`agency-pin agency-pin--${c.platform}${mine ? " is-mine" : ""}${full ? " is-full" : ""}${selected === c.id ? " is-selected" : ""}${c.round === 4 ? " is-boss" : ""}`}
            style={{ left: `${c.x}%`, top: `${(c.y / 100) * 100}%` }}
            onClick={() => onPick?.(c.id)}
            disabled={!onPick}
            aria-label={`${c.name}, ${platformLabel(c.platform)}, ${t("honorarium {fee}", { fee: fmt.zl(c.fee) })}${c.takers.length ? `, ${t("obsługują: {teams}", { teams: c.takers.map((x) => x.name).join(", ") })}` : ""}`}
          >
            <span className="agency-pin__head">
              <span className="agency-pin__platform">{platformLabel(c.platform)}</span>
              {c.premium && <span className="agency-pin__premium">★★</span>}
            </span>
            <strong className="agency-pin__name">{c.name}</strong>
            <span className="agency-pin__fee">{fmt.zl(c.fee)}</span>
            {c.takers.length > 0 && (
              <span className="agency-pin__flags">
                {c.takers.map((x) => (
                  <span key={x.teamId} title={x.name}>
                    {x.emoji}
                  </span>
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
