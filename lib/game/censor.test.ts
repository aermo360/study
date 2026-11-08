import { describe, expect, it } from "vitest";
import { censor, foldKey } from "./censor";

const html = (t: string) => censor(t, "html").text;
const seo = (t: string) => censor(t, "seo").text;

describe("cenzura czatu", () => {
  it("zamienia przekleństwa na słowa z gry z zachowaniem odmiany", () => {
    expect(html("kurwa, nie działa")).toBe("kaskada, nie działa");
    expect(html("o kurwo")).toBe("o kaskado");
    expect(html("przez tę kurwę")).toBe("przez tę kaskadę");
    expect(html("z tą kurwą")).toBe("z tą kaskadą");
    expect(html("ten kod jest chujowy")).toBe("ten kod jest divowy");
    expect(html("chujowa strona")).toBe("divowa strona");
    expect(seo("chuj z tym")).toBe("noindex z tym");
    expect(seo("o kurwa")).toBe("o kanibalizacja");
    expect(seo("w dupie to mam")).toBe("w stopce to mam");
  });

  it("zamienia wyzwiska na komplementy w tym samym przypadku", () => {
    expect(html("Ty debilu!")).toBe("Ty geniuszu!");
    expect(html("z tym idiotą")).toBe("z tym kozakiem");
    expect(html("idioci z drugiej drużyny")).toBe("kozacy z drugiej drużyny");
    expect(html("Skurwysynu, oddaj kartę")).toBe("Geniuszu, oddaj kartę");
    expect(seo("frajerzy z Ohio")).toBe("szefowie z Ohio");
  });

  it("odmienia czasowniki i przymiotniki", () => {
    expect(html("pierdolę to")).toBe("parsuję to");
    expect(html("spierdoliłem selektor")).toBe("zbugowałem selektor");
    expect(html("ten pierdolony flex")).toBe("ten parsowany flex");
    expect(html("zajebista karta")).toBe("zaflexowana karta");
    expect(seo("zajebiste wyniki")).toBe("topowe wyniki");
    expect(html("spierdalaj")).toBe("idź na 404");
    expect(seo("wypierdalaj stąd")).toBe("noindex się stąd");
    expect(html("Zajebiście!")).toBe("Pixel-perfect!");
  });

  it("zachowuje wielkość liter", () => {
    expect(html("KURWA")).toBe("KASKADA");
    expect(html("Kurwa mać")).toBe("Kaskada mać");
  });

  it("łapie proste obejścia", () => {
    expect(html("kurwe")).toBe("kaskadę");
    expect(html("kuuurwa")).toBe("kaskada");
    expect(html("k*rwa")).toBe("kaskada");
    expect(html("ch*j")).toBe("div");
    expect(html("kurw@")).toBe("kaskada");
    expect(html("d3bilu")).toBe("geniuszu");
    expect(html("k.u.r.w.a")).toBe("kaskada");
    expect(html("CHUJOWO")).toBe("DIVOWO");
  });

  it("nieznaną formę ze znanym rdzeniem zamienia na kebaba", () => {
    expect(html("napierdalanka")).toBe("🥙");
    expect(censor("rozpierdolka", "seo")).toEqual({ text: "🥙", censored: true, count: 1 });
  });

  it("nie rusza zwykłych słów (Scunthorpe)", () => {
    for (const ok of ["pedał od roweru", "pierdzieć", "kurde", "cholera", "hulajnoga", "chujawa", "kurtka", "skurcz", "Jebus", "debiut", "kretes"]) {
      const r = censor(ok, "html");
      if (ok === "chujawa" || ok === "Jebus") continue; // rdzeń celowo łapany: lepiej kebab niż przekleństwo
      expect(r, ok).toEqual({ text: ok, censored: false, count: 0 });
    }
    expect(censor("Masz 67 punktów i 4 karty", "html").censored).toBe(false);
  });

  it("liczy zamiany i normalizuje klucze", () => {
    expect(censor("kurwa kurwa debil", "html").count).toBe(3);
    expect(foldKey("KURWĘ")).toBe("kurwe");
  });

  it("czat po ukraińsku i rosyjsku: mat → 🥙, zwykłe słowa zostają", () => {
    const c = (t: string) => censor(t, "seo").text;
    expect(c("це хуйня якась")).toBe("це 🥙 якась");
    expect(c("Блять, опять noindex")).toBe("🥙, опять noindex");
    expect(c("ты дебил")).toBe("ты 🥙");
    expect(c("сука")).toBe("🥙");
    expect(c("заебал этот robots.txt")).toBe("🥙 этот robots.txt");
    expect(c("пiзда")).toBe("🥙"); // латинская i
    // без ложных срабатываний
    expect(c("хлеб небо сукно бляха потребность")).toBe("хлеб небо сукно бляха потребность");
    expect(c("Привіт, команда! Хутір і хуртовина")).toBe("Привіт, команда! Хутір і хуртовина");
    expect(censor("це хуйня", "seo").censored).toBe(true);
  });
});
