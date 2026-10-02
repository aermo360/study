import { Playground } from "@/components/playground/Playground";

const STARTER = {
  html: `<!DOCTYPE html>
<html lang="pl">
  <head>
    <meta charset="utf-8">
    <title>Moja strona</title>
  </head>
  <body>
    <h1>Cześć!</h1>
    <p>To jest moja pierwsza strona.</p>
  </body>
</html>
`,
  css: "",
};

/** Pusta piaskownica: miejsce na własne próby, niezwiązane z żadnym slajdem. */
export default function FreePlaygroundPage() {
  return <Playground storageKey="free" starter={STARTER} title="Własny kod" />;
}
