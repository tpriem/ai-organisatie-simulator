import { sectorVan, grootteVan } from "./kenmerken.js";
import { FEITEN, WEET_NIET } from "./feiten.js";

/**
 * De vergelijking met andere organisaties.
 *
 * Van elke organisatie die de scan volledig heeft ingevuld wordt de score bewaard (scanScore.js,
 * scoreMomentopname): alleen de getallen per onderdeel, geen antwoorden. Hier wordt daaruit de
 * vergelijkingsgroep van één organisatie samengesteld en per onderdeel uitgerekend waar de groep
 * staat.
 *
 * Uitgangspunten:
 *  - Vergeleken wordt met de mediaan (de middelste organisatie), niet met het gemiddelde: één
 *    uitschieter trekt een gemiddelde scheef, zeker in een kleine groep.
 *  - Een groep telt pas vanaf MIN_GROEP organisaties. Daaronder is een kwartiel geen kwartiel en zou
 *    een enkele organisatie herkenbaar worden.
 *  - De groep is zo vergelijkbaar als de aantallen toelaten: eerst dezelfde sector en grootte, dan
 *    dezelfde sector, dan alle organisaties. De organisatie zelf zit er nooit in.
 *  - Alleen metingen van dezelfde versie van het raamwerk worden vergeleken.
 *  - Zelfbeoordeeld en door een adviseur getoetst staan door elkaar in de groep; de uitkomst zegt
 *    hoeveel van elk. Een zelfbeoordeling valt doorgaans gunstiger uit dan een getoetste meting.
 */

export const MIN_GROEP = 10;

const oplopend = (a, b) => a - b;

/** Kwantiel met lineaire interpolatie tussen de twee dichtstbijzijnde waarden. */
export function kwantiel(waarden, q) {
  const rij = [...waarden].sort(oplopend);
  if (rij.length === 0) return null;
  const plek = (rij.length - 1) * q;
  const onder = Math.floor(plek);
  const boven = Math.ceil(plek);
  return rij[onder] + (rij[boven] - rij[onder]) * (plek - onder);
}

const verdeling = (waarden) => ({
  mediaan: Math.round(kwantiel(waarden, 0.5)),
  q1: Math.round(kwantiel(waarden, 0.25)),
  q3: Math.round(kwantiel(waarden, 0.75)),
});

/** Waar een score staat ten opzichte van de middelste helft van de groep. */
export function positieVan(score, { q1, q3 }) {
  if (score === null || score === undefined) return null;
  if (score > q3) return "boven";
  if (score < q1) return "onder";
  return "midden";
}

export const POSITIE_TEKST = { boven: "bovenste kwart", midden: "middelste helft", onder: "onderste kwart" };

function groepLabel(soort, eigen) {
  const sector = sectorVan(eigen.sector)?.naam;
  const grootte = grootteVan(eigen.grootte)?.kort;
  if (soort === "sector-grootte") return `${sector}, ${grootte}`;
  if (soort === "sector") return sector;
  return "Alle organisaties";
}

/**
 * @param {object[]} alle  organisaties met een bewaarde score: { id, sector, grootte, score }
 *                         waarbij score de momentopname is ({ versie, soort, totaal, doen, borgen, assen })
 * @param {object} eigen   { id, sector, grootte, score } van de organisatie die wordt vergeleken;
 *                         score mag de momentopname zijn of null (dan alleen de groep, geen posities)
 * @returns {object} { beschikbaar: true, groep, perAs, totaal, doen, borgen }
 *                   of { beschikbaar: false, aantal, nodig } als er nog te weinig organisaties zijn
 */
export function berekenBenchmark(alle, eigen, { minimum = MIN_GROEP } = {}) {
  const versie = eigen?.score?.versie ?? null;
  const anderen = (alle ?? []).filter((o) => o?.score && o.id !== eigen?.id && (versie === null || o.score.versie === versie));

  const kandidaten = [];
  if (eigen?.sector && eigen?.grootte) kandidaten.push({ soort: "sector-grootte", leden: anderen.filter((o) => o.sector === eigen.sector && o.grootte === eigen.grootte) });
  if (eigen?.sector) kandidaten.push({ soort: "sector", leden: anderen.filter((o) => o.sector === eigen.sector) });
  kandidaten.push({ soort: "alle", leden: anderen });

  const gekozen = kandidaten.find((k) => k.leden.length >= minimum);
  if (!gekozen) return { beschikbaar: false, aantal: anderen.length, nodig: minimum };

  const { leden } = gekozen;
  const asIds = Object.keys(leden[0].score.assen);
  const perAs = {};
  for (const id of asIds) {
    const waarden = leden.map((o) => o.score.assen[id]).filter((w) => Number.isFinite(w));
    if (waarden.length < minimum) continue;
    const v = verdeling(waarden);
    const score = eigen?.score?.assen?.[id] ?? null;
    perAs[id] = { ...v, score, verschil: score === null ? null : score - v.mediaan, positie: positieVan(score, v) };
  }
  const los = (sleutel) => {
    const waarden = leden.map((o) => o.score[sleutel]).filter((w) => Number.isFinite(w));
    if (waarden.length < minimum) return null;
    const v = verdeling(waarden);
    const score = eigen?.score?.[sleutel] ?? null;
    return { ...v, score, verschil: score === null ? null : score - v.mediaan, positie: positieVan(score, v) };
  };

  return {
    beschikbaar: true,
    groep: {
      soort: gekozen.soort,
      label: groepLabel(gekozen.soort, eigen),
      aantal: leden.length,
      getoetst: leden.filter((o) => o.score.soort === "getoetst").length,
    },
    perAs,
    totaal: los("totaal"),
    doen: los("doen"),
    borgen: los("borgen"),
    feiten: feitenVanGroep(leden, minimum),
  };
}

/**
 * Per feitenvraag hoe de groep antwoordde: het aantal organisaties per antwoord, meest gegeven eerst.
 * Alleen vragen waarop genoeg organisaties een antwoord gaven.
 * @returns {{ [feitId]: { aantal, verdeling: { optie, tekst, aantal }[] } }}
 */
function feitenVanGroep(leden, minimum) {
  const uit = {};
  for (const f of FEITEN) {
    const antwoorden = leden.map((o) => o.score.feiten?.[f.id]).filter((a) => a && a !== WEET_NIET);
    if (antwoorden.length < minimum) continue;
    const verdeling = f.opties
      .filter((o) => o.id !== WEET_NIET)
      .map((o) => ({ optie: o.id, tekst: o.tekst, aantal: antwoorden.filter((a) => a === o.id).length }))
      .filter((v) => v.aantal > 0)
      .sort((a, b) => b.aantal - a.aantal);
    uit[f.id] = { aantal: antwoorden.length, verdeling };
  }
  return uit;
}

/**
 * Waar de aandacht naartoe moet, meest dringend eerst.
 *
 * Met een vergelijkingsgroep: de onderdelen die het verst onder de mediaan van de groep liggen. Het
 * laagste onderdeel is niet vanzelf het dringendste: ligt de hele groep daar laag, dan is dat de
 * stand van het vak. Zonder groep: de onderdelen met de laagste score.
 *
 * @returns {{ id, naam, score, mediaan, verschil }[]} alle gemeten onderdelen, gesorteerd
 */
export function aandachtspunten(score, benchmark = null) {
  const assen = (score?.assen ?? []).filter((a) => a.score !== null);
  const metGroep = Boolean(benchmark?.beschikbaar);
  const rijen = assen.map((a) => {
    const b = metGroep ? benchmark.perAs[a.id] : null;
    return { id: a.id, naam: a.naam, score: a.score, mediaan: b?.mediaan ?? null, verschil: b ? a.score - b.mediaan : null };
  });
  return rijen.sort((x, y) => (metGroep && x.verschil !== null && y.verschil !== null ? x.verschil - y.verschil || x.score - y.score : x.score - y.score));
}
