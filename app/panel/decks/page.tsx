import { requireOwner } from "@/lib/auth-guard";
import { connection } from "next/server";
import { DeckLibrary } from "@/components/panel/DeckLibrary";
import { Empty, PageTitle } from "@/components/panel/ui";
import { coursesByUniversity } from "@/lib/data";
import { listDecks } from "@/lib/decks";

export const metadata = { title: "Prezentacje · Study" };

export default async function DecksPage() {
  await connection();
  const user = await requireOwner();
  const [decks, courses] = await Promise.all([listDecks(), coursesByUniversity(user.id)]);
  return (
    <>
      <PageTitle eyebrow="Biblioteka" sub="Jedna treść, trzy skórki. Kliknij uczelnię i wybierz przedmiot — jego nazwa pojawi się na slajdzie tytułowym i w stopce. „Notatki” to scenariusz zajęć slajd po slajdzie.">
        Prezentacje
      </PageTitle>
      {decks.length === 0 ? <Empty>Brak prezentacji w content/decks.</Empty> : <DeckLibrary decks={decks} courses={courses} />}
    </>
  );
}
