import { CodeEntry } from "@/components/game/JoinForms";

/** Wejście do gry: kod z rzutnika. */
export default function GraStart() {
  return (
    <div className="gra-shell gra-shell--entry">
      <div className="gra-card gra-entry">
        <p className="gra-logo gra-logo--big">
          Bitwa o <code>&lt;body&gt;</code>
        </p>
        <p className="gra-muted">Drużynowa gra z HTML i CSS. Wpisz kod z rzutnika.</p>
        <CodeEntry />
      </div>
    </div>
  );
}
