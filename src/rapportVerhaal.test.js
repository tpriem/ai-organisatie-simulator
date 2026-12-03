import test from "node:test";
import assert from "node:assert/strict";
import mammoth from "mammoth";
import { STELLINGEN, THEMAS, ASSEN, leegeInvoer } from "./volwassenheid.js";
import { berekenScoreVanInvoer } from "./scanScore.js";
import { normVan, positie, standVan, stemmen, verbeterstap, eensheid, rolBlik, typering, LEIDERSVRAAG } from "./scanVerhaal.js";
import { STAPPEN, THEMA_STAP, stapVanThema, stapLabel, routeMetStand } from "./next11.js";
import { bouwVerhaalRapport, verhaalTeksten } from "./rapportVerhaal.js";
import { bouwVolwassenheidHtml, generateVolwassenheidDocx } from "../web/lib/generateVolwassenheidReport.js";

/** Per thema "ja" tot en met niveau n, daarboven "nee"; n mag per onderdeel verschillen. */
const totNiveau = (n, perAs = {}) => Object.fromEntries(STELLINGEN.map((s) => [s.id, s.niveau <= (perAs[s.asId] ?? n) ? "ja" : "nee"]));
const invuller = (id, rol, antwoorden, extra = {}) => ({ id, rol, label: "Collega", antwoorden, bewijs: {}, ...extra });
const metInvullers = (invullers, extra = {}) => ({ ...leegeInvoer(), invullers, ...extra });
const bouw = (invoer, extra = {}) => bouwVerhaalRapport({ invoer, klantNaam: "Voorbeeld BV", datum: "1 december 2026", ...extra });
const koppen = (m) => m.blokken.filter((b) => b.soort === "kop" && b.niveau === 1).map((b) => b.tekst);
const soort = (m, s) => m.blokken.filter((b) => b.soort === s);
const DRIE = metInvullers([
  invuller("a", "directie", totNiveau(3, { risico: 4 }), { feiten: { beleid: "nee", overzicht: "nee" } }),
  invuller("b", "hr", totNiveau(2, { risico: 1, strategie: 1 })),
  invuller("c", "it_data", totNiveau(2, { data: 1 })),
]);

// ---- De bouwstenen -----------------------------------------------------------------------------

test("de norm is de derde trede, 60 punten, en schuift mee met het doel", () => {
  assert.equal(normVan(3), 60);
  assert.equal(normVan(4), 80);
  assert.equal(normVan(undefined), 60);
});

test("de stand tegenover de norm in gewone woorden", () => {
  assert.equal(positie(60, 60).tekst, "op de norm");
  assert.equal(positie(75, 60).id, "boven");
  assert.equal(positie(50, 60).tekst, "net onder de norm");
  assert.equal(positie(30, 60).tekst, "onder de norm");
  assert.equal(positie(10, 60).tekst, "ver onder de norm");
  assert.equal(positie(null, 60), null);
});

test("per stelling wat er is ingevuld, ook bij meerdere invullers", () => {
  // Mensen en cultuur: de directie zit op trede 3, HR en IT op trede 2.
  const score = berekenScoreVanInvoer(DRIE);
  const t = score.assen.find((a) => a.id === "mensen").themas[0];
  assert.equal(t.stellingen.length, 5);
  const eerste = t.stellingen.find((s) => s.niveau === 1);
  assert.equal(standVan(eerste), "ja");
  assert.equal(stemmen(eerste), "3× ja");
  // Trede 3: de directie zegt ja, de anderen nee.
  const derde = t.stellingen.find((s) => s.niveau === 3);
  assert.deepEqual([derde.ja, derde.nee], [1, 2]);
  assert.equal(stemmen(derde), "1× ja, 2× nee");
  // Eén ja en twee nee ligt dichter bij deels dan bij nee.
  assert.equal(standVan(derde), "deels");
  // Wie op een lagere trede nee zei, kreeg de hogere niet meer te zien.
  const alle = score.assen.flatMap((a) => a.themas).flatMap((x) => x.stellingen);
  const overgeslagen = alle.find((s) => s.nietGevraagd === 2);
  assert.ok(overgeslagen, "er is een stelling die twee invullers niet kregen");
  assert.match(stemmen(overgeslagen), /2× niet gevraagd/);
});

test("de verbeterstap is de laagste trede die er niet als ja bij staat, met wat hij oplevert", () => {
  const score = berekenScoreVanInvoer(metInvullers([invuller("a", "directie", totNiveau(2))]));
  const thema = score.assen[0].themas[0];
  const stap = verbeterstap(thema);
  assert.equal(stap.niveau, 3);
  assert.equal(stap.deels, false);
  // Eén stelling van de vijf is 20 punten op het onderwerp.
  assert.equal(stap.winst, 20);
  // Alles gehaald: er is geen stap meer.
  const alles = berekenScoreVanInvoer(metInvullers([invuller("a", "directie", totNiveau(5))]));
  assert.equal(verbeterstap(alles.assen[0].themas[0]), null);
});

test("eens of reden voor overleg: per rol, en alleen met minstens twee rollen", () => {
  assert.equal(eensheid(metInvullers([invuller("a", "directie", totNiveau(3))])), null);
  const e = eensheid(DRIE);
  assert.deepEqual(e.rollen.sort(), ["directie", "hr", "it_data"]);
  assert.equal(e.themas.length, THEMAS.length);
  assert.equal(e.eens.length + e.lichtVerschil.length + e.overleg.length, THEMAS.length);
  // Risico: de directie op trede 4, HR op trede 1. Dat is ver uiteen.
  const risico = e.themas.filter((t) => t.asId === "risico");
  assert.ok(risico.every((t) => t.oordeel === "overleg"));
  assert.ok(risico[0].tegenspraken.length > 0);
  assert.ok(risico[0].tegenspraken[0].rollenJa.includes("directie"));
  assert.ok(risico[0].tegenspraken[0].rollenNee.includes("hr"));
  // De directie ziet het in de meeste onderwerpen het gunstigst.
  assert.equal(rolBlik(e).gunstigst, "directie");
});

test("de typering volgt de totaalscore tegenover de norm", () => {
  const van = (n) => typering(berekenScoreVanInvoer(metInvullers([invuller("a", "directie", totNiveau(n))])));
  assert.equal(van(0).fase, "begin");
  assert.equal(van(1).fase, "begonnen");
  assert.equal(van(2).fase, "opweg");
  assert.equal(van(3).fase, "norm");
  assert.equal(van(3).onder.length, 0);
  assert.equal(van(1).boven.length, 0);
});

test("elke leidersvraag is een vraag in gewone taal, voor elk onderdeel één", () => {
  for (const a of ASSEN) {
    assert.ok(LEIDERSVRAAG[a.id], `${a.id} heeft geen vraag`);
    assert.ok(LEIDERSVRAAG[a.id].endsWith("?"));
  }
});

// ---- Next11 ------------------------------------------------------------------------------------

test("Next11: elf stappen, en elk onderwerp van de scan hoort bij een bestaande stap", () => {
  assert.equal(STAPPEN.length, 11);
  assert.deepEqual(STAPPEN.map((s) => s.nr), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  for (const t of THEMAS) assert.ok(stapVanThema(t.id), `${t.id} hoort bij geen stap`);
  assert.equal(Object.keys(THEMA_STAP).length, THEMAS.length);
  assert.equal(stapLabel(STAPPEN[2]), "03 Vertrouwen");
  for (const s of STAPPEN) assert.ok(s.kernzin && s.vraagt && s.pagina > 0 && !s.vraagt.includes("—"));
});

test("Next11: de route geeft per stap de gemiddelde score van zijn onderwerpen", () => {
  const themas = [{ id: "data_beschikbaar", naam: "A", score: 40, norm: 60 }, { id: "data_kwaliteit", naam: "B", score: 20, norm: 60 }];
  const route = routeMetStand(themas);
  assert.equal(route.length, 11);
  assert.equal(route[2].score, 30);
  assert.deepEqual(route[2].themas.map((t) => t.naam), ["A", "B"]);
  assert.equal(route[10].score, null);
});

// ---- Het rapport -------------------------------------------------------------------------------

test("zonder antwoorden: alleen een melding", () => {
  const m = bouw(leegeInvoer());
  assert.deepEqual(koppen(m), ["Wat u heeft ingevuld, en waarom"]);
  assert.ok(m.blokken.some((b) => b.stijl === "waarschuwing"));
});

test("de volgorde is die van een reis: wat is ingevuld, waar u staat, de route, per onderdeel, wat nu", () => {
  const m = bouw(metInvullers([invuller("a", "directie", totNiveau(2))]));
  const k = koppen(m);
  assert.equal(k[0], "Wat u heeft ingevuld, en waarom");
  assert.equal(k[1], "U bent op weg naar de norm");
  assert.deepEqual(k.slice(2), ["De route: waar u staat op Next11", "Per onderdeel: wat u invulde en wat er moet gebeuren", "Wat u nu kunt doen", "Hoe de scan werkt"]);
  // Eén invuller: geen hoofdstuk over verschillen, wel de uitnodiging om collega's mee te laten doen.
  assert.ok(m.blokken.some((b) => b.stijl === "noot" && /collega's/.test(b.tekst)));
  assert.match(verhaalTeksten(m).join(" "), /ingevuld door één persoon, vanuit de rol Directie/);
});

test("het begin legt uit waarop wordt beoordeeld, met de vraag voor de leiding per onderdeel", () => {
  const m = bouw(DRIE);
  const [onderdelen] = soort(m, "onderdelen");
  assert.deepEqual(onderdelen.groepen.map((g) => g.onderdelen.length), [4, 4]);
  assert.ok(onderdelen.groepen.flatMap((g) => g.onderdelen).every((o) => o.beschrijving.endsWith("?") && o.themas.length >= 2));
  const [treden] = soort(m, "treden");
  assert.equal(treden.norm, 60);
  assert.equal(treden.treden.length, 5);
  const tekst = verhaalTeksten(m).join(" ");
  assert.match(tekst, /ingevuld door 3 mensen, vanuit de rollen Directie, HR en IT en data/);
  assert.match(tekst, /geen technische kennis nodig/);
});

test("waar u staat: de score per onderdeel tegenover de norm, in balken en in de radar", () => {
  const m = bouw(DRIE);
  const [balken] = soort(m, "scorebalken");
  assert.equal(balken.rijen.length, 8);
  assert.ok(balken.rijen.every((r) => r.norm === 60 && Number.isFinite(r.score) && r.positie));
  const [radar] = soort(m, "radar");
  assert.ok(radar.assen.every((a) => a.norm === 60));
  assert.deepEqual(radar.legenda, ["Uw score", "De norm"]);
  // Een ander doel voor één onderdeel schuift daar de norm mee.
  const hoger = bouw({ ...DRIE, doelen: { data: 4 } });
  assert.equal(soort(hoger, "scorebalken")[0].rijen.find((r) => r.naam === "Data").norm, 80);
});

test("meerdere rollen: waar zij het eens zijn en welke onderwerpen een gesprek verdienen", () => {
  const m = bouw(DRIE);
  assert.ok(koppen(m).includes("Waar de invullers het eens zijn, en waar niet"));
  const [eens] = soort(m, "eensheid");
  assert.deepEqual([...eens.rollen].sort(), ["Directie", "HR", "IT en data"]);
  assert.ok(eens.rijen.some((r) => r.oordeel === "overleg" && r.onderdeel === "Risico en governance"));
  assert.ok(eens.rijen.every((r) => r.perRol.length >= 2));
  const tekst = verhaalTeksten(m).join(" ");
  assert.match(tekst, /zeg(t|gen) ja en HR zegt nee op/);
  assert.match(tekst, /per rol, nooit per persoon/);
});

test("per onderwerp een kaart: wat is ingevuld, de score tegenover de norm en wat er moet gebeuren", () => {
  const m = bouw(DRIE);
  const kaarten = soort(m, "themakaart");
  assert.equal(kaarten.length, THEMAS.length);
  for (const k of kaarten) {
    assert.equal(k.stellingen.length, 5);
    assert.ok(k.stap.startsWith("Next11 · "));
    assert.ok(k.stellingen.every((s) => ["ja", "deels", "nee", "nvt", "open"].includes(s.stand)));
    assert.ok(k.actie === null || (k.actie.winst > 0 && k.actie.tekst));
  }
  // Elk onderdeel krijgt een kop met de score en de stand.
  const tussenkoppen = m.blokken.filter((b) => b.soort === "kop" && b.niveau === 2).map((b) => b.tekst);
  for (const a of ASSEN) assert.ok(tussenkoppen.some((t) => t.startsWith(`${a.naam}: `) && /van 100, /.test(t)), a.naam);
});

test("uit Next11: per onderdeel hooguit één kader, en elke stap één keer", () => {
  const m = bouw(DRIE);
  const kaders = soort(m, "boekkader");
  assert.ok(kaders.length >= 4 && kaders.length <= 8);
  assert.equal(new Set(kaders.map((k) => k.stap)).size, kaders.length);
  for (const k of kaders) {
    assert.match(k.stap, /^Uit Next11 · stap \d\d /);
    assert.match(k.verwijzing, /hoofdstuk \d+, vanaf pagina \d+/);
  }
  const [route] = soort(m, "route");
  assert.equal(route.stappen.length, 11);
  assert.equal(route.stappen[10].score, null);
});

test("wat u nu kunt doen: hooguit vijf stappen, in de volgorde van de route", () => {
  const m = bouw(DRIE);
  const [acties] = soort(m, "acties");
  assert.ok(acties.items.length >= 1 && acties.items.length <= 5);
  const nummers = acties.items.map((i) => Number(i.stap.match(/· (\d\d) /)[1]));
  assert.deepEqual(nummers, [...nummers].sort((a, b) => a - b));
  assert.match(verhaalTeksten(m).join(" "), /besluiten voor de leiding/);
  // Alles op de norm: geen lijst, wel een opgave.
  const klaar = bouw(metInvullers([invuller("a", "directie", totNiveau(5))]));
  assert.equal(soort(klaar, "acties").length, 0);
  assert.equal(koppen(klaar)[1], "U zit op of boven de norm");
});

test("met een vergelijkingsgroep staat de groep in de balken en de radar", () => {
  const perAs = Object.fromEntries(ASSEN.map((a) => [a.id, { mediaan: 45, q1: 35, q3: 55, positie: "midden" }]));
  const benchmark = { beschikbaar: true, groep: { soort: "sector", label: "Zorg en welzijn", aantal: 12, getoetst: 0 }, perAs, totaal: { mediaan: 45, positie: "onder" }, feiten: {} };
  const m = bouw(DRIE, { benchmark });
  assert.ok(soort(m, "scorebalken")[0].rijen.every((r) => r.mediaan === 45));
  assert.ok(soort(m, "radar")[0].assen.every((a) => a.mediaan === 45 && a.q1 === 35));
  assert.match(verhaalTeksten(m).join(" "), /12 andere organisaties \(Zorg en welzijn\)\. Uw totaalscore hoort bij het onderste kwart/);
});

test("de taal: u-vorm, geen gedachtestreepjes, geen vakjargon in de koppen", () => {
  // De kernzinnen uit het boek staan er letterlijk in en volgen de aanspreekvorm van het boek.
  const m = bouw(DRIE);
  const tekst = verhaalTeksten({ ...m, blokken: m.blokken.filter((b) => b.soort !== "boekkader") }).join(" \n ");
  assert.ok(!verhaalTeksten(m).join(" ").includes("—"));
  assert.ok(!/\b(je|jij|jouw|jullie)\b/i.test(tekst), "het rapport spreekt de lezer aan met u");
  assert.ok(!/borgen|borging/i.test(koppen(bouw(DRIE)).join(" ")));
});

test("pdf en Word laten geen tekst van het model weg", async () => {
  const m = bouw(DRIE);
  const html = bouwVolwassenheidHtml(m)
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
  const { value } = await mammoth.extractRawText({ buffer: await generateVolwassenheidDocx(m) });
  const word = value.replace(/\s+/g, " ");
  for (const t of verhaalTeksten(m)) {
    const zoek = String(t).replace(/\s+/g, " ").trim();
    assert.ok(html.includes(zoek), `ontbreekt in de pdf: ${zoek.slice(0, 80)}`);
    assert.ok(word.includes(zoek), `ontbreekt in Word: ${zoek.slice(0, 80)}`);
  }
  assert.ok(bouwVolwassenheidHtml(m).includes('<figure class="radar"><svg'));
});

test("met een analyse van de functies erbij: een hoofdstuk over de tijd die kan vrijkomen", async () => {
  const { calculateRole, calculateOrganisatie } = await import("./calculate.js");
  const rol = calculateRole({
    rolnaam: "Medewerker",
    afdeling: "Service",
    fte: 10,
    urenPerWeek: 36,
    kostenPerUur: 40,
    taken: [
      { omschrijving: "Dossiers invoeren", categorie: "data_entry", aandeel: 0.5 },
      { omschrijving: "Klanten helpen", categorie: "klantcontact", aandeel: 0.5 },
    ],
  });
  const results = { rollen: [rol], organisatieTotaal: calculateOrganisatie([rol]) };
  const m = bouw(DRIE, { results });
  const k = koppen(m);
  assert.equal(k[2], "De tijd komt niet vanzelf vrij");
  const tekst = verhaalTeksten(m).join(" ");
  assert.match(tekst, /ruimte kan ontstaan ter grootte van [\d,]+ FTE/);
  assert.match(tekst, /blijft de berekende ruimte een getal op papier/);
  const tabellen = m.blokken.filter((b) => b.soort === "tabel" && b.kolommen[0] === "Wat nodig is");
  assert.ok(tabellen.length >= 1);
  assert.ok(tabellen[0].rijen.every((r) => ["ja", "nog niet", "niet ingevuld"].includes(r[1])));
  // Zonder analyse van de functies is het hoofdstuk er niet.
  assert.ok(!koppen(bouw(DRIE)).some((x) => /vrij/.test(x)));
});
