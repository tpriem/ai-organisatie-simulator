/**
 * Overgenomen uit de losse AI-volwassenheidsscan, samen met benchmark.js. In deze tool is de
 * vergelijking met andere organisaties nog niet aangesloten: er worden geen scores bewaard en deze
 * lijsten worden nergens getoond.
 *
 * De kenmerken van een organisatie waarop de scan vergelijkt: de sector en de grootte.
 *
 * Een korte eigen indeling, bewust geen officiële (SBI, CBS): wie zich aanmeldt moet in één oogopslag
 * zijn eigen sector en grootte herkennen. De id's staan bij de organisatie in de database; een naam
 * mag later veranderen, een id niet. Een sector of klasse erbij kan altijd; samenvoegen of weghalen
 * raakt de organisaties die hem al hebben gekozen.
 */

export const SECTOREN = [
  { id: "zorg", naam: "Zorg en welzijn" },
  { id: "onderwijs", naam: "Onderwijs en onderzoek" },
  { id: "overheid", naam: "Overheid en publieke sector" },
  { id: "wonen", naam: "Wonen, bouw en vastgoed" },
  { id: "industrie", naam: "Industrie en techniek" },
  { id: "handel", naam: "Handel en retail" },
  { id: "logistiek", naam: "Transport en logistiek" },
  { id: "zakelijk", naam: "Zakelijke dienstverlening" },
  { id: "financieel", naam: "Financiële dienstverlening" },
  { id: "ict", naam: "ICT en media" },
  { id: "horeca", naam: "Horeca, recreatie en cultuur" },
  { id: "anders", naam: "Anders" },
];

/** Naar het aantal medewerkers. */
export const GROOTTES = [
  { id: "tot10", naam: "Minder dan 10 medewerkers", kort: "minder dan 10 medewerkers" },
  { id: "10tot50", naam: "10 tot 50 medewerkers", kort: "10 tot 50 medewerkers" },
  { id: "50tot250", naam: "50 tot 250 medewerkers", kort: "50 tot 250 medewerkers" },
  { id: "250tot1000", naam: "250 tot 1.000 medewerkers", kort: "250 tot 1.000 medewerkers" },
  { id: "1000plus", naam: "1.000 medewerkers of meer", kort: "1.000 medewerkers of meer" },
];

export const sectorVan = (id) => SECTOREN.find((s) => s.id === id) ?? null;
export const grootteVan = (id) => GROOTTES.find((g) => g.id === id) ?? null;
export const isSector = (id) => sectorVan(id) !== null;
export const isGrootte = (id) => grootteVan(id) !== null;
