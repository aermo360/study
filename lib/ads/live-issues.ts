import type { Campaign, Issue } from "./model";

/** Błędy w wyłączonym zestawie albo reklamie nie blokują publikacji: ten element i tak się nie wyświetli. */
export function liveIssues(c: Campaign, issues: Issue[]): Issue[] {
  return issues.filter((i) => {
    const m = /^adSets\.(\d+)(?:\.ads\.(\d+))?/.exec(i.path);
    const set = m ? c.adSets[Number(m[1])] : undefined;
    if (!m || !set) return true;
    return set.on && (m[2] === undefined || set.ads[Number(m[2])]?.on !== false);
  });
}
