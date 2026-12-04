"use client";

import type { ReactNode } from "react";
import { useSyncedState } from "./useSyncedState";

/**
 * Ściana tekstu kontra tekst do skanowania: dwie małe strony Szprychy z tą samą treścią obok siebie.
 * „Test 5 sekund” rozmywa zwykły tekst, a zostawia ostre to, co oko łapie przy skanowaniu: nagłówki,
 * pogrubienia, początki punktów listy i przycisk. „Wzorzec F” nakłada mapę cieplną czytania.
 * Przełączniki stoją nad prawą stroną. `title` nie jest widoczny (tytuł daje `Head`): to etykieta dla czytnika
 * ekranu i klucz wspólnego stanu. W druku i bez kliknięcia widać obie strony w pełni, bez rozmycia.
 */

/** Fragment tekstu: `txt` = zwykły (rozmywany), `b` = pogrubiony (ostry), `lead` = początek punktu listy (ostry). */
type Seg = { t: string; k?: "txt" | "b" | "lead" };

const WALL: Seg[] = [
  {
    t: "Witamy na stronie naszego serwisu rowerowego Szprycha, który od wielu lat z pasją i zaangażowaniem zajmuje się kompleksową obsługą rowerów wszelkiego rodzaju, zarówno miejskich, górskich i trekkingowych, jak i elektrycznych oraz dziecięcych, a nasi doświadczeni mechanicy dokładają wszelkich starań, aby każdy klient był zadowolony, dlatego oferujemy między innymi przegląd podstawowy w cenie 99 zł, centrowanie koła od 49 zł oraz wymianę łańcucha za 39 zł plus koszt części, przy czym większość napraw wykonujemy zwykle w ciągu 24 godzin, a rower można zostawić w naszym warsztacie przy ul. Rowerowej 1 we Wrocławiu od poniedziałku do piątku w godzinach 9–18 albo umówić się telefonicznie pod numerem 600 000 000, do czego serdecznie zachęcamy.",
  },
];

const INTRO: Seg[] = [{ t: "Naprawiamy rowery miejskie, górskie, elektryczne i dziecięce. " }, { t: "Większość napraw w 24 h.", k: "b" }];

const PRICES: Seg[][] = [
  [{ t: "Przegląd", k: "lead" }, { t: " podstawowy: " }, { t: "99 zł", k: "b" }],
  [{ t: "Centrowanie", k: "lead" }, { t: " koła: " }, { t: "od 49 zł", k: "b" }],
  [{ t: "Wymiana", k: "lead" }, { t: " łańcucha: " }, { t: "39 zł", k: "b" }, { t: " + część" }],
];

const WHERE: Seg[] = [
  { t: "ul. Rowerowa 1", k: "b" },
  { t: ", Wrocław. Otwarte " },
  { t: "pn.–pt. 9–18", k: "b" },
  { t: ", tel. 600 000 000." },
];

function Text({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((s, i) =>
        s.k === "b" ? (
          <b key={i}>{s.t}</b>
        ) : s.k === "lead" ? (
          <span key={i} className="sd__lead">
            {s.t}
          </span>
        ) : (
          <span key={i} className="sd__txt">
            {s.t}
          </span>
        ),
      )}
    </>
  );
}

function Frame({ label, verdict, aside, children }: { label: string; verdict: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <figure className="sd__col">
      <div className="sd__head">
        <figcaption className="sd__label">{label}</figcaption>
        {aside}
      </div>
      <div className="sd__frame">
        <div className="sd__bar" aria-hidden>
          <span className="sd__dots">
            <i />
            <i />
            <i />
          </span>
          <span className="sd__url">szprycha.pl/serwis-rowerowy-wroclaw</span>
        </div>
        <div className="sd__page">
          <div className="sd__brand" aria-hidden>
            Szprycha <span>serwis rowerowy</span>
          </div>
          {children}
          <span className="sd__heat" aria-hidden>
            <i className="sd__heat-top" />
            <i className="sd__heat-mid" />
            <i className="sd__heat-left" />
          </span>
        </div>
      </div>
      <p className="sd__verdict" aria-live="polite">
        {verdict}
      </p>
    </figure>
  );
}

type State = { blur: boolean; heat: boolean };

export function ScanDemo({
  title,
  left = "Ściana tekstu",
  right = "Tekst do skanowania",
}: {
  title?: string;
  left?: string;
  right?: string;
}) {
  const [state, setState] = useSyncedState<State>(`scandemo:${title ?? left}`, { blur: false, heat: false });

  const controls = (
    <div className="sd__controls" role="group" aria-label="Przełączniki pokazu">
      <button type="button" aria-pressed={state.blur} onClick={() => setState({ ...state, blur: !state.blur })}>
        Test 5 sekund
      </button>
      <button type="button" aria-pressed={state.heat} onClick={() => setState({ ...state, heat: !state.heat })}>
        Wzorzec F
      </button>
    </div>
  );

  return (
    <div className="sd" data-blur={state.blur ? "" : undefined} data-heat={state.heat ? "" : undefined} aria-label={title}>
      <div className="sd__cols">
        <Frame label={left} verdict={state.blur ? "Zostaje: „coś o rowerach”. Ceny i adres giną w akapicie." : "Jeden akapit, zero nagłówków, ok. 110 słów."}>
          <p className="sd__p sd__p--wall">
            <Text segs={WALL} />
          </p>
        </Frame>

        <Frame label={right} aside={controls} verdict={state.blur ? "Zostaje: serwis we Wrocławiu, 24 h, ceny, adres, godziny, przycisk." : "Te same informacje: nagłówki, krótkie akapity, lista, przycisk."}>
          <h4 className="sd__h">Serwis rowerowy we Wrocławiu</h4>
          <p className="sd__p">
            <Text segs={INTRO} />
          </p>
          <h4 className="sd__h">Cennik</h4>
          <ul className="sd__list">
            {PRICES.map((segs, i) => (
              <li key={i}>
                <Text segs={segs} />
              </li>
            ))}
          </ul>
          <h4 className="sd__h">Gdzie i kiedy</h4>
          <p className="sd__p">
            <Text segs={WHERE} />
          </p>
          <span className="sd__cta">Umów przegląd</span>
        </Frame>
      </div>
    </div>
  );
}
