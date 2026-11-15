import { agencyOpen, agencyPublish, agencyReset, agencySave } from "@/app/gra/agency-actions";
import type { AdsBackend } from "@/components/ads/backend";

const noRounds = async () => ({ ok: false as const, error: "W grze agencji nie ma rund optymalizacji." });

/** Backend workspace'u w „Wojnie agencji”: kluczem jest id kampanii zlecenia, zapis i publikacja tylko ze sterami. */
export function teamBackend(code: string): AdsBackend {
  return {
    open: (id) => agencyOpen(code, id),
    save: (id, revision, draft) => agencySave(code, id, revision, draft),
    publish: (id, draft) => agencyPublish(code, id, draft),
    reset: (id) => agencyReset(code, id),
    decide: noRounds,
    next: noRounds,
  };
}
