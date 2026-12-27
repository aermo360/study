import { requireUser } from "@/lib/auth-guard";
import { earningsForYear } from "@/lib/earnings-view";

export async function GET(request: Request) {
  const user = await requireUser();
  const requested = Number(new URL(request.url).searchParams.get("year"));
  const year = Number.isInteger(requested) && requested > 2000 ? requested : new Date().getFullYear();
  const { rows, missingRate } = await earningsForYear(user.id, year);
  const pln = (grosze: number) => (grosze / 100).toFixed(2).replace(".", ",");
  const lines = [
    "miesiac;uczelnia;godziny_przeprowadzone;kwota_przeprowadzone;godziny_zaplanowane;kwota_zaplanowane",
    ...rows.map((r) =>
      [r.month, r.universityId, r.doneHours, pln(r.doneAmount), r.plannedHours, pln(r.plannedAmount)].join(";"),
    ),
  ];
  // Ekran ostrzega o zajęciach bez stawki, więc plik też musi: inaczej suma wygląda na pełną.
  if (missingRate.length) lines.push(`UWAGA: ${missingRate.length} zajęć (${missingRate.reduce((s, x) => s + x.hours, 0)} godz.) bez stawki na dzień zajęć, nie są wliczone;;;;;`);
  // BOM, żeby Excel poprawnie odczytał UTF-8; średnik jako separator (polskie ustawienia).
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="zarobki-${year}.csv"`,
    },
  });
}
