import { RAAMWERK, NIVEAUS, ASSEN, STELLINGEN, berekenProfiel, teltMee, realisatieVoorwaarden } from "./volwassenheid.js";
import { nl } from "./formatNl.js";
import { berekenScoreVanInvoer } from "./scanScore.js";
import { normVan, positie, standVan, verdeeld, stemmen, verbeterstap, eensheid, rolBlik, typering, LEIDERSVRAAG } from "./scanVerhaal.js";
import { FEITEN, feitenVanInvoer, feitenSignalen } from "./feiten.js";
import { BOEK, stapVanThema, stapLabel, routeMetStand } from "./next11.js";
import { rolNaam, opsomming, klein, meervoud } from "./scanTeksten.js";
import { POSITIE_TEKST } from "./benchmark.js";

/**
 * Het rapport van de scan als verhaal: een lijst blokken die de lezer in een vaste volgorde meeneemt.
 * De pdf, het Word-document en het scherm van de adviseur tonen dit ene model.
 *
 * De lezer is een organisatie die nog niet weet waar ze staat. Het rapport zegt het haar daarom zelf,
 * in gewone zinnen en in de u-vorm, met de conclusie in de kop. Elk beeld ondersteunt een zin die
 * ernaast staat. De volgorde:
 *
 *   1. Wat u heeft ingevuld, en waarom    wie invulde, waarop wordt beoordeeld, hoe u de uitkomst leest
 *   2. Waar u staat                       de typering, de score per onderdeel tegenover de norm, de feiten
 *   2b. De tijd die kan vrijkomen         alleen met een analyse van de functies erbij: wat er nodig is
 *                                         om de berekende ruimte ook echt te benutten
 *   3. Waar de invullers het eens zijn    en welke onderwerpen een gesprek verdienen
 *   4. De route                           waar u staat op de elf stappen van Next11
 *   5. Per onderdeel                      per onderwerp: wat is ingevuld, de score tegenover de norm,
 *                                         wat er moet gebeuren, en wat Next11 erover zegt
 *   6. Wat u nu kunt doen                 de eerste stappen, in de volgorde van de route
 *   7. Hoe de scan werkt                  de verantwoording
 *
 * De norm is het derde niveau van het raamwerk (Gestuurd), in punten 60; zie scanVerhaal.js. De
 * vergelijking met andere organisaties komt erbij zodra er een groep is (benchmark.js).
 *
 * Blokken (naast kop, alinea, lijst, genummerd en tabel uit het eerdere rapport):
 *   { soort: "onderdelen", groepen: [{ naam, onderdelen: [{ naam, beschrijving, themas: [naam] }] }] }
 *   { soort: "treden", norm, treden: [{ niveau, naam, beschrijving, punten }] }
 *   { soort: "scorebalken", rijen: [{ naam, groep, score, norm, positieId, positie, mediaan? }], totaal }
 *   { soort: "radar", titel, assen: [{ naam, score, norm, mediaan?, q1?, q3? }], legenda: [tekst] }
 *   { soort: "eensheid", rollen: [naam], rijen: [{ naam, onderdeel, oordeel, oordeelTekst, perRol: [{ rol, score }], laagste, hoogste }] }
 *   { soort: "route", stappen: [{ label, titel, score, norm, positieId, positie, themas: [naam] }] }
 *   { soort: "themakaart", naam, beschrijving, stap, score, norm, positieId, positie, meerdere,
 *     stellingen: [{ niveau, tekst, stand, standTekst, stemmen, verdeeld }], actie: { kop, tekst, concreet, winst } | null }
 *   { soort: "boekkader", stap, titel, kernzin, tekst, verwijzing }
 *   { soort: "acties", items: [{ nr, titel, onderdeel, stap, tekst, concreet, winst }] }
 */

// `extra` zijn gegevens voor het scherm: een korte naam voor de navigatie (`kort`) en verwijzingen
// (`asId`, `score`, `positieId`) om van het ene hoofdstuk naar het andere te kunnen klikken. De pdf en
// Word gebruiken ze niet.
const kop = (tekst, niveau = 1, nieuwePagina = false, extra = {}) => ({ soort: "kop", niveau, tekst, ...(nieuwePagina ? { nieuwePagina: true } : {}), ...extra });
const alinea = (tekst, stijl = "normaal") => ({ soort: "alinea", tekst, stijl });
const metLabel = (label, tekst) => ({ soort: "alinea", tekst, stijl: "normaal", label });
const lijst = (items) => ({ soort: "lijst", items });
const tabel = (kolommen, rijen) => ({ soort: "tabel", kolommen, rijen });

const WOORD = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf"];
const woord = (n) => WOORD[n] ?? String(n);
const Woord = (n) => {
  const w = woord(n);
  return `${w.charAt(0).toUpperCase()}${w.slice(1)}`;
};
const zegt = (rollen) => `${opsomming(rollen.map(rolNaam))} ${rollen.length === 1 ? "zegt" : "zeggen"}`;
const zonderPunt = (s) => String(s ?? "").replace(/[.]\s*$/, "");
const STAND_TEKST = { ja: "ja", deels: "deels", nee: "nee", nvt: "niet van toepassing", open: "niet gevraagd" };
const OORDEEL_TEKST = { eens: "eens", licht: "licht verschil", overleg: "reden voor overleg" };

/** De openingsalinea van "Waar u staat": een typering in gewone zinnen. */
function openingsZinnen(t, score, klantNaam, feiten) {
  const n = t.gemetenAssen.length;
  const zinnen = [];
  if (t.fase === "begin") {
    zinnen.push(`${klantNaam} staat met AI aan het begin. Er wordt wel iets geprobeerd, maar er is nog weinig dat vaststaat of zich laat herhalen.`);
  } else if (t.fase === "begonnen") {
    zinnen.push(
      `${klantNaam} is met AI begonnen, en dat is te zien${t.sterkste ? `, het duidelijkst bij ${klein(t.sterkste.naam)}` : ""}. Wat er gebeurt, gebeurt nog vooral doordat mensen het oppakken, niet doordat het is geregeld.`
    );
  } else if (t.fase === "opweg") {
    zinnen.push(`${klantNaam} is op weg. Op een aantal onderdelen staat er een basis waar u op kunt bouwen, maar de norm is nog niet overal gehaald.`);
  } else {
    zinnen.push(`${klantNaam} zit gemiddeld op of boven de norm. AI is hier geen los initiatief meer: er wordt gestuurd, vastgelegd en bijgestuurd.`);
  }

  if (t.boven.length === 0) zinnen.push(`Geen van de ${n} onderdelen haalt de norm al. Dat hoort bij deze fase.`);
  else if (t.onder.length === 0) zinnen.push(`Alle ${n} onderdelen halen de norm.`);
  else zinnen.push(`Op ${t.boven.length} van de ${n} onderdelen haalt u de norm, ${t.onder.length === 1 ? "één blijft" : `${t.onder.length} blijven`} eronder.`);

  if (t.kloofDoenBorgen >= 15) {
    zinnen.push(`U doet meer dan u heeft vastgelegd: wat u doet scoort ${score.doen}, wat u heeft vastgelegd ${score.borgen}. Dat werkt zolang dezelfde mensen het blijven doen.`);
  }
  const feit = Object.fromEntries(feiten.map((f) => [f.id, f.antwoord]));
  if (feit.beleid === "nee" && feit.overzicht === "nee") zinnen.push("Er is geen vastgesteld AI-beleid en niemand houdt bij welke toepassingen er zijn.");
  else if (feit.beleid === "nee") zinnen.push("Er is geen vastgesteld AI-beleid.");
  else if (feit.overzicht === "nee") zinnen.push("Niemand houdt bij welke AI-toepassingen er zijn.");

  if (t.fase === "begin") zinnen.push("Uw eerste stap is niet een hulpmiddel kiezen, maar samen bepalen wat u met AI wilt.");
  else if (t.fase === "begonnen" && t.kloofDoenBorgen >= 15) zinnen.push("Uw volgende stap is daarom niet meer AI, maar beter regelen wat er al is.");
  else if (t.fase === "norm") zinnen.push("Uw opgave is nu vasthouden en verbreden: wat op één plek werkt, overal laten werken.");
  else if (t.onder[0]) zinnen.push(`Uw volgende stap is de onderdelen onder de norm ophalen, te beginnen bij ${klein(t.onder[0].naam)}.`);
  return zinnen;
}

/**
 * @param {object} invoer        de meting (invullers, het oordeel van de adviseur, doelen)
 * @param {object} [benchmark]   de vergelijking met andere organisaties, of null
 * @param {object} [results]     de analyse van functies en capaciteit, als de tool die heeft. Dan komt
 *                               er een hoofdstuk bij over de voorwaarden om de vrijkomende tijd te benutten.
 */
export function bouwVerhaalRapport({ invoer, benchmark = null, results = null, klantNaam, scope = "bedrijf", scopeLabel = "", datum }) {
  const profiel = berekenProfiel(invoer);
  const score = berekenScoreVanInvoer(invoer);
  const blokken = [];

  const maakModel = () => {
    const scopeSuffix = scope === "afdeling" && scopeLabel ? `, ${scopeLabel}` : "";
    return {
      titel: "AI-volwassenheid",
      ondertitel: `${klantNaam}${scopeSuffix}`,
      meta: [`Opgesteld op ${datum}`, invoer?.scope ? `Beoordeeld: ${invoer.scope}` : null, `${RAAMWERK.naam}, versie ${RAAMWERK.versie}`].filter(Boolean),
      disclaimer:
        "Dit rapport is een eerste beeld op basis van wat de organisatie zelf heeft ingevuld. Het is bedoeld als begin van een gesprek. Het is geen audit of certificering en vervangt geen diepgaand onderzoek.",
      blokken,
    };
  };

  if (profiel.gemeten === 0) {
    blokken.push(kop("Wat u heeft ingevuld, en waarom"));
    blokken.push(alinea("Er zijn nog geen antwoorden verstuurd. Dit rapport bevat daarom nog geen uitkomsten.", "waarschuwing"));
    return maakModel();
  }

  const metGroep = Boolean(benchmark?.beschikbaar);
  const groepVan = (id) => (metGroep ? (benchmark.perAs[id] ?? null) : null);
  const tellers = (invoer?.invullers ?? []).filter(teltMee).filter((i) => Object.keys(i.antwoorden ?? {}).length > 0);
  const meerdere = tellers.length > 1;
  const rollenVanInvullers = [...new Set(tellers.map((i) => i.rol))].map(rolNaam);
  const assen = score.assen.map((a) => ({ ...a, norm: normVan(a.doel), positie: positie(a.score, normVan(a.doel)) }));
  const gemeten = assen.filter((a) => a.score !== null);
  const normen = [...new Set(assen.map((a) => a.norm))];
  const eenNorm = normen.length === 1 ? normen[0] : null;
  const themas = assen.flatMap((a) => a.themas.map((t) => ({ ...t, asId: a.id, asNaam: a.naam, norm: a.norm, positie: positie(t.score, a.norm), stap: stapVanThema(t.id), actie: verbeterstap(t) })));
  const feiten = feitenVanInvoer(invoer);
  const eens = eensheid(invoer);
  const t = typering(score);

  // ---- 1. Wat u heeft ingevuld, en waarom ----------------------------------------------------
  blokken.push(kop("Wat u heeft ingevuld, en waarom", 1, false, { kort: "Wat is ingevuld" }));
  blokken.push(
    alinea(
      `AI raakt meer dan techniek. Het verandert hoe het werk loopt, wie wat beslist en welke vaardigheden tellen. Wie daarin wil sturen, moet eerst weten waar hij staat. Deze scan maakt dat zichtbaar voor ${klantNaam}: wat staat er al, wat hangt nog aan enkele mensen, en wat is de eerstvolgende stap.`,
      "lead"
    )
  );
  blokken.push(
    alinea(
      "Dit rapport is geschreven voor bestuurders en leidinggevenden. U heeft geen technische kennis nodig om het te lezen. Het is een routekaart voor de leiding: het gaat over richting, afspraken en mensen, en pas daarna over techniek."
    )
  );
  const wie =
    tellers.length === 0
      ? "De vragenlijst is ingevuld samen met een adviseur."
      : tellers.length === 1
        ? `De vragenlijst is ingevuld door één persoon, vanuit de rol ${rollenVanInvullers[0]}.`
        : `De vragenlijst is ingevuld door ${tellers.length} mensen, vanuit ${rollenVanInvullers.length === 1 ? "de rol" : "de rollen"} ${opsomming(rollenVanInvullers)}.`;
  blokken.push(
    alinea(
      `${wie} De lijst begon met ${woord(FEITEN.length)} vragen over feiten, zoals of er beleid is en hoeveel toepassingen er in gebruik zijn. Daarna volgden stellingen over ${woord(themas.length)} onderwerpen. Elk onderwerp is een ladder van vijf treden, van een eerste begin tot een organisatie die zichzelf blijft vernieuwen. Was een trede nog niet gehaald, dan zijn de treden erboven niet gevraagd.`
    )
  );
  if (tellers.length === 1) {
    blokken.push(alinea("Eén invuller geeft één blik. Vullen ook collega's uit andere rollen de lijst in, dan ziet u waar het beeld overeenkomt en waar het uiteenloopt.", "noot"));
  }

  blokken.push(kop("Waarop uw organisatie wordt beoordeeld", 2));
  const organisatieKant = ASSEN.filter((a) => a.kant !== "systeem");
  const systeemKant = ASSEN.filter((a) => a.kant === "systeem");
  blokken.push(
    alinea(
      `De scan kijkt naar ${woord(ASSEN.length)} onderdelen. ${Woord(organisatieKant.length)} gaan over de organisatie: de koers, de mensen, het werk en de spelregels. ${Woord(systeemKant.length)} gaan over de systemen: de gegevens, het maken, het beheer en de techniek eronder. AI levert pas iets op als beide kanten meekomen. Bij elk onderdeel staat de vraag die u zich als leiding stelt.`
    )
  );
  const alsOnderdeel = (a) => ({ naam: a.naam, beschrijving: LEIDERSVRAAG[a.id] ?? a.beschrijving, themas: a.themas.map((x) => x.naam) });
  blokken.push({ soort: "onderdelen", groepen: [{ naam: "De organisatie", onderdelen: organisatieKant.map(alsOnderdeel) }, { naam: "De systemen", onderdelen: systeemKant.map(alsOnderdeel) }] });

  blokken.push(kop("Hoe u de uitkomst leest", 2));
  blokken.push(
    alinea(
      `Elk onderwerp krijgt een score van 0 tot 100. Een stelling die klopt telt 2 punten, een stelling die deels klopt 1 punt.${meerdere ? " Bij meerdere invullers telt het gemiddelde van hun antwoorden." : ""} ${
        eenNorm !== null
          ? `De norm is ${eenNorm}: de ${eenNorm === 60 ? "derde" : `${eenNorm / 20}e`} van de vijf treden. Dat is het punt waarop AI geen los initiatief meer is. Er is een eigenaar, er zijn afspraken, en er wordt gemeten en bijgestuurd.`
          : "De norm is per onderdeel vastgesteld en staat steeds bij de score."
      } De norm is een uitgangspunt van House of Digital, geen gemiddelde van andere organisaties. ${
        metGroep ? "Daarnaast ziet u waar vergelijkbare organisaties staan." : "Een vergelijking met vergelijkbare organisaties volgt zodra daar genoeg metingen voor zijn."
      }`
    )
  );
  blokken.push({
    soort: "treden",
    norm: eenNorm ?? 60,
    treden: NIVEAUS.map((n) => ({ niveau: n.niveau, naam: n.naam, beschrijving: n.beschrijving, punten: n.niveau * 20 })),
  });

  // ---- 2. Waar u staat ------------------------------------------------------------------------
  blokken.push(kop(t.kop, 1, true, { kort: "Waar u staat" }));
  const opening = openingsZinnen(t, score, klantNaam, feiten);
  blokken.push(alinea(opening.slice(0, 2).join(" "), "lead"));
  if (opening.length > 2) blokken.push(alinea(opening.slice(2).join(" ")));

  blokken.push({
    soort: "scorebalken",
    rijen: assen.map((a) => ({
      asId: a.id,
      naam: a.naam,
      groep: a.kant === "systeem" ? "De systemen" : "De organisatie",
      score: a.score,
      norm: a.norm,
      positieId: a.positie?.id ?? null,
      positie: a.positie?.tekst ?? "niet gemeten",
      ...(groepVan(a.id) ? { mediaan: groepVan(a.id).mediaan } : {}),
    })),
    totaal: { score: score.totaal, norm: eenNorm ?? Math.round(assen.reduce((s, a) => s + a.norm, 0) / assen.length), ...(metGroep && benchmark.totaal ? { mediaan: benchmark.totaal.mediaan } : {}) },
  });

  const beeldZinnen = [`Uw totaalscore is ${score.totaal} van 100${score.volledig ? "" : " (over de gemeten onderdelen)"}.`];
  if (t.sterkste && t.zwakste && t.sterkste.id !== t.zwakste.id) {
    beeldZinnen.push(`Het verst bent u met ${klein(t.sterkste.naam)} (${t.sterkste.score}); ${klein(t.zwakste.naam)} blijft het meest achter (${t.zwakste.score}).`);
  }
  if (t.voorop === "systemen") beeldZinnen.push("De systemen lopen voor op de organisatie: de techniek is er eerder dan de afspraken, de vaardigheden en het aangepaste werk. De opbrengst komt pas als de organisatie volgt.");
  if (t.voorop === "organisatie") beeldZinnen.push("De organisatie loopt voor op de systemen: er is richting en er zijn afspraken, maar data en techniek kunnen het nog niet dragen.");
  if (t.voorop === "gelijk") beeldZinnen.push("Organisatie en systemen lopen ongeveer gelijk op. Geen van beide houdt de andere op.");
  blokken.push(alinea(beeldZinnen.join(" ")));

  const radarAssen = assen.map((a) => {
    const g = groepVan(a.id);
    return { naam: a.naam, score: a.score, norm: a.norm, ...(g ? { mediaan: g.mediaan, q1: g.q1, q3: g.q3 } : {}) };
  });
  blokken.push({
    soort: "radar",
    titel: `De score van ${klantNaam} per onderdeel, van 0 tot 100, met de norm${metGroep ? " en de vergelijkingsgroep" : ""}`,
    assen: radarAssen,
    legenda: ["Uw score", "De norm", ...(metGroep ? ["Middelste organisatie van de vergelijkingsgroep", "Middelste helft van de vergelijkingsgroep"] : [])],
  });
  if (metGroep) {
    const g = benchmark.groep;
    blokken.push(
      alinea(
        `De vergelijkingsgroep bestaat uit ${g.aantal} andere organisaties (${g.soort === "alle" ? "alle sectoren en groottes" : g.label}).${
          benchmark.totaal?.positie ? ` Uw totaalscore hoort bij ${benchmark.totaal.positie === "midden" ? "de" : "het"} ${POSITIE_TEKST[benchmark.totaal.positie]} van die groep.` : ""
        }`,
        "noot"
      )
    );
  }

  const beantwoordeFeiten = feiten.filter((f) => f.antwoord || f.uiteenlopend);
  if (beantwoordeFeiten.length > 0) {
    const groepFeiten = metGroep ? (benchmark.feiten ?? {}) : {};
    const metGroepFeiten = Object.keys(groepFeiten).length > 0;
    blokken.push(kop("Wat de feiten zeggen", 2));
    blokken.push(alinea("Naast de stellingen is gevraagd naar een paar controleerbare feiten. Ze tellen niet mee in de score, maar laten zien of het beeld klopt met wat er aantoonbaar is."));
    blokken.push(
      tabel(
        ["Feit", "Antwoord", ...(metGroepFeiten ? ["In de groep"] : [])],
        feiten.map((f) => {
          const g = groepFeiten[f.id];
          const antwoord = f.antwoord ? f.tekst : f.uiteenlopend ? `Uiteenlopend: ${f.verdeling.map((v) => `${klein(v.tekst)} (${v.aantal})`).join(", ")}` : "Niet beantwoord";
          return [f.kort, antwoord, ...(metGroepFeiten ? [g ? `${g.verdeling[0].tekst}: ${g.verdeling[0].aantal} van de ${g.aantal}` : ""] : [])];
        })
      )
    );
    const signalen = feitenSignalen(feiten, profiel);
    if (signalen.length > 0) {
      blokken.push(metLabel("Waar het beeld gunstiger is dan de feiten", "Op deze punten zeggen de stellingen meer dan het feit laat zien. Dat is een onderwerp voor het gesprek."));
      blokken.push(lijst(signalen.map((s) => `${s.kort}: ${klein(s.antwoord)}, terwijl bij ${klein(s.themaNaam)} is aangegeven dat het verder is.`)));
    }
  }

  // ---- 2b. De tijd die kan vrijkomen ---------------------------------------------------------
  // Alleen als er een analyse van de functies is. De berekening zegt hoeveel ruimte er kan ontstaan;
  // de scan zegt of de organisatie eraan toe is om die ruimte te benutten.
  const realisatie = results ? realisatieVoorwaarden(profiel, results) : null;
  if (realisatie && realisatie.voorwaarden.length > 0) {
    const r = realisatie;
    const open = r.voorwaarden.filter((v) => v.scenario === "realistisch" && v.status === "niet voldaan");
    blokken.push(kop(open.length === 0 ? "U kunt de vrijkomende tijd gaan benutten" : "De tijd komt niet vanzelf vrij", 1, true, { kort: "Vrijkomende tijd" }));
    blokken.push(
      alinea(
        `Uit de analyse van uw functies blijkt dat er ruimte kan ontstaan ter grootte van ${nl(r.fteRealistisch ?? 0, 1)} FTE${
          r.fteAgressief != null ? `, en ${nl(r.fteAgressief, 1)} FTE als u ambitieuzer inzet` : ""
        }. Dat is wat er kan. Of het ook gebeurt, hangt af van de organisatie: wordt het werk anders ingericht, gaan mensen mee, en zijn er afspraken.`,
        "lead"
      )
    );
    if (r.realistisch.totaal > 0) {
      blokken.push(
        alinea(
          open.length === 0
            ? `Alle ${woord(r.realistisch.totaal)} voorwaarden daarvoor staan er. U kunt beginnen met het benutten van de tijd die vrijkomt.`
            : `Van de ${woord(r.realistisch.totaal)} voorwaarden daarvoor ${r.realistisch.voldaan === 1 ? "staat er één" : `staan er ${woord(r.realistisch.voldaan)}`}. Zolang ${klein(opsomming(open.map((v) => v.naam)))} niet op orde ${open.length === 1 ? "is" : "zijn"}, blijft de berekende ruimte een getal op papier.`
        )
      );
    }
    const staat = { voldaan: "ja", "niet voldaan": "nog niet", "niet gemeten": "niet ingevuld" };
    const groep = (sleutel, titel) => {
      const l = r.voorwaarden.filter((v) => v.scenario === sleutel);
      if (l.length === 0) return;
      blokken.push(kop(titel, 2));
      blokken.push(tabel(["Wat nodig is", "Staat het er?", "Waarom het nodig is"], l.map((v) => [v.naam, staat[v.status] ?? v.status, v.reden])));
    };
    groep("realistisch", "Wat nodig is voor de berekende ruimte");
    groep("agressief", "Wat erbij komt als u ambitieuzer inzet");
    groep("kwaliteitsverbetering", "Wat nodig is waar de tijd naar betere kwaliteit gaat");
    if (r.knelpuntVaardigheden) {
      blokken.push(alinea(`De analyse van de functies noemt ${r.agendaLengte} vaardigheden die straks meer nodig zijn, terwijl opleiding nog aan het begin staat. Dat is het eerste dat de vrijkomende tijd in de weg zit.`, "waarschuwing"));
    }
    blokken.push(alinea("De voorwaarden zijn uitgangspunten uit de adviespraktijk. Ze corrigeren het berekende getal niet, maar zeggen wat er eerst moet staan.", "noot"));
  }

  // ---- 3. Waar de invullers het eens zijn ----------------------------------------------------
  if (eens) {
    const blik = rolBlik(eens);
    blokken.push(kop(eens.overleg.length === 0 ? "De invullers zijn het grotendeels eens" : "Waar de invullers het eens zijn, en waar niet", 1, true, { kort: "Eens en oneens" }));
    blokken.push(
      alinea(
        `De lijst is ingevuld vanuit ${meervoud(eens.rollen.length, "rol", "rollen")}: ${opsomming(eens.rollen.map(rolNaam))}. Over ${eens.eens.length} van de ${eens.themas.length} onderwerpen zijn zij het eens. ${
          eens.overleg.length === 0
            ? "Nergens loopt het beeld ver uiteen."
            : `Over ${meervoud(eens.overleg.length, "onderwerp loopt", "onderwerpen lopen")} de antwoorden ver uiteen. Die verdienen een gesprek: niet om te bepalen wie gelijk heeft, maar omdat het verschil zelf iets zegt.`
        }`,
        "lead"
      )
    );
    const blikZinnen = [];
    if (blik.gunstigst) blikZinnen.push(`${rolNaam(blik.gunstigst)} ziet de organisatie het gunstigst.`);
    if (blik.strengst) blikZinnen.push(`${rolNaam(blik.strengst)} is het strengst.`);
    blikZinnen.push("De vergelijking is per rol, nooit per persoon.");
    blokken.push(alinea(blikZinnen.join(" ")));

    const asNaam = (id) => assen.find((a) => a.id === id)?.naam ?? "";
    const alsRij = (x) => ({
      themaId: x.id,
      asId: x.asId,
      naam: x.naam,
      onderdeel: asNaam(x.asId),
      oordeel: x.oordeel,
      oordeelTekst: OORDEEL_TEKST[x.oordeel],
      perRol: Object.entries(x.perRol).map(([rol, s]) => ({ rol: rolNaam(rol), score: s })),
      laagste: x.laagste,
      hoogste: x.hoogste,
    });
    const teTonen = [...eens.overleg, ...eens.lichtVerschil.sort((a, b) => b.spreiding - a.spreiding)];
    if (teTonen.length > 0) {
      blokken.push(kop(eens.overleg.length > 0 ? "Onderwerpen om te bespreken" : "Waar het beeld licht verschilt", 2));
      blokken.push({ soort: "eensheid", rollen: eens.rollen.map(rolNaam), rijen: teTonen.map(alsRij) });
      const tegenspraken = eens.overleg.flatMap((x) => x.tegenspraken.slice(0, 2).map((s) => `${x.naam}: ${zegt(s.rollenJa)} ja en ${zegt(s.rollenNee)} nee op "${zonderPunt(s.tekst)}".`));
      if (tegenspraken.length > 0) {
        blokken.push(metLabel("Waar het precies over gaat", "Bij deze stellingen zegt de ene rol ja en de andere nee."));
        blokken.push(lijst(tegenspraken.slice(0, 8)));
      }
    }
    if (eens.eens.length > 0) blokken.push(metLabel("Waar de invullers het over eens zijn", `${opsomming(eens.eens.map((x) => x.naam))}.`));
  }

  // ---- 4. De route ----------------------------------------------------------------------------
  const route = routeMetStand(themas).map((s) => {
    const p = positie(s.score, s.norm ?? eenNorm ?? 60);
    return { nr: s.nr, label: stapLabel(s), titel: s.titel, score: s.score, norm: s.norm ?? eenNorm ?? 60, positieId: p?.id ?? null, positie: p?.tekst ?? "nog niet in beeld", themas: s.themas.map((x) => x.naam), themaIds: s.themas.map((x) => x.id), boek: { kernzin: s.kernzin, tekst: s.vraagt, verwijzing: `${BOEK.titel}, hoofdstuk ${s.nr}, vanaf pagina ${s.pagina}` } };
  });
  const eersteOnder = route.find((s) => s.score !== null && s.score < s.norm);
  blokken.push(kop("De route: waar u staat op Next11", 1, true, { kort: "De route" }));
  blokken.push(
    alinea(
      `${BOEK.titel} is de route van House of Digital voor organisaties die willen bewegen in een wereld met AI: elf stappen, van begrijpen tot verankeren. Elk onderwerp van de scan hoort bij een van die stappen. Zo ziet u niet alleen hoe u scoort, maar ook waar u op de route staat.`,
      "lead"
    )
  );
  blokken.push({ soort: "route", stappen: route });
  blokken.push(
    alinea(
      `${
        eersteOnder
          ? `De eerste stap op de route die onder de norm ligt is ${eersteOnder.label} (${eersteOnder.score}). Daar ligt uw begin.`
          : "Op alle stappen die de scan meet haalt u de norm."
      } De volgorde van de route helpt om te denken; in de praktijk lopen de stappen door elkaar. Stap 11, Verankeren, heeft geen eigen onderwerp in de scan: verankeren is wat de hoogste treden van elk onderwerp vragen.`
    )
  );

  // ---- 5. Per onderdeel -----------------------------------------------------------------------
  blokken.push(kop("Per onderdeel: wat u invulde en wat er moet gebeuren", 1, true, { kort: "Per onderdeel", id: "onderdelen" }));
  blokken.push(
    alinea(
      `Hieronder staat elk onderdeel met zijn onderwerpen. Per onderwerp ziet u de vijf treden met wat is ingevuld, de score tegenover de norm, en wat er moet gebeuren om de score te verbeteren.${
        meerdere ? " Waar invullers verschillend antwoordden, staat dat erbij." : ""
      }`
    )
  );
  const getoondeStappen = new Set();
  for (const a of assen) {
    if (a.score === null) {
      blokken.push(kop(`${a.naam}: niet ingevuld`, 2, false, { asId: a.id, naam: a.naam, score: null, positieId: null }));
      continue;
    }
    blokken.push(kop(`${a.naam}: ${a.score} van 100, ${a.positie.tekst}`, 2, false, { asId: a.id, naam: a.naam, score: a.score, norm: a.norm, positieId: a.positie.id }));
    const eigen = themas.filter((x) => x.asId === a.id && x.score !== null);
    const best = [...eigen].sort((x, y) => y.score - x.score)[0];
    const zwakst = [...eigen].sort((x, y) => x.score - y.score)[0];
    const zinnen = [LEIDERSVRAAG[a.id] ?? a.beschrijving, `U scoort hier ${a.score}; de norm is ${a.norm}.`];
    if (best && zwakst && best.id !== zwakst.id && best.score !== zwakst.score) zinnen.push(`Het verst bent u met ${klein(best.naam)} (${best.score}); ${klein(zwakst.naam)} blijft achter (${zwakst.score}).`);
    if (a.doen !== null && a.borgen !== null && a.doen - a.borgen >= 25) zinnen.push("U doet hier meer dan u heeft vastgelegd.");
    else if (a.doen !== null && a.borgen !== null && a.borgen - a.doen >= 25) zinnen.push("Er is hier meer vastgelegd dan er in de praktijk gebeurt.");
    blokken.push(alinea(zinnen.join(" ")));

    for (const x of themas.filter((y) => y.asId === a.id)) {
      const oordeel = eens?.themas.find((e) => e.id === x.id)?.oordeel ?? null;
      blokken.push({
        soort: "themakaart",
        themaId: x.id,
        asId: a.id,
        naam: x.naam,
        beschrijving: x.beschrijving,
        stap: x.stap ? `Next11 · ${stapLabel(x.stap)}` : "",
        score: x.score,
        norm: x.norm,
        positieId: x.positie?.id ?? null,
        positie: x.positie?.tekst ?? "niet ingevuld",
        meerdere,
        overleg: oordeel === "overleg" ? "De invullers lopen hier ver uiteen" : null,
        stellingen: x.stellingen.map((s) => {
          const stand = standVan(s);
          return { niveau: s.niveau, tekst: s.tekst, stand, standTekst: STAND_TEKST[stand], stemmen: meerdere ? stemmen(s) : "", verdeeld: meerdere && verdeeld(s) };
        }),
        actie: x.actie
          ? {
              kop: x.actie.deels ? "Om de score te verbeteren: maak dit af" : "Om de score te verbeteren",
              tekst: x.actie.tekst,
              concreet: x.actie.voorbeelden.length > 0 ? `Zo maakt u het concreet: ${opsomming(x.actie.voorbeelden)}.` : "",
              winst: x.actie.winst,
            }
          : null,
      });
    }

    // Wat Next11 zegt over de stap van dit onderdeel: één kader per onderdeel, en elke stap één keer.
    // Het eerst de stap van het onderwerp dat het verst achterblijft.
    const metStap = themas.filter((y) => y.asId === a.id && y.stap).sort((p, q) => (p.score ?? 0) - (q.score ?? 0));
    const keuze = metStap.find((y) => !getoondeStappen.has(y.stap.nr))?.stap ?? null;
    if (keuze) getoondeStappen.add(keuze.nr);
    for (const s of keuze ? [keuze] : []) {
      blokken.push({
        soort: "boekkader",
        stap: `Uit ${BOEK.titel} · stap ${stapLabel(s)}`,
        titel: s.titel,
        kernzin: s.kernzin,
        tekst: s.vraagt,
        verwijzing: `Lees verder in ${BOEK.titel}, hoofdstuk ${s.nr}, vanaf pagina ${s.pagina}.`,
      });
    }
  }

  // ---- 6. Wat u nu kunt doen ------------------------------------------------------------------
  const kandidaten = themas
    .filter((x) => x.score !== null && x.score < x.norm && x.actie)
    .sort((x, y) => (x.stap?.nr ?? 99) - (y.stap?.nr ?? 99) || x.score - y.score);
  const eerste = kandidaten.slice(0, 5);
  blokken.push(kop("Wat u nu kunt doen", 1, true, { kort: "Wat nu" }));
  if (eerste.length === 0) {
    blokken.push(alinea("Alle onderwerpen halen de norm. Uw opgave is vasthouden en verbreden: wat op één plek werkt, overal laten werken, en blijven toetsen of het nog klopt.", "lead"));
  } else {
    blokken.push(
      alinea(
        `U hoeft niet alles tegelijk te doen. Dit ${eerste.length === 1 ? "is de eerste stap" : `zijn de eerste ${woord(eerste.length)} stappen`}, in de volgorde van de route: eerst wat de rest mogelijk maakt. Het zijn geen technische klussen, maar besluiten voor de leiding: wie is eigenaar, wat spreken we af, en waar sturen we op.`,
        "lead"
      )
    );
    blokken.push({
      soort: "acties",
      items: eerste.map((x, i) => ({
        nr: i + 1,
        themaId: x.id,
        asId: x.asId,
        titel: x.naam,
        onderdeel: x.asNaam,
        stap: x.stap ? `Next11 · ${stapLabel(x.stap)}` : "",
        tekst: x.actie.tekst,
        concreet: x.actie.voorbeelden.length > 0 ? `Zo maakt u het concreet: ${opsomming(x.actie.voorbeelden)}.` : "",
        winst: x.actie.winst,
      })),
    });
    const alBegonnen = kandidaten.filter((x) => !eerste.includes(x) && x.actie.deels).slice(0, 4);
    if (alBegonnen.length > 0) {
      blokken.push(metLabel("Waar u al aan begonnen bent", "Deze stappen zijn deels gezet. Afmaken kost de minste moeite."));
      blokken.push(lijst(alBegonnen.map((x) => `${x.naam}: ${x.actie.tekst}`)));
    }
    const rest = kandidaten.length - eerste.length;
    if (rest > 0) blokken.push(alinea(`Daarna volgen nog ${meervoud(rest, "onderwerp", "onderwerpen")} onder de norm. Die staan bij hun onderdeel, elk met de eerstvolgende stap.`, "noot"));
  }
  blokken.push(alinea("Dit rapport laat zien waar u staat en wat de eerstvolgende stappen zijn. Hoe u ze zet, in welk tempo en met wie, bespreekt House of Digital graag met u."));

  // ---- 7. Hoe de scan werkt -------------------------------------------------------------------
  blokken.push(kop("Hoe de scan werkt", 1, true, { kort: "Hoe het werkt" }));
  const overgeslagen = themas.reduce((n, x) => n + x.stellingen.filter((s) => s.overgeslagen).length, 0);
  blokken.push(
    lijst([
      `De scan kent ${ASSEN.length} onderdelen en ${themas.length} onderwerpen. Elk onderwerp heeft een ladder van vijf stellingen, samen ${STELLINGEN.length}.`,
      "Een stelling die klopt telt 2 punten, deels 1, niet 0. Een stelling die niet van toepassing is telt niet mee. De score is het aantal punten als deel van wat haalbaar is, van 0 tot 100.",
      `De lijst slaat hogere treden over als een lagere nog niet is gehaald; die tellen als 0.${overgeslagen > 0 ? ` In deze meting ${overgeslagen === 1 ? "is er één stelling" : `zijn er ${overgeslagen} stellingen`} overgeslagen.` : ""}`,
      "Vullen meerdere mensen de lijst in, dan telt per stelling het gemiddelde van wie hem heeft beantwoord. De vergelijking tussen invullers is per rol, nooit per persoon.",
      "De norm is de derde trede van het raamwerk, Gestuurd: 60 punten. Een adviseur kan voor een onderdeel een ander doel vastleggen; dan schuift de norm mee.",
      "De feitenvragen tellen niet mee in de score. Ze dienen om het beeld te toetsen.",
      `De koppeling met ${BOEK.titel} is een indeling van de onderwerpen bij de elf stappen van het boek.`,
    ])
  );
  blokken.push(kop("Wat dit rapport wel en niet zegt", 2));
  blokken.push(
    lijst([
      "Het is een zelfbeoordeling: een oordeel van mensen over hun eigen organisatie. Mensen schatten zichzelf het hoogst in op gebieden waar zij het minst van weten. Daarom kent de scan meerdere invullers en feitenvragen, en voegt een verdiepend onderzoek gesprekken en bewijs toe.",
      metGroep
        ? "De vergelijking met andere organisaties berust op hun eigen opgave van sector en grootte. Ze laat zien waar u staat ten opzichte van de groep, niet wat goed genoeg is."
        : "Er is nog geen vergelijking met andere organisaties. Dat kan pas met metingen van genoeg vergelijkbare organisaties.",
      "De totaalscore is een gemiddelde en verbergt dus verschillen. Stuur op de score per onderdeel en per onderwerp.",
    ])
  );

  return maakModel();
}

/** Alle tekst van het model, plat, om te controleren dat een weergave niets weglaat. */
export function verhaalTeksten(model) {
  const t = [model.titel, model.ondertitel, ...model.meta, model.disclaimer];
  for (const b of model.blokken) {
    if (b.soort === "kop") t.push(b.tekst);
    else if (b.soort === "alinea") t.push(...(b.label ? [b.label] : []), b.tekst);
    else if (b.soort === "lijst" || b.soort === "genummerd") t.push(...b.items);
    else if (b.soort === "tabel") t.push(...b.kolommen, ...b.rijen.flat());
    else if (b.soort === "onderdelen") for (const g of b.groepen) t.push(g.naam, ...g.onderdelen.flatMap((o) => [o.naam, o.beschrijving]));
    else if (b.soort === "treden") t.push(...b.treden.flatMap((x) => [x.naam, x.beschrijving]));
    else if (b.soort === "scorebalken") t.push(...b.rijen.flatMap((r) => [r.naam, r.positie]));
    else if (b.soort === "radar") t.push(...b.legenda);
    else if (b.soort === "eensheid") t.push(...b.rijen.flatMap((r) => [r.naam, r.oordeelTekst]));
    else if (b.soort === "route") t.push(...b.stappen.flatMap((s) => [s.label.replace(/^\d+\s/, ""), s.titel]));
    else if (b.soort === "themakaart") t.push(b.naam, b.positie, ...b.stellingen.map((s) => s.tekst), ...(b.actie ? [b.actie.kop, b.actie.tekst, ...(b.actie.concreet ? [b.actie.concreet] : [])] : []));
    else if (b.soort === "boekkader") t.push(b.stap, b.titel, b.kernzin, b.tekst, b.verwijzing);
    else if (b.soort === "acties") t.push(...b.items.flatMap((i) => [i.titel, i.tekst, ...(i.concreet ? [i.concreet] : [])]));
  }
  return t.filter((x) => x !== "" && x !== null && x !== undefined);
}
