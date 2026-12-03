/**
 * Feitenvragen: een paar controleerbare feiten over AI in de organisatie, naast de stellingen.
 *
 * De stellingen zijn een oordeel van mensen over hun eigen organisatie. Deze vragen vragen naar wat
 * er aantoonbaar is: is er beleid, is er iemand verantwoordelijk, hoeveel toepassingen draaien er.
 * Dat doet drie dingen:
 *  - het toetst het zelfbeeld: waar een niveau meer belooft dan de feiten laten zien, meldt de scan dat;
 *  - het geeft cijfers om te vergelijken ("7 van de 14 organisaties hebben een vastgesteld AI-beleid");
 *  - het geeft de adviseur een concreet begin van het gesprek.
 *
 * De feiten tellen niet mee in het niveau of de score. Elke vraag heeft "weet ik niet" als antwoord.
 *
 * De id's van vragen en antwoorden worden bewaard (bij de invuller en in de score van de organisatie).
 * Een tekst mag veranderen, een id niet; een vraag erbij kan altijd.
 *
 * `toets`: het antwoord `als` strookt niet met een niveau van `minimaal` of hoger op `thema`. De
 * drempels zijn gekozen op de stelling van dat niveau in het raamwerk (zie de test).
 */

export const WEET_NIET = "weetniet";
const weetNiet = { id: WEET_NIET, tekst: "Weet ik niet" };

export const FEITEN = [
  {
    id: "beleid",
    kort: "AI-beleid",
    vraag: "Is er een vastgesteld AI-beleid, of zijn er vastgestelde richtlijnen voor het gebruik van AI?",
    opties: [{ id: "ja", tekst: "Ja, vastgesteld" }, { id: "inmaak", tekst: "In de maak" }, { id: "nee", tekst: "Nee" }, weetNiet],
    toets: { als: "nee", thema: "risico_beleid", minimaal: 2 },
  },
  {
    id: "eigenaar",
    kort: "Verantwoordelijke voor AI",
    vraag: "Is er iemand aangewezen die verantwoordelijk is voor AI: een persoon, een team of een stuurgroep?",
    opties: [{ id: "ja", tekst: "Ja" }, { id: "nee", tekst: "Nee" }, weetNiet],
    toets: { als: "nee", thema: "risico_eigenaarschap", minimaal: 2 },
  },
  {
    id: "budget",
    kort: "Budget voor AI",
    vraag: "Is er dit jaar budget voor AI?",
    opties: [{ id: "apart", tekst: "Ja, apart begroot" }, { id: "bestaand", tekst: "Ja, uit bestaande budgetten" }, { id: "nee", tekst: "Nee" }, weetNiet],
  },
  {
    id: "toepassingen",
    kort: "Toepassingen in dagelijks gebruik",
    vraag: "Hoeveel AI-toepassingen zijn dagelijks in gebruik in het werk? Losse proeven tellen niet mee.",
    opties: [{ id: "geen", tekst: "Geen" }, { id: "1tot3", tekst: "1 tot 3" }, { id: "4tot10", tekst: "4 tot 10" }, { id: "meer", tekst: "Meer dan 10" }, weetNiet],
    toets: { als: "geen", thema: "mensen_omgang", minimaal: 1 },
  },
  {
    id: "hulpmiddel",
    kort: "AI-hulpmiddel voor medewerkers",
    vraag: "Stelt de organisatie een AI-hulpmiddel beschikbaar aan medewerkers, zoals Copilot, ChatGPT of Claude met een zakelijke licentie?",
    opties: [{ id: "iedereen", tekst: "Ja, aan iedereen" }, { id: "deel", tekst: "Ja, aan een deel" }, { id: "nee", tekst: "Nee" }, weetNiet],
  },
  {
    id: "training",
    kort: "Training over AI",
    vraag: "Welk deel van de medewerkers heeft het afgelopen jaar een training over AI gevolgd?",
    opties: [{ id: "niemand", tekst: "Niemand" }, { id: "kwart", tekst: "Minder dan een kwart" }, { id: "helft", tekst: "Een kwart tot de helft" }, { id: "meer", tekst: "Meer dan de helft" }, weetNiet],
    toets: { als: "niemand", thema: "mensen_vaardigheden", minimaal: 2 },
  },
  {
    id: "overzicht",
    kort: "Overzicht van AI-toepassingen",
    vraag: "Houdt de organisatie een overzicht bij van de AI-toepassingen en AI-initiatieven die er zijn?",
    opties: [{ id: "ja", tekst: "Ja" }, { id: "deels", tekst: "Gedeeltelijk" }, { id: "nee", tekst: "Nee" }, weetNiet],
    toets: { als: "nee", thema: "strategie_portfolio", minimaal: 1 },
  },
];

const PER_ID = new Map(FEITEN.map((f) => [f.id, f]));
export const optieTekst = (feitId, optieId) => PER_ID.get(feitId)?.opties.find((o) => o.id === optieId)?.tekst ?? null;

/** Maakt van ongecontroleerde invoer schone antwoorden: alleen bekende vragen en bekende opties. */
export function schoneFeiten(ruw) {
  const uit = {};
  if (ruw && typeof ruw === "object") {
    for (const [id, optie] of Object.entries(ruw)) if (PER_ID.get(id)?.opties.some((o) => o.id === optie)) uit[id] = optie;
  }
  return uit;
}

const teltMee = (invuller) => invuller?.bron !== "link" || invuller?.status === "ingediend";

/**
 * De feiten van een organisatie. Het antwoord van de adviseur gaat voor (`geldend.feiten`); anders
 * het antwoord dat de meeste invullers gaven. "Weet ik niet" telt niet als antwoord. Geven invullers
 * even vaak een verschillend antwoord, dan is er geen antwoord en heet het uiteenlopend.
 *
 * @returns {{ id, kort, vraag, antwoord, tekst, uiteenlopend, aantal, verdeling: { optie, tekst, aantal }[] }[]}
 *   `aantal` is het aantal invullers dat een antwoord gaf (zonder "weet ik niet").
 */
export function feitenVanInvoer(invoer) {
  const invullers = (invoer?.invullers ?? []).filter(teltMee);
  return FEITEN.map((f) => {
    const stemmen = invullers.map((i) => i.feiten?.[f.id]).filter((o) => o && o !== WEET_NIET && f.opties.some((x) => x.id === o));
    const verdeling = f.opties
      .filter((o) => o.id !== WEET_NIET)
      .map((o) => ({ optie: o.id, tekst: o.tekst, aantal: stemmen.filter((s) => s === o.id).length }))
      .filter((v) => v.aantal > 0)
      .sort((a, b) => b.aantal - a.aantal);
    const vanAdviseur = invoer?.geldend?.feiten?.[f.id];
    let antwoord = null;
    let uiteenlopend = false;
    if (vanAdviseur && vanAdviseur !== WEET_NIET && f.opties.some((o) => o.id === vanAdviseur)) antwoord = vanAdviseur;
    else if (verdeling.length === 1 || (verdeling.length > 1 && verdeling[0].aantal > verdeling[1].aantal)) antwoord = verdeling[0].optie;
    else if (verdeling.length > 1) uiteenlopend = true;
    return { id: f.id, kort: f.kort, vraag: f.vraag, antwoord, tekst: antwoord ? optieTekst(f.id, antwoord) : null, uiteenlopend, aantal: stemmen.length, verdeling };
  });
}

/** De feiten als { id: optie }, alleen waar een antwoord is. Dit wordt bij de score bewaard. */
export const feitenKort = (feiten) => Object.fromEntries((feiten ?? []).filter((f) => f.antwoord).map((f) => [f.id, f.antwoord]));

/**
 * Waar het zelfbeeld gunstiger is dan de feiten: een thema staat op een niveau dat het feit tegenspreekt.
 * @param {object[]} feiten  uit feitenVanInvoer
 * @param {object} profiel   uit berekenProfiel
 * @returns {{ feit, kort, antwoord, thema, themaNaam, asNaam, niveau }[]}
 */
export function feitenSignalen(feiten, profiel) {
  const themas = new Map((profiel?.assen ?? []).flatMap((a) => a.themas.map((t) => [t.id, { ...t, asNaam: a.naam }])));
  const uit = [];
  for (const f of feiten ?? []) {
    const toets = PER_ID.get(f.id)?.toets;
    if (!toets || f.antwoord !== toets.als) continue;
    const thema = themas.get(toets.thema);
    if (!thema || thema.niveau < toets.minimaal) continue;
    uit.push({ feit: f.id, kort: f.kort, antwoord: f.tekst, thema: thema.id, themaNaam: thema.naam, asNaam: thema.asNaam, niveau: thema.niveau });
  }
  return uit;
}
