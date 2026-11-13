// Het publieke adres van de site, voor wat geen verzoek bij de hand heeft: de sitemap, robots.txt en de
// adressen in de kop van een pagina (deelplaatje, canonieke link). Voor links in mails en naar klanten
// blijft lib/siteOrigin.js de plek, omdat die het adres van het verzoek kent.
export const SITE_URL = (process.env.SITE_URL || "https://www.transformation-simulation.ai").replace(/\/+$/, "");

/** De naam van de tool zoals hij in titels en deelkaarten staat. */
export const SITE_NAAM = "AI Organisatie Transformatie Simulator";
