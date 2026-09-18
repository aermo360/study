import { PageTitle } from "@/components/panel/ui";
import { ImportForm } from "./ImportForm";

export const metadata = { title: "Import planu · Study" };

/** Semestr akademicki dla daty: wrzesień–luty = zimowy (Z), marzec–sierpień = letni (L). */
function currentSemester(now = new Date()): string {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  if (m >= 9) return `${y}/${String(y + 1).slice(2)} Z`;
  if (m <= 2) return `${y - 1}/${String(y).slice(2)} Z`;
  return `${y - 1}/${String(y).slice(2)} L`;
}

export default function ImportPage() {
  return (
    <>
      <PageTitle eyebrow="Grupy i zajęcia" sub="Eksport „Plan dla prowadzącego” (CSV) z systemu uczelni. Najpierw podgląd, potem import.">
        Import planu
      </PageTitle>
      <ImportForm defaultSemester={currentSemester()} />
    </>
  );
}
