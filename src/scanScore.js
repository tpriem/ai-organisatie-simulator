import { RAAMWERK_VERSIE, nietNodig, berekenProfiel, teltMee } from "./volwassenheid.js";
import { schoneFeiten } from "./feiten.js";

/**
 * De score: hoe ver een organisatie onderweg is, per onderdeel op een schaal van 0 tot 100.
 *
 * Het niveau (volwassenheid.js) is streng: het zwakste thema bepaalt het niveau van een onderdeel, en
 * "deels" telt niet. Dat zegt wat er echt staat, maar veel organisaties staan daardoor op niveau 0 of
 * 1 en lijken op elkaar. De score telt alles mee wat is bereikt en maakt organisaties zo onderling
 * vergelijkbaar. De twee horen naast elkaar: het niveau is het oordeel, de score de voortgang.
 *
 * Rekenregels:
 *  - Per stelling: ja = 2 punten, deels = 1, nee of niet beantwoord = 0.
 *  - "Niet van toepassing" telt niet mee: de stelling valt uit het maximum. Zo wint of verliest een
 *    organisatie er geen punten mee.
 *  - Stellingen boven het breekpunt van een thema (zie nietNodig) tellen als 0, ook als er toevallig
 *    een antwoord staat. De vragenlijst slaat die stellingen over; met één regel voor iedereen blijft
 *    de score vergelijkbaar, hoe de lijst ook is ingevuld.
 *  - De score van een onderdeel is het aantal punten als percentage van het maximum. Onderdelen hebben
 *    10 of 15 stellingen; als percentage wegen ze even zwaar.
 *  - De totaalscore is het gemiddelde van de acht onderdelen, niet van de honderd stellingen.
 *  - "Doen" en "borgen": dezelfde telling over alleen de vaardigheidsstellingen of alleen de
 *    borgingsstellingen.
 *  - Meerdere invullers (berekenScoreVanInvoer): per stelling telt het gemiddelde van de punten van
 *    wie hem heeft beantwoord. Voor het niveau telt het strengste antwoord, en dan zakt een
 *    organisatie vanzelf naarmate er meer mensen invullen; met het gemiddelde hangt de score daar
 *    niet van af, en dat is nodig om organisaties te vergelijken. Wie een stelling leeg laat ("weet
 *    ik niet") trekt het gemiddelde niet omlaag; een stelling die niemand beantwoordt telt als 0.
 */

export const PUNTEN = { ja: 2, deels: 1, nee: 0 };
export const MAX_PER_STELLING = 2;

const leeg = () => ({ punten: 0, maximum: 0 });
const tel = (bij, stuk) => {
  bij.punten += stuk.punten;
  bij.maximum += stuk.maximum;
};
const procent = ({ punten, maximum }) => (maximum > 0 ? Math.round((punten / maximum) * 100) : null);
const gemiddelde = (waarden) => {
  const geldig = waarden.filter((w) => w !== null);
  return geldig.length ? Math.round(geldig.reduce((s, w) => s + w, 0) / geldig.length) : null;
};

/** De punten van één beoordeeld thema (uit berekenProfiel), gesplitst in doen en borgen. */
function scoreVanThema(thema) {
  const antwoorden = Object.fromEntries(thema.stellingen.filter((s) => s.antwoord !== null).map((s) => [s.id, s.antwoord]));
  const boven = nietNodig(thema, antwoorden);
  const alles = leeg();
  const doen = leeg();
  const borgen = leeg();
  for (const s of thema.stellingen) {
    const overgeslagen = boven.has(s.id);
    if (!overgeslagen && s.antwoord === "nvt") continue;
    const stuk = { punten: overgeslagen ? 0 : (PUNTEN[s.antwoord] ?? 0), maximum: MAX_PER_STELLING };
    tel(alles, stuk);
    tel(s.kant === "borging" ? borgen : doen, stuk);
  }
  return { id: thema.id, naam: thema.naam, gemeten: thema.gemeten, alles, doen, borgen };
}

/**
 * @param {object} profiel de uitkomst van berekenProfiel
 * @returns {{ raamwerkVersie, soort, volledig, totaal, doen, borgen, assen: object[] }}
 *   `soort` is "getoetst" als een adviseur bewijs heeft vastgelegd, anders "zelf" (zelfbeoordeling).
 *   `volledig` is waar als alle onderdelen zijn gemeten; alleen dan is de totaalscore te vergelijken.
 *   Een onderdeel waar niets is beantwoord heeft score null.
 */
export function berekenScore(profiel) {
  const assen = (profiel?.assen ?? []).map((a) => {
    const themas = a.themas.map(scoreVanThema);
    const alles = leeg();
    const doen = leeg();
    const borgen = leeg();
    for (const t of themas) {
      tel(alles, t.alles);
      tel(doen, t.doen);
      tel(borgen, t.borgen);
    }
    const gemeten = Boolean(a.gemeten);
    return {
      id: a.id,
      naam: a.naam,
      kant: a.kant,
      gemeten,
      niveau: a.niveau,
      punten: alles.punten,
      maximum: alles.maximum,
      score: gemeten ? procent(alles) : null,
      doen: gemeten ? procent(doen) : null,
      borgen: gemeten ? procent(borgen) : null,
      themas: themas.map((t) => ({ id: t.id, naam: t.naam, punten: t.alles.punten, maximum: t.alles.maximum, score: t.gemeten ? procent(t.alles) : null })),
    };
  });
  const gemeten = assen.filter((a) => a.gemeten);
  return {
    raamwerkVersie: profiel?.raamwerkVersie ?? RAAMWERK_VERSIE,
    soort: profiel?.bewijsGebruikt ? "getoetst" : "zelf",
    volledig: assen.length > 0 && gemeten.length === assen.length,
    totaal: gemiddelde(gemeten.map((a) => a.score)),
    doen: gemiddelde(gemeten.map((a) => a.doen)),
    borgen: gemiddelde(gemeten.map((a) => a.borgen)),
    assen,
  };
}

/** Wat één invuller op één stelling scoort: punten, "nvt" (telt niet mee) of null (leeg gelaten). */
function waardeVan(stelling, antwoorden, boven) {
  if (boven.has(stelling.id)) return 0;
  const a = antwoorden[stelling.id];
  if (a === "nvt") return "nvt";
  return a in PUNTEN ? PUNTEN[a] : null;
}

/**
 * De score van een organisatie uit de volledige invoer. Met één invuller (of alleen het oordeel van de
 * adviseur) is dit gelijk aan berekenScore; met meer invullers het gemiddelde per stelling.
 *
 * Het oordeel van de adviseur op een stelling (`geldend`) vervangt daar de antwoorden van alle
 * invullers, net als bij het niveau.
 *
 * @returns dezelfde vorm als berekenScore, met `aantalInvullers` erbij. De punten en het maximum
 *          per onderdeel zijn dan gemiddelden en kunnen een decimaal hebben.
 */
export function berekenScoreVanInvoer(invoer) {
  const profiel = berekenProfiel(invoer);
  const geldend = invoer?.geldend?.antwoorden ?? {};
  const tellers = (invoer?.invullers ?? []).filter(teltMee).filter((i) => Object.keys(i.antwoorden ?? {}).length > 0);
  // Per persoon de antwoorden zoals ze gelden: het eigen antwoord, tenzij de adviseur heeft geoordeeld.
  const personen = tellers.length > 0 ? tellers.map((i) => ({ ...i.antwoorden, ...geldend })) : [geldend];

  const assen = profiel.assen.map((a) => {
    const alles = leeg();
    const doen = leeg();
    const borgen = leeg();
    const themas = a.themas.map((t) => {
      const perPersoon = personen.map((antwoorden) => ({ antwoorden, boven: nietNodig(t, antwoorden) }));
      const vanThema = leeg();
      const stellingen = [];
      for (const s of t.stellingen) {
        const waarden = perPersoon.map((p) => waardeVan(s, p.antwoorden, p.boven));
        const getallen = waarden.filter((w) => typeof w === "number");
        // Wat de mensen zelf antwoordden (zonder de stellingen die voor hen zijn overgeslagen).
        const gegeven = perPersoon.filter((p) => !p.boven.has(s.id)).map((p) => p.antwoorden[s.id]);
        const aantal = (a) => gegeven.filter((x) => x === a).length;
        const detail = {
          id: s.id,
          niveau: s.niveau,
          kant: s.kant,
          tekst: s.tekst,
          bewijsvraag: s.bewijsvraag,
          bewijsvoorbeelden: s.bewijsvoorbeelden ?? [],
          ja: aantal("ja"),
          deels: aantal("deels"),
          nee: aantal("nee"),
          nvt: aantal("nvt"),
          // Bij hoeveel invullers deze stelling niet is gevraagd, en hoeveel hem leeg lieten.
          nietGevraagd: perPersoon.filter((p) => p.boven.has(s.id)).length,
          leeg: gegeven.filter((x) => !x).length,
          // Voor iedereen overgeslagen: een lagere stelling was nog niet gehaald.
          overgeslagen: perPersoon.length > 0 && perPersoon.every((p) => p.boven.has(s.id)),
          telt: true,
          punten: 0,
        };
        // Niemand een antwoord en iemand "n.v.t.": de stelling telt niet mee.
        if (getallen.length === 0 && waarden.includes("nvt")) {
          stellingen.push({ ...detail, telt: false, punten: null });
          continue;
        }
        const stuk = { punten: getallen.length ? getallen.reduce((x, y) => x + y, 0) / getallen.length : 0, maximum: MAX_PER_STELLING };
        stellingen.push({ ...detail, punten: stuk.punten });
        tel(vanThema, stuk);
        tel(alles, stuk);
        tel(s.kant === "borging" ? borgen : doen, stuk);
      }
      return { id: t.id, naam: t.naam, beschrijving: t.beschrijving, punten: vanThema.punten, maximum: vanThema.maximum, score: t.gemeten ? procent(vanThema) : null, stellingen };
    });
    const gemeten = Boolean(a.gemeten);
    return {
      id: a.id,
      naam: a.naam,
      kant: a.kant,
      beschrijving: a.beschrijving,
      gemeten,
      niveau: a.niveau,
      doel: a.doel,
      punten: alles.punten,
      maximum: alles.maximum,
      score: gemeten ? procent(alles) : null,
      doen: gemeten ? procent(doen) : null,
      borgen: gemeten ? procent(borgen) : null,
      themas,
    };
  });
  const gemeten = assen.filter((a) => a.gemeten);
  return {
    raamwerkVersie: profiel.raamwerkVersie ?? RAAMWERK_VERSIE,
    soort: profiel.bewijsGebruikt ? "getoetst" : "zelf",
    aantalInvullers: tellers.length,
    volledig: assen.length > 0 && gemeten.length === assen.length,
    totaal: gemiddelde(gemeten.map((a) => a.score)),
    doen: gemiddelde(gemeten.map((a) => a.doen)),
    borgen: gemiddelde(gemeten.map((a) => a.borgen)),
    assen,
  };
}

/**
 * De score van één thema voor één stel antwoorden, van 0 tot 100. Null als er in dit thema niets is
 * beantwoord. Dezelfde regels als hierboven; gebruikt om rollen met elkaar te vergelijken.
 */
export function themaScoreVan(thema, antwoorden) {
  if (!thema.stellingen.some((s) => antwoorden?.[s.id])) return null;
  const boven = nietNodig(thema, antwoorden);
  const som = leeg();
  for (const s of thema.stellingen) {
    const w = waardeVan(s, antwoorden, boven);
    if (w === "nvt") continue;
    tel(som, { punten: w ?? 0, maximum: MAX_PER_STELLING });
  }
  return procent(som);
}

/**
 * De score in de vorm waarin hij bij de organisatie wordt bewaard, voor de vergelijking met andere
 * organisaties: alleen de getallen, geen antwoorden. Null zolang niet alle onderdelen zijn gemeten.
 */
export function scoreMomentopname(score, { op = new Date(), feiten = null } = {}) {
  // Een onderdeel waar alles "niet van toepassing" is heeft geen score; dan is er niets te vergelijken.
  if (!score?.volledig || score.totaal === null || score.assen.some((a) => a.score === null)) return null;
  return {
    versie: score.raamwerkVersie,
    op: op instanceof Date ? op.toISOString() : String(op),
    soort: score.soort,
    totaal: score.totaal,
    doen: score.doen,
    borgen: score.borgen,
    assen: Object.fromEntries(score.assen.map((a) => [a.id, a.score])),
    // Hoeveel mensen invulden, en de feiten over de organisatie (zie feiten.js): { vraag: antwoord }.
    invullers: Number.isInteger(score.aantalInvullers) ? score.aantalInvullers : null,
    feiten: schoneFeiten(feiten),
  };
}

/** Controleert een bewaarde momentopname; geeft hem geschoond terug of null. */
export function leesMomentopname(ruw) {
  if (!ruw || typeof ruw !== "object" || typeof ruw.versie !== "string" || !ruw.assen || typeof ruw.assen !== "object") return null;
  const getal = (w) => (Number.isFinite(w) && w >= 0 && w <= 100 ? Math.round(w) : null);
  const assen = {};
  for (const [id, w] of Object.entries(ruw.assen)) {
    const g = getal(w);
    if (g === null) return null;
    assen[id] = g;
  }
  if (Object.keys(assen).length === 0 || getal(ruw.totaal) === null) return null;
  return {
    versie: ruw.versie,
    op: typeof ruw.op === "string" ? ruw.op : null,
    soort: ruw.soort === "getoetst" ? "getoetst" : "zelf",
    totaal: getal(ruw.totaal),
    doen: getal(ruw.doen),
    borgen: getal(ruw.borgen),
    assen,
    invullers: Number.isInteger(ruw.invullers) && ruw.invullers >= 0 ? ruw.invullers : null,
    feiten: schoneFeiten(ruw.feiten),
  };
}
