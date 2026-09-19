import { UNIVERSITIES, UNIVERSITY_CODES } from "@/lib/universities";

/**
 * Logo uczelni w slocie .uni-logo (projekt Claude Design). Renderujemy wszystkie trzy,
 * CSS pokazuje to pasujące do [data-uni] — skórka przełącza się bez przeładowania (klawisz T).
 * Pliki: public/logos/<code>.png (wersje na jasne tło; w trybie ciemnym dostają jasną podkładkę).
 */
export function UniLogos({ large = false }: { large?: boolean }) {
  return (
    <span className={`uni-logo${large ? " uni-logo--lg" : ""}`}>
      {UNIVERSITY_CODES.map((code) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={code} data-for={code} src={`/logos/${code}.png`} alt={UNIVERSITIES[code].name} />
      ))}
    </span>
  );
}
