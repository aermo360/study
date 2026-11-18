import { requireUser } from "@/lib/auth-guard";
import { connection } from "next/server";
import { DeckLibrary } from "@/components/panel/DeckLibrary";
import { Empty, PageTitle } from "@/components/panel/ui";
import { coursesByUniversity } from "@/lib/data";
import { canSeeDeck } from "@/lib/deck-library";
import { listDecks } from "@/lib/decks";

export const metadata = { title: "Prezentacje · Study" };

export default async function DecksPage() {
  await connection();
  const user = await requireUser();
  const [allDecks, courses] = await Promise.all([listDecks(), coursesByUniversity(user.id)]);
  const decks = allDecks.filter((d) => canSeeDeck(d, user));
  return (
    <>
      <PageTitle eyebrow="Biblioteka" sub="Jedna treść, trzy skórki. Kliknij uczelnię i wybierz przedmiot — jego nazwa pojawi się na slajdzie tytułowym i w stopce. „Notatki” to scenariusz zajęć slajd po slajdzie.">
        Prezentacje
      </PageTitle>
      {decks.length === 0 ? <Empty>Nie masz jeszcze prezentacji.</Empty> : <DeckLibrary decks={decks} courses={courses} />}
    </>
  );
}
