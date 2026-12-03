import { THEMAS, antwoordenPerRol } from "./volwassenheid.js";
import { themaScoreVan } from "./scanScore.js";

/**
 * De bouwstenen voor het verhalende rapport (rapportVerhaal.js): de norm, waar een score staat ten
 * opzichte van die norm, waar de invullers het eens zijn, en wat er moet gebeuren om een score te
 * verbeteren. Alles volgt uit de antwoorden; dezelfde antwoorden geven altijd hetzelfde rapport.
 *
 * De norm. Het raamwerk heeft vijf niveaus; het derde, Gestuurd, is het punt waarop AI geen los
 * initiatief meer is: er is een eigenaar, er zijn afspraken, het wordt gemeten en bijgestuurd. Dat is
 * het doel waar het rapport naar meet. In punten is niveau 3 een score van 60 (drie van de vijf
 * treden). Stelt een adviseur voor een onderdeel een ander doelniveau in, dan schuift de norm mee.
 * De norm is een uitgangspunt van het raamwerk, geen gemiddelde van andere organisaties; daarvoor is
 * de vergelijkingsgroep (benchmark.js).
 */

export const PUNTEN_PER_NIVEAU = 20;
export const normVan = (doelNiveau) => (Number.isInteger(doelNiveau) ? doelNiveau : 3) * PUNTEN_PER_NIVEAU;

/** Waar een score staat ten opzichte van de norm. */
export function positie(score, norm) {
  if (score === null || score === undefined) return null;
  const verschil = score - norm;
  if (verschil >= 0) return { id: "boven", tekst: verschil === 0 ? "op de norm" : "boven de norm", verschil };
  if (verschil >= -15) return { id: "net", tekst: "net onder de norm", verschil };
  if (verschil >= -35) return { id: "onder", tekst: "onder de norm", verschil };
  return { id: "ver", tekst: "ver onder de norm", verschil };
}

// ---- Wat er is ingevuld ------------------------------------------------------------------------

/**
 * Hoe een stelling er in het rapport bij staat: "ja", "deels", "nee", "nvt" of "open" (niet gevraagd
 * of door niemand beantwoord). Bij meerdere invullers telt het gemiddelde: dichter bij ja dan bij
 * deels heet ja, dichter bij nee dan bij deels heet nee.
 */
export function standVan(stelling) {
  if (!stelling.telt) return "nvt";
  const gegeven = stelling.ja + stelling.deels + stelling.nee;
  if (gegeven === 0) return "open";
  if (stelling.punten >= 1.5) return "ja";
  if (stelling.punten >= 0.5) return "deels";
  return "nee";
}

/** Zijn de invullers het over deze stelling oneens? Zowel "ja" als "nee" komt voor. */
export const verdeeld = (stelling) => stelling.ja > 0 && stelling.nee > 0;

/** "2× ja, 1× nee": alleen zinvol bij meer dan één invuller. */
export function stemmen(stelling) {
  const delen = [];
  if (stelling.ja) delen.push(`${stelling.ja}× ja`);
  if (stelling.deels) delen.push(`${stelling.deels}× deels`);
  if (stelling.nee) delen.push(`${stelling.nee}× nee`);
  if (stelling.nvt) delen.push(`${stelling.nvt}× n.v.t.`);
  if (stelling.leeg) delen.push(`${stelling.leeg}× leeg gelaten`);
  if (stelling.nietGevraagd) delen.push(`${stelling.nietGevraagd}× niet gevraagd`);
  return delen.join(", ");
}

// ---- Wat er moet gebeuren ----------------------------------------------------------------------

/**
 * De eerstvolgende stap van een thema: de laagste trede die er in het rapport niet als "ja" bij staat.
 * Een trede waar bijna iedereen ja op zegt geldt als gehaald; anders zou het rapport een stap
 * aanwijzen die al zo goed als gezet is. Die stelling waarmaken levert de punten op die er nog aan ontbreken; `winst` is wat dat op de score van het thema
 * scheelt (afgerond).
 * @param {object} thema een thema uit berekenScoreVanInvoer
 * @returns {{ niveau, tekst, deels, voorbeelden, vraag, winst } | null} null als alles staat
 */
export function verbeterstap(thema) {
  const kandidaten = thema.stellingen.filter((s) => s.telt).sort((a, b) => a.niveau - b.niveau);
  const stap = kandidaten.find((s) => standVan(s) !== "ja");
  if (!stap) return null;
  return {
    stellingId: stap.id,
    niveau: stap.niveau,
    tekst: stap.tekst,
    // Er is al een begin gemaakt.
    deels: stap.punten > 0,
    voorbeelden: stap.bewijsvoorbeelden ?? [],
    vraag: stap.bewijsvraag ?? null,
    winst: thema.maximum > 0 ? Math.round(((2 - stap.punten) / thema.maximum) * 100) : 0,
  };
}

// ---- De vraag voor de leiding ------------------------------------------------------------------

/**
 * Per onderdeel de vraag die een bestuurder zich stelt, in gewone woorden. Het rapport is een
 * routekaart voor de leiding, geen technisch plan: het opent elk onderdeel met deze vraag en niet met
 * de omschrijving uit het raamwerk.
 */
export const LEIDERSVRAAG = {
  strategie: "Weet iedereen waarom u met AI werkt, wat het moet opleveren en wie beslist wat doorgaat en wat stopt?",
  mensen: "Kunnen en durven uw mensen ermee te werken, en helpen hun leidinggevenden hen daarbij?",
  werkprocessen: "Verandert het werk echt, of doet u hetzelfde met een hulpmiddel erbij?",
  risico: "Is duidelijk wie beslist, wat mag en wat niet, en wat er gebeurt als het misgaat?",
  data: "Kunt u vertrouwen op de gegevens waarop AI zijn antwoorden baseert?",
  bouwen: "Wordt wat u laat maken eerst goed getest, voordat uw mensen of klanten ermee werken?",
  beheer: "Let iemand erop dat het blijft werken en veilig blijft, ook over een jaar?",
  technologie: "Kunt u groeien met wat u heeft, en kunt u van leverancier wisselen als dat nodig is?",
};

// ---- Waar de invullers het eens zijn -----------------------------------------------------------

export const EENS_TOT = 20; // hooguit één trede verschil
export const OVERLEG_VANAF = 40; // twee treden of meer

/**
 * Per thema hoe de rollen scoren en of zij het eens zijn. Altijd per rol, nooit per persoon: vullen
 * meerdere mensen uit één rol in, dan telt per stelling hun strengste antwoord.
 *
 * @returns {{ rollen: string[], themas: object[], eens: object[], lichtVerschil: object[], overleg: object[] } | null}
 *   null als minder dan twee rollen hebben ingevuld. Per thema: { id, naam, asId, perRol: { rol: score },
 *   laagste, hoogste, spreiding, oordeel: "eens" | "licht" | "overleg", tegenspraken: [{ tekst, rollenJa, rollenNee }] }
 */
export function eensheid(invoer) {
  const perRol = antwoordenPerRol(invoer);
  const rollen = Object.keys(perRol);
  if (rollen.length < 2) return null;

  const themas = [];
  for (const t of THEMAS) {
    const scores = {};
    for (const rol of rollen) {
      const s = themaScoreVan(t, perRol[rol]);
      if (s !== null) scores[rol] = s;
    }
    const waarden = Object.values(scores);
    if (waarden.length < 2) continue;
    const laagste = Math.min(...waarden);
    const hoogste = Math.max(...waarden);
    const spreiding = hoogste - laagste;
    const tegenspraken = t.stellingen
      .map((s) => ({
        niveau: s.niveau,
        tekst: s.tekst,
        rollenJa: rollen.filter((r) => perRol[r][s.id] === "ja"),
        rollenNee: rollen.filter((r) => perRol[r][s.id] === "nee"),
      }))
      .filter((x) => x.rollenJa.length > 0 && x.rollenNee.length > 0);
    themas.push({
      id: t.id,
      naam: t.naam,
      asId: t.asId,
      perRol: scores,
      laagste,
      hoogste,
      spreiding,
      oordeel: spreiding <= EENS_TOT ? "eens" : spreiding >= OVERLEG_VANAF ? "overleg" : "licht",
      tegenspraken,
    });
  }
  if (themas.length === 0) return null;
  const op = (oordeel) => themas.filter((t) => t.oordeel === oordeel);
  return { rollen, themas, eens: op("eens"), lichtVerschil: op("licht"), overleg: op("overleg").sort((a, b) => b.spreiding - a.spreiding) };
}

/**
 * Welke rol ziet de organisatie het gunstigst en welke het strengst? Alleen als één rol er duidelijk
 * uitspringt: in minstens drie thema's de hoogste of de laagste, en vaker dan elke andere rol.
 */
export function rolBlik(eens) {
  if (!eens) return { gunstigst: null, strengst: null };
  const tel = Object.fromEntries(eens.rollen.map((r) => [r, { hoogst: 0, laagst: 0 }]));
  for (const t of eens.themas) {
    if (t.spreiding === 0) continue;
    for (const [rol, s] of Object.entries(t.perRol)) {
      if (s === t.hoogste) tel[rol].hoogst += 1;
      if (s === t.laagste) tel[rol].laagst += 1;
    }
  }
  const top = (veld) => {
    const rij = Object.entries(tel).sort((a, b) => b[1][veld] - a[1][veld]);
    return rij[0][1][veld] >= 3 && rij[0][1][veld] > (rij[1]?.[1][veld] ?? 0) ? rij[0][0] : null;
  };
  return { gunstigst: top("hoogst"), strengst: top("laagst") };
}

// ---- Waar de organisatie staat -----------------------------------------------------------------

/**
 * De typering van de organisatie in één kop en de bouwstenen voor de openingsalinea.
 * @param {object} score uit berekenScoreVanInvoer
 * @returns {{ fase, kop, gemetenAssen, boven, onder, sterkste, zwakste, kloofDoenBorgen, voorop }}
 */
export function typering(score) {
  const assen = score.assen.filter((a) => a.score !== null).map((a) => ({ ...a, norm: normVan(a.doel) }));
  const boven = assen.filter((a) => a.score >= a.norm);
  const onder = assen.filter((a) => a.score < a.norm).sort((a, b) => a.score - a.norm - (b.score - b.norm));
  const gesorteerd = [...assen].sort((a, b) => b.score - a.score);
  const kloofDoenBorgen = score.doen !== null && score.borgen !== null ? score.doen - score.borgen : 0;
  const gem = (kant) => {
    const l = assen.filter((a) => a.kant === kant);
    return l.length ? l.reduce((s, a) => s + a.score, 0) / l.length : null;
  };
  const org = gem("organisatie");
  const sys = gem("systeem");
  const voorop = org === null || sys === null ? null : sys - org >= 10 ? "systemen" : org - sys >= 10 ? "organisatie" : "gelijk";

  const totaal = score.totaal ?? 0;
  const normGemiddeld = assen.length ? assen.reduce((s, a) => s + a.norm, 0) / assen.length : normVan(3);
  let fase;
  let kop;
  if (totaal >= normGemiddeld) {
    fase = "norm";
    kop = "U zit op of boven de norm";
  } else if (totaal >= normGemiddeld - 20) {
    fase = "opweg";
    kop = "U bent op weg naar de norm";
  } else if (totaal >= 20) {
    fase = "begonnen";
    kop = kloofDoenBorgen >= 15 ? "U bent begonnen, maar het hangt nog aan mensen" : "U bent begonnen, maar het is nog niet geregeld";
  } else {
    fase = "begin";
    kop = "U staat aan het begin";
  }
  return { fase, kop, gemetenAssen: assen, boven, onder, sterkste: gesorteerd[0] ?? null, zwakste: gesorteerd.at(-1) ?? null, kloofDoenBorgen, voorop };
}
