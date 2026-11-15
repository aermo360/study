import { describe, expect, it } from "vitest";
import { canCreateTeam, normalizeTeamName, pickTeamEmoji, teamNameProblem } from "./teams";
import { TEAM_EMOJIS } from "./copy";

describe("drużyny zakładane przez studentów", () => {
  it("przyjmuje zwykłe nazwy i normalizuje spacje", () => {
    expect(teamNameProblem("  Lisy   z Wrocławia ", [])).toBeNull();
    expect(normalizeTeamName("  Lisy   z Wrocławia ")).toBe("Lisy z Wrocławia");
    expect(teamNameProblem("R&D Team!", [])).toBeNull();
  });

  it("odrzuca za krótkie, za długie, dziwne znaki i duplikaty bez względu na wielkość liter", () => {
    expect(teamNameProblem("a", [])).toMatch(/co najmniej/);
    expect(teamNameProblem("x".repeat(25), [])).toMatch(/najwyżej/);
    expect(teamNameProblem("<script>", [])).toMatch(/litery/);
    expect(teamNameProblem("lisy", ["Lisy"])).toMatch(/już jest/);
  });

  it("odrzuca wulgarne nazwy, także z obejściami", () => {
    expect(teamNameProblem("Kurwy", [])).toBe("Wybierz inną nazwę.");
    expect(teamNameProblem("ch.uj team", [])).toBe("Wybierz inną nazwę.");
    expect(teamNameProblem("Pierdolce", [])).toBe("Wybierz inną nazwę.");
  });

  it("emoji: wybrane, jeśli wolne; inaczej pierwsze wolne", () => {
    expect(pickTeamEmoji([], "🐙")).toBe("🐙");
    expect(pickTeamEmoji(["🐙"], "🐙")).toBe(TEAM_EMOJIS[0]);
    expect(pickTeamEmoji(TEAM_EMOJIS.slice(0, 3))).toBe(TEAM_EMOJIS[3]);
    expect(TEAM_EMOJIS).toContain(pickTeamEmoji([...TEAM_EMOJIS]));
  });

  it("limit drużyn tylko w trybie otwartym", () => {
    expect(canCreateTeam("open", 3, 8)).toBe(true);
    expect(canCreateTeam("open", 8, 8)).toBe(false);
    expect(canCreateTeam("fixed", 0, 8)).toBe(false);
  });
});
