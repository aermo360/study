import { PageTitle } from "@/components/panel/ui";
import { requireUser } from "@/lib/auth-guard";
import { Losowacz } from "./Losowacz";

export const metadata = { title: "Losowacz · Study" };

export default async function LosowaczPage() {
  await requireUser();
  return (
    <>
      <PageTitle eyebrow="Narzędzia" sub="Wklej listę, wybierz liczbę grup albo ich wielkość i losuj. Lista zostaje tylko w tej przeglądarce.">
        Losowacz grup
      </PageTitle>
      <Losowacz />
    </>
  );
}
