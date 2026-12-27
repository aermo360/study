import { describe, expect, it } from "vitest";
import { CLIENTS, clientsFor } from "./clients";
import { waitForSaved } from "@/components/agency/unsaved";
import { packNote, readNote } from "./notes";
import { SCENARIO_LIST } from "@/lib/ads/scenarios";
import {
  agencyAwards,
  nextRound,
  agencyStandings,
  bossEarnings,
  earningsOf,
  profitInBrief,
  places,
  eventOf,
  finaleInS,
  normalizeSplit,
  recommendBonuses,
  roundAt,
  stars,
  takeProblem,
  type ContractFull,
  type ContractLite,
} from "./rules";
import { paidPct } from "./pay";

const c = (teamId: number, clientId: string, status: ContractLite["status"], pct: number | null = null): ContractLite => ({ teamId, clientId, status, pct });

describe("Wojna agencji: rundy i wydarzenia", () => {
  it("rundy według czasu gry, przyspieszenie prowadzącego tylko do przodu", () => {
    const d = 70 * 60;
    expect(roundAt(0, d, null)).toBe(1);
    expect(roundAt(19 * 60, d, null)).toBe(2);
    expect(roundAt(37 * 60, d, null)).toBe(3);
    expect(roundAt(54 * 60, d, null)).toBe(4);
    expect(roundAt(5 * 60, d, 3)).toBe(3);
    expect(roundAt(40 * 60, d, 2)).toBe(3);
  });

  it("Black Friday w rundzie 2, kryzys z wyboru albo z ziarna sesji", () => {
    expect(eventOf(1, null, 5)).toBeNull();
    expect(eventOf(2, "vertical-trend", 5)).toBe("black-friday");
    expect(eventOf(3, "moderation-raid", 5)).toBe("moderation-raid");
    expect(eventOf(3, "zle", 0)).toBe("google-bidding-war");
    expect(eventOf(4, null, 5)).toBeNull();
  });
});

describe("Wojna agencji: zlecenia", () => {
  const ziarno = { id: "ziarno", round: 1 as const };
  it("przetarg: najwyżej dwie agencje na klienta i dwa otwarte zlecenia na agencję", () => {
    expect(takeProblem(ziarno, 1, 1, [])).toBeNull();
    expect(takeProblem(ziarno, 3, 1, [c(1, "ziarno", "active"), c(2, "ziarno", "published", 80)])).toMatch(/komplet agencji \(2\)/);
    expect(takeProblem(ziarno, 3, 1, [c(1, "ziarno", "active"), c(2, "ziarno", "dropped")])).toBeNull();
    expect(takeProblem(ziarno, 1, 1, [c(1, "ziarno", "active")])).toMatch(/Już obsługujecie/);
    expect(takeProblem(ziarno, 1, 1, [c(1, "a", "active"), c(1, "b", "active")])).toMatch(/komplet otwartych zleceń \(2\)/);
  });
  it("limity z ustawień gry: więcej agencji na klienta i więcej zleceń naraz", () => {
    const three = [c(1, "ziarno", "active"), c(2, "ziarno", "active")];
    expect(takeProblem(ziarno, 3, 1, three, { perClient: 3, active: 2 })).toBeNull();
    expect(takeProblem(ziarno, 4, 1, [...three, c(3, "ziarno", "active")], { perClient: 3, active: 2 })).toMatch(/komplet agencji \(3\)/);
    expect(takeProblem(ziarno, 1, 1, [c(1, "a", "active"), c(1, "b", "active")], { perClient: 2, active: 3 })).toBeNull();
    expect(places(1)).toBe("1 miejsce");
    expect(places(3)).toBe("3 miejsca");
    expect(places(5)).toBe("5 miejsc");
    expect(places(12)).toBe("12 miejsc");
    expect(places(22)).toBe("22 miejsca");
  });

  it("klienci od startu, finał dopiero w rundzie 4, premium", () => {
    // Klient „z rundy 3” jest do wzięcia od startu, a zwykli klienci także w finale.
    expect(takeProblem({ id: "x", round: 3 }, 1, 1, [])).toBeNull();
    expect(takeProblem(ziarno, 1, 4, [])).toBeNull();
    // Finał widać od startu, ale bierze się go dopiero w rundzie 4.
    expect(takeProblem({ id: "zamknieci", round: 4 }, 1, 3, [])).toMatch(/Finał otwiera się w ostatniej rundzie/);
    expect(takeProblem({ id: "zamknieci", round: 4 }, 1, 4, [])).toBeNull();
    expect(takeProblem({ id: "p", round: 1, premium: true }, 1, 1, [c(1, "a", "published", 90)])).toMatch(/premium/);
    expect(takeProblem({ id: "p", round: 1, premium: true }, 1, 1, [c(1, "a", "published", 90), c(1, "b", "published", 70)])).toBeNull();
    expect(stars([c(1, "a", "published", 69), c(1, "b", "published", 70), c(2, "c", "published", 100)], 1)).toBe(1);
  });
  it("przychód: honorarium × ocena + 10% dodatniego zysku; premia „poleca” dla najlepszej z dwóch", () => {
    expect(earningsOf(1000, 80, 2000)).toBe(1000);
    expect(earningsOf(1000, 50, -500)).toBe(500);
    // Budżet ×100 nie przynosi więcej niż kampania w ramach briefu.
    expect(profitInBrief(2000, 1000, 1000)).toBe(2000);
    expect(profitInBrief(2000, 1100, 1000)).toBe(2000);
    expect(profitInBrief(200_000, 100_000, 1000)).toBeCloseTo(2200);
    expect(profitInBrief(-500, 100_000, 1000)).toBe(-500);
    const b = recommendBonuses([{ ...c(1, "z", "published", 90), fee: 1000 }, { ...c(2, "z", "published", 70), fee: 1000 }, { ...c(3, "k", "published", 100), fee: 1000 }]);
    expect(b.get("1:z")).toBe(200);
    expect(b.has("2:z")).toBe(false);
    expect(b.has("3:k")).toBe(false);
  });
});

const full = (teamId: number, clientId: string, pct: number, earned: number): ContractFull => ({ ...c(teamId, clientId, "published", pct), fee: 1000, earned, profit: 0, rejected: 0, publishes: 1 });

describe("Wojna agencji: finał i ranking", () => {
  it("podział budżetu: normalizacja i przychód z finału", () => {
    expect(normalizeSplit({ meta: 2, tiktok: 1, google: 1 })).toEqual({ meta: 0.5, tiktok: 0.25, google: 0.25 });
    expect(normalizeSplit({})).toEqual({ meta: 1 / 3, tiktok: 1 / 3, google: 1 / 3 });
    expect(bossEarnings(3000, [null, null, null], 1, 0)).toBe(0);
    expect(bossEarnings(3000, [100, 50, null], 1, 1000)).toBe(1000 + 500 + 750 + 100);
  });

  it("ranking po gotówce (przychód + premie − usługi), puste drużyny pominięte, remis dzieli miejsce", () => {
    const teams = [
      { id: 1, name: "A", emoji: "🦊", members: 2 },
      { id: 2, name: "B", emoji: "🐸", members: 2 },
      { id: 3, name: "Pusta", emoji: "🐙", members: 0 },
    ];
    const s = agencyStandings(teams, [full(1, "z", 90, 900), full(2, "z", 80, 800), full(2, "k", 100, 1000)], new Map([[2, 300]]));
    // B: 800 + 1000 − 300 usług; A: 900 + 200 premii „poleca” (lepsza ocena u klienta „z”).
    expect(s.map((x) => [x.name, x.cash, x.rank])).toEqual([
      ["B", 1500, 1],
      ["A", 1100, 2],
    ]);
    const tie = agencyStandings(teams.slice(0, 2), [full(1, "a", 90, 500), full(2, "b", 90, 500)], new Map());
    expect(tie.map((x) => x.rank)).toEqual([1, 1]);
    expect(s.find((x) => x.name === "B")!.stars).toBe(2);
    expect(agencyAwards(teams, [{ ...full(1, "z", 90, 900), kind: "fix" }]).map((a) => a.title)).toContain("Ratownik kont");
  });

  it("remis: nagrodę dostają obie agencje, nie pierwsza z listy", () => {
    const teams = [1, 2].map((id) => ({ id, name: `T${id}`, emoji: "🦊", members: 1 }));
    const awards = agencyAwards(teams, [{ ...full(1, "z", 90, 900), kind: "fix" }, { ...full(2, "k", 90, 900), kind: "fix" }]);
    expect(awards.find((a) => a.title === "Ratownik kont")!.teamIds).toEqual([1, 2]);
    expect(awards.find((a) => a.title === "Pracoholicy")!.teamIds).toEqual([1, 2]);
  });

  it("poprawki obniżają honorarium jak punkty, a „Druga szansa” liczy się jak pierwsza publikacja", () => {
    expect(paidPct({ pct: 90, attempt: 1 }, 1)).toBe(90);
    expect(paidPct({ pct: 90, attempt: 2 }, 2)).toBeCloseTo(81);
    expect(paidPct({ pct: 90, attempt: 9 }, 9)).toBeCloseTo(63);
    expect(paidPct({ pct: 90, attempt: 1 }, 5)).toBe(90);
  });

  it("„Następna runda teraz” przesuwa o jedną rundę i tylko w trwającej grze", () => {
    expect(nextRound(1, 1, "running")).toBe(2);
    expect(nextRound(1, 2, "running")).toBeNull(); // podwójny klik albo zegar zmienił rundę w międzyczasie
    expect(nextRound(1, 1, "lobby")).toBeNull();
    expect(nextRound(4, 4, "running")).toBeNull();
  });
});

describe("Wojna agencji: klienci", () => {
  it("każdy klient wskazuje istniejący scenariusz właściwej platformy, id i miejsca na mapie są unikalne", () => {
    const ids = new Set<string>();
    for (const cl of CLIENTS) {
      expect(ids.has(cl.id)).toBe(false);
      ids.add(cl.id);
      for (const sid of cl.scenarios) {
        const s = SCENARIO_LIST.find((x) => x.id === sid);
        expect(s, sid).toBeDefined();
        if (cl.platform !== "multi") expect(s!.platform).toBe(cl.platform);
        expect(s!.kind).not.toBe("rounds");
      }
      expect(cl.x).toBeGreaterThanOrEqual(5);
      expect(cl.x).toBeLessThanOrEqual(95);
    }
    // Wszyscy klienci na mapie od startu (także finał, choć do wzięcia dopiero w rundzie 4).
    expect(clientsFor()).toHaveLength(CLIENTS.length);
    // Piny nie nachodzą na siebie: różne pozycje w siatce mapy.
    expect(new Set(CLIENTS.map((x) => `${x.x}:${x.y}`)).size).toBe(CLIENTS.length);
  });
});

describe("Wojna agencji: finał na zegarze i w premii", () => {
  it("czas do finału, a nie do końca rund", () => {
    // 70 min: finał od 76% czasu, czyli 16,8 min przed końcem.
    expect(finaleInS(70 * 60, 70, null)).toBe(3192);
    expect(finaleInS(20 * 60, 70, 3)).toBe(192);
    expect(finaleInS(16 * 60, 70, null)).toBe(0);
    expect(finaleInS(60 * 60, 70, 4)).toBe(0);
  });

  it("premia „klient poleca”: ocena z brakującymi kampaniami, jeśli jest podana", () => {
    const b = recommendBonuses([{ ...c(1, "z", "published", 100), fee: 3000, bonusPct: 100 / 3 }, { ...c(2, "z", "published", 80), fee: 3000, bonusPct: 80 }]);
    expect([...b]).toEqual([["2:z", 600]]);
  });
});

describe("Wojna agencji: notatki z usług", () => {
  it("każdy czyta w swoim języku; stary zapis tekstem zostaje, jaki był", () => {
    const stored = packNote((l) => `tekst ${l}`);
    expect((["pl", "uk", "ru"] as const).map((l) => readNote(stored, l))).toEqual(["tekst pl", "tekst uk", "tekst ru"]);
    for (const old of ["Strateg: „Budżet”. Zmniejsz.", "150", '{"x":1}']) expect(readNote(old, "uk")).toBe(old);
  });
});

describe("Wojna agencji: oddanie sterów", () => {
  it("czeka na zapis ostatnich zmian, ale nie bez końca", async () => {
    let left = 3;
    expect(await waitForSaved(() => left-- > 0, 1000, 1)).toBe(true);
    expect(left).toBe(-1);
    expect(await waitForSaved(() => true, 5, 1)).toBe(false);
  });
});
