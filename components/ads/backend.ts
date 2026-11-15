import { decide, nextRound, openScenario, publishCampaign, resetScenario, saveDraft } from "@/app/gra/ads-actions";

/**
 * Skąd workspace platformy bierze i dokąd zapisuje stan konta reklamowego. W grze: akcje sesji (baza, punkty).
 * W piaskownicy prowadzącego: przeglądarka plus bezstanowe przeliczenie na serwerze. Kształty odpowiedzi są te same.
 */
export type AdsBackend = {
  open: (scenarioId: string) => ReturnType<typeof openScenario>;
  save: (scenarioId: string, revision: number, draft: unknown) => ReturnType<typeof saveDraft>;
  publish: (scenarioId: string, draft: unknown) => ReturnType<typeof publishCampaign>;
  reset: (scenarioId: string) => ReturnType<typeof resetScenario>;
  decide: (scenarioId: string, decision: unknown) => ReturnType<typeof decide>;
  next: (scenarioId: string) => ReturnType<typeof nextRound>;
  /** Zapis szkicu kończy się synchronicznie w przeglądarce (piaskownica), więc wyjście ze strony nic nie gubi. */
  local?: boolean;
};

export function gameBackend(code: string): AdsBackend {
  return {
    open: (id) => openScenario(code, id),
    save: (id, revision, draft) => saveDraft(code, id, revision, draft),
    publish: (id, draft) => publishCampaign(code, id, draft),
    reset: (id) => resetScenario(code, id),
    decide: (id, d) => decide(code, id, d),
    next: (id) => nextRound(code, id),
  };
}
