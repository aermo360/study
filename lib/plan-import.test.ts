import { describe, expect, it } from "vitest";
import { decodePlanFile, diffPlan, mergeNotes, parseDswPlan, splitGroup } from "./plan-import";

const SAMPLE = [
  ";;;;;;;;;piatek, 18 wrzesnia 2026",
  "Plan dla prowadzacego: mgr Jan Testowy;;;;;;;;;",
  "Czas od;;Czas do;Liczba godzin;Grupy;Zajecia;Sala;Forma zaliczenia;Uwagi;",
  "Data Zajec: 2026.09.19 sobota ;;;;;;;;;",
  ";12:30;14:00;2h00m;EMzEAI 1st 3sem CwN;Nowoczesne technologie w MiS;;Zaliczenie ocena;Distance learning;",
  ";16:00;17:30;2h00m;AIDiAwM 2st 3sem CwN;Automatyzacja marketingu;S47 210;Zaliczenie ocena;;",
  "Data Zajec: 2026.10.07 sroda ;;;;;;;;;",
  ";10:45;12:15;2h00m;CMzEAI 1st 5sem CwS;AI w marketingu;S47 313;Zaliczenie ocena;Zmiana sali ;",
  "Data Zajec: 2026.10.25 niedziela ;;;;;;;;;",
  ";9:00;10:30;2h00m;CMzEAI 1st 5sem CwS;AI w marketingu;S47 313;Zaliczenie ocena;;",
  "Data Zajec: 2026.12.12 sobota ;;;;;;;;;",
  ";11:30;12:15;1h00m;CMzEAI 1st 5sem CwN;AI w marketingu;F14 C11;Zaliczenie ocena;;",
  ";17:40;19:55;3h00m;Digital marketing 2st 3sem CwN;Social media Ads;S47 210;Zaliczenie ocena;;",
  ";17:40;19:55;1h30m;X CwN;Y;S1;;;",
].join("\r\n");

describe("parseDswPlan", () => {
  const plan = parseDswPlan(SAMPLE);

  it("reads lecturer and all sessions", () => {
    expect(plan.lecturer).toBe("mgr Jan Testowy");
    expect(plan.rows).toHaveLength(6);
  });

  it("converts Warsaw local time to UTC (CEST and CET)", () => {
    expect(plan.rows[0].startsAt.toISOString()).toBe("2026-09-19T10:30:00.000Z");
    expect(plan.rows[3].startsAt.toISOString()).toBe("2026-10-25T08:00:00.000Z"); // po zmianie czasu: +1
    expect(plan.rows[0].endsAt.toISOString()).toBe("2026-09-19T12:00:00.000Z");
  });

  it("maps hours, rooms, remote classes, notes and modes", () => {
    const [remote, room, withNote, , short, long] = plan.rows;
    expect(remote).toMatchObject({ room: "online", notes: null, mode: "niestacjonarne", hours: 2 });
    expect(room).toMatchObject({ room: "S47 210", groupName: "AIDiAwM 2st 3sem CwN", courseName: "Automatyzacja marketingu" });
    expect(withNote).toMatchObject({ notes: "Zmiana sali", mode: "stacjonarne" });
    expect(short.hours).toBe(1);
    expect(long.hours).toBe(3);
  });

  it("reports rows with non-integer teaching hours instead of guessing", () => {
    expect(plan.errors).toHaveLength(1);
    expect(plan.errors[0]).toContain("1h30m");
  });
});

describe("splitGroup", () => {
  it("derives mode from the CwS/CwN suffix", () => {
    expect(splitGroup("CMzEAI 1st 5sem CwS").mode).toBe("stacjonarne");
    expect(splitGroup("CMzEAI 1st 5sem CwN").mode).toBe("niestacjonarne");
    expect(splitGroup("Grupa bez sufiksu").mode).toBeNull();
  });
});

describe("diffPlan", () => {
  const rows = parseDswPlan(SAMPLE).rows;
  const now = new Date("2026-09-18T12:00:00Z");

  it("treats everything as new on an empty database", () => {
    const d = diffPlan(rows, { universityCode: "dsw", semester: "2026/27 Z", courseNames: [], groups: [], sessions: [], now });
    expect(d.newCourses.sort()).toEqual(["AI w marketingu", "Automatyzacja marketingu", "Nowoczesne technologie w MiS", "Social media Ads"]);
    expect(d.newGroups).toHaveLength(5);
    expect(d.newSessions).toHaveLength(6);
  });

  it("is idempotent and reports room changes and sessions dropped from the plan", () => {
    const groups = [{ id: 1, name: "CMzEAI 1st 5sem CwS", courseName: "AI w marketingu", universityCode: "dsw", semester: "2026/27 Z" }];
    const sessions = [
      { id: 10, groupId: 1, startsAt: rows[2].startsAt, hours: 2, room: "S47 313", notes: "Zmiana sali", status: "planned" },
      { id: 11, groupId: 1, startsAt: rows[3].startsAt, hours: 2, room: "S47 100", notes: null, status: "done" },
      { id: 12, groupId: 1, startsAt: new Date("2026-11-01T09:00:00Z"), hours: 2, room: null, notes: null, status: "planned" },
    ];
    const d = diffPlan(rows, { universityCode: "dsw", semester: "2026/27 Z", courseNames: ["AI w marketingu"], groups, sessions, now });
    expect(d.unchanged).toBe(1);
    expect(d.updatedSessions).toEqual([expect.objectContaining({ id: 11, changes: ["sala S47 100 → S47 313"] })]);
    expect(d.missingFromPlan.map((s) => s.id)).toEqual([12]);
    expect(d.newGroups.map((g) => g.name)).not.toContain("CMzEAI 1st 5sem CwS");
  });
});

describe("decodePlanFile", () => {
  const CP1250: Record<string, number> = { "ę": 0xea, "Ł": 0xa3, "ł": 0xb3, "ó": 0xf3, "ź": 0x9f, "ś": 0x9c, "ć": 0xe6 };
  const csv = "Data Zajęć: 2026.10.01 czwartek;;;\n;10:00;11:30;2h00m;Grupa Łódź CwS;Analityka społeczności;S1;;;\n";

  it("reads Windows-1250 exports with Polish characters", () => {
    const bytes = new Uint8Array([...csv].map((ch) => CP1250[ch] ?? ch.charCodeAt(0)));
    const plan = parseDswPlan(decodePlanFile(bytes));
    expect(plan.rows).toHaveLength(1);
    expect(plan.rows[0]).toMatchObject({ groupName: "Grupa Łódź CwS", courseName: "Analityka społeczności" });
  });

  it("keeps UTF-8 files as they are", () => {
    expect(decodePlanFile(new TextEncoder().encode(csv))).toBe(csv);
  });
});

describe("duplicates in the file", () => {
  it("skips repeated rows and reports them", () => {
    const dup = "Data Zajec: 2026.10.01 sroda;;;\n;10:00;11:30;2h00m;G CwS;P;S1;;;\n;10:00;11:30;2h00m;G CwS;P;S1;;;\n";
    const plan = parseDswPlan(dup);
    expect(plan.rows).toHaveLength(1);
    expect(plan.errors[0]).toContain("powtórzenie");
  });
});

describe("notatka prowadzącego przy ponownym imporcie", () => {
  it("uwagi z planu dopisują się, a własna notatka zostaje", () => {
    expect(mergeNotes("Zabrać kabel HDMI", "rzutnik")).toBe("Zabrać kabel HDMI\nrzutnik");
    expect(mergeNotes("Zabrać kabel HDMI\nrzutnik", "rzutnik")).toBe("Zabrać kabel HDMI\nrzutnik");
    expect(mergeNotes(null, "rzutnik")).toBe("rzutnik");
    expect(mergeNotes("moja", null)).toBe("moja");
  });
});
