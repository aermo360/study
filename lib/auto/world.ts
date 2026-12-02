/**
 * Świat symulatora: sklep „Ziarno” (palarnia kawy online), jego arkusze Google, kanały Slacka i skrzynki.
 * Dane kampanii to te same liczby co w public/materialy/ai-w-marketingu/kampania.csv.
 */

export type SheetDef = {
  id: string;
  file: string;
  tab: string;
  headers: string[];
};

export const SHEETS: SheetDef[] = [
  {
    id: "zgloszenia",
    file: "Ziarno · Obsługa klienta",
    tab: "Zgłoszenia",
    headers: ["Data", "E-mail", "Kategoria", "Pilne", "Język", "Streszczenie"],
  },
  {
    id: "partnerzy",
    file: "Ziarno · Obsługa klienta",
    tab: "Partnerzy",
    headers: ["Data", "E-mail", "Imię", "Propozycja"],
  },
  {
    id: "kampanie",
    file: "Ziarno · Marketing",
    tab: "Kampanie",
    headers: ["kanal", "tydzien", "wydatek_zl", "wyswietlenia", "klikniecia", "konwersje", "przychod_zl"],
  },
  {
    id: "raporty",
    file: "Ziarno · Marketing",
    tab: "Raporty",
    headers: ["Data", "Tytuł", "Treść"],
  },
  { id: "nowosci", file: "Ziarno · Marketing", tab: "Nowości", headers: ["nazwa", "pochodzenie", "nuty", "cena_zl", "link"] },
];

export const sheetById = (id: string): SheetDef | undefined => SHEETS.find((s) => s.id === id);

export const SLACK_CHANNELS = ["#obsluga", "#marketing", "#ogolny", "#zarzad"];

export const FORM_FIELDS = ["data", "imie", "email", "telefon", "adres", "temat", "wiadomosc"] as const;
export const FORM_LABELS: Record<(typeof FORM_FIELDS)[number], string> = {
  data: "Sygnatura czasowa",
  imie: "Imię i nazwisko",
  email: "Adres e-mail",
  telefon: "Telefon",
  adres: "Adres do wysyłki",
  temat: "Temat",
  wiadomosc: "Wiadomość",
};

/** Dane kampanii (kanał, tydzień, wydatek, wyświetlenia, kliknięcia, konwersje, przychód). */
const RAW = `Google;1;1737;40520;1399;56;11963
Meta;1;1395;148827;1767;38;8092
TikTok;1;927;216339;1339;9;1648
Email;1;137;10974;585;25;5121
Google;2;1813;42301;1460;58;12489
Meta;2;1460;155702;1849;40;8466
TikTok;2;820;191436;1185;8;1459
Email;2;150;12018;641;27;5608
Google;3;1633;38115;1316;53;11253
Meta;3;1480;157877;1875;40;8585
TikTok;3;823;191934;1188;8;1462
Email;3;138;11018;588;25;5142
Google;4;1773;41366;1428;57;12213
Meta;4;1598;170459;911;20;4171
TikTok;4;832;194200;1202;8;1480
Email;4;142;11336;605;26;5290
Google;5;1846;43070;1487;59;12716
Meta;5;1634;174327;2070;45;9479
TikTok;5;914;213238;1320;9;1625
Email;5;147;11752;627;26;5484
Google;6;1971;46001;1588;64;13581
Meta;6;1364;145491;1728;37;7911
TikTok;6;965;225056;1393;10;1715
Email;6;144;11495;613;26;5364`;

export const CAMPAIGN_ROWS: Record<string, string>[] = RAW.split("\n").map((l) => {
  const [kanal, tydzien, wydatek_zl, wyswietlenia, klikniecia, konwersje, przychod_zl] = l.split(";");
  return {
    kanal,
    tydzien,
    wydatek_zl,
    wyswietlenia,
    klikniecia,
    konwersje,
    przychod_zl,
  };
});

/** Sumy per kanał (prawda do oceny raportu). */
export function campaignTotals(): Record<
  string,
  {
    spend: number;
    revenue: number;
    conversions: number;
    roas: number;
    cpa: number;
  }
> {
  const out: Record<
    string,
    {
      spend: number;
      revenue: number;
      conversions: number;
      roas: number;
      cpa: number;
    }
  > = {};
  for (const r of CAMPAIGN_ROWS) {
    const t = (out[r.kanal] ??= {
      spend: 0,
      revenue: 0,
      conversions: 0,
      roas: 0,
      cpa: 0,
    });
    t.spend += Number(r.wydatek_zl);
    t.revenue += Number(r.przychod_zl);
    t.conversions += Number(r.konwersje);
  }
  for (const t of Object.values(out)) {
    t.roas = Math.round((t.revenue / t.spend) * 100) / 100;
    t.cpa = Math.round((t.spend / t.conversions) * 100) / 100;
  }
  return out;
}

export const CHANNELS = ["Google", "Meta", "TikTok", "Email"];

/** Fakty sklepu, które wolno podać klientowi (do promptu ze szkicem odpowiedzi). */
export const SHOP_FACTS = [
  "Zwrot: 14 dni od doręczenia, kawa nieotwarta.",
  "Reklamacja: odpowiadamy w 3 dni robocze, wymiana albo zwrot pieniędzy.",
  "Wysyłka: 1–2 dni robocze, darmowa od 150 zł.",
  "Kontakt: kontakt@ziarno.pl, pon.–pt. 9–17.",
];

/** Nowe kawy w ofercie (arkusz „Nowości”): dane do postów. */
export const NEW_PRODUCTS: Record<string, string>[] = [
  { nazwa: "Etiopia Guji", pochodzenie: "Etiopia, region Guji, obróbka naturalna", nuty: "truskawka, jaśmin, czekolada mleczna", cena_zl: "62", link: "https://ziarno.pl/etiopia-guji" },
  { nazwa: "Kenia Nyeri AA", pochodzenie: "Kenia, region Nyeri, obróbka myta", nuty: "czarna porzeczka, grejpfrut, trzcina cukrowa", cena_zl: "68", link: "https://ziarno.pl/kenia-nyeri" },
  { nazwa: "Gwatemala Huehuetenango", pochodzenie: "Gwatemala, wysokość 1800 m n.p.m.", nuty: "kakao, orzech laskowy, śliwka", cena_zl: "54", link: "https://ziarno.pl/gwatemala-huehue" },
  { nazwa: "Brazylia Cerrado Decaf", pochodzenie: "Brazylia, Cerrado, bezkofeinowa (metoda Swiss Water)", nuty: "karmel, orzechy, kakao", cena_zl: "49", link: "https://ziarno.pl/brazylia-decaf" },
  { nazwa: "Zestaw Świąteczny", pochodzenie: "trzy kawy po 100 g w pudełku prezentowym", nuty: "piernik, pomarańcza, czekolada", cena_zl: "89", link: "https://ziarno.pl/zestaw-swiateczny" },
];

/** Dane arkuszy do „Pobierz wiersze”. */
export const SHEET_DATA: Record<string, Record<string, string>[]> = { kampanie: CAMPAIGN_ROWS, nowosci: NEW_PRODUCTS };
