import test from "node:test";
import assert from "node:assert/strict";
import { MIN_GROEP, kwantiel, positieVan, berekenBenchmark, aandachtspunten } from "./benchmark.js";
import { radarSvg, radarLegenda, breekNaam, punt } from "./radar.js";
import { SECTOREN, GROOTTES, isSector, isGrootte } from "./kenmerken.js";

const opname = (waarde, extra = {}) => ({ versie: "1.0", soort: "zelf", totaal: waarde, doen: waarde, borgen: waarde, assen: { data: waarde, risico: waarde }, ...extra });
const org = (id, sector, grootte, waarde, extra) => ({ id, sector, grootte, score: opname(waarde, extra) });
/** n organisaties in één sector en grootte, met scores 10, 20, 30, ... */
const reeks = (n, sector = "zorg", grootte = "50tot250", vanaf = 0) => Array.from({ length: n }, (_, i) => org(`${sector}-${grootte}-${vanaf + i}`, sector, grootte, (i + 1) * 10));

test("kwantiel: mediaan en kwartielen met interpolatie", () => {
  assert.equal(kwantiel([10, 20, 30, 40, 50], 0.5), 30);
  assert.equal(kwantiel([10, 20, 30, 40], 0.5), 25);
  assert.equal(kwantiel([40, 10, 30, 20], 0.25), 17.5);
  assert.equal(kwantiel([], 0.5), null);
});

test("positie ten opzichte van de middelste helft", () => {
  const v = { q1: 30, q3: 60 };
  assert.equal(positieVan(70, v), "boven");
  assert.equal(positieVan(60, v), "midden");
  assert.equal(positieVan(30, v), "midden");
  assert.equal(positieVan(20, v), "onder");
  assert.equal(positieVan(null, v), null);
});

test("te weinig organisaties: geen vergelijking, wel het aantal", () => {
  const eigen = org("ik", "zorg", "50tot250", 40);
  const b = berekenBenchmark([eigen, ...reeks(MIN_GROEP - 1)], eigen);
  assert.equal(b.beschikbaar, false);
  assert.equal(b.aantal, MIN_GROEP - 1);
  assert.equal(b.nodig, MIN_GROEP);
});

test("de organisatie zelf telt niet mee in haar eigen groep", () => {
  const eigen = org("ik", "zorg", "50tot250", 100);
  const b = berekenBenchmark([eigen, ...reeks(MIN_GROEP)], eigen);
  assert.equal(b.beschikbaar, true);
  assert.equal(b.groep.aantal, MIN_GROEP);
  assert.equal(b.perAs.data.mediaan, 55);
});

test("de groep is zo vergelijkbaar als de aantallen toelaten", () => {
  const eigen = org("ik", "zorg", "50tot250", 40);
  // Genoeg in dezelfde sector en grootte.
  const precies = berekenBenchmark([...reeks(10), ...reeks(10, "zorg", "tot10"), ...reeks(10, "ict", "50tot250")], eigen);
  assert.equal(precies.groep.soort, "sector-grootte");
  assert.equal(precies.groep.label, "Zorg en welzijn, 50 tot 250 medewerkers");
  // Te weinig van dezelfde grootte: dan de hele sector.
  const sector = berekenBenchmark([...reeks(4), ...reeks(8, "zorg", "tot10"), ...reeks(10, "ict", "50tot250")], eigen);
  assert.equal(sector.groep.soort, "sector");
  assert.equal(sector.groep.aantal, 12);
  // Te weinig in de sector: dan iedereen.
  const iedereen = berekenBenchmark([...reeks(4), ...reeks(10, "ict", "50tot250")], eigen);
  assert.equal(iedereen.groep.soort, "alle");
  assert.equal(iedereen.groep.label, "Alle organisaties");
  // Een organisatie zonder kenmerken wordt met iedereen vergeleken.
  assert.equal(berekenBenchmark(reeks(12), { id: "x", sector: null, grootte: null, score: opname(40) }).groep.soort, "alle");
});

test("alleen metingen van dezelfde versie van het raamwerk tellen", () => {
  const eigen = org("ik", "zorg", "50tot250", 40);
  const oud = reeks(10).map((o) => ({ ...o, score: { ...o.score, versie: "0.9" } }));
  assert.equal(berekenBenchmark(oud, eigen).beschikbaar, false);
});

test("per onderdeel: mediaan, kwartielen, verschil en positie", () => {
  const eigen = org("ik", "zorg", "50tot250", 20);
  const b = berekenBenchmark(reeks(11), eigen);
  // Scores 10 tot en met 110 in stappen van 10 (alleen om te rekenen).
  assert.deepEqual({ mediaan: b.perAs.risico.mediaan, q1: b.perAs.risico.q1, q3: b.perAs.risico.q3 }, { mediaan: 60, q1: 35, q3: 85 });
  assert.equal(b.perAs.risico.verschil, -40);
  assert.equal(b.perAs.risico.positie, "onder");
  assert.equal(b.totaal.positie, "onder");
  assert.equal(b.groep.getoetst, 0);
});

test("de groep meldt hoeveel metingen getoetst zijn", () => {
  const leden = reeks(10).map((o, i) => (i < 3 ? { ...o, score: { ...o.score, soort: "getoetst" } } : o));
  assert.equal(berekenBenchmark(leden, org("ik", "zorg", "50tot250", 40)).groep.getoetst, 3);
});

test("aandacht: met een groep telt de afstand tot de groep, zonder groep de laagste score", () => {
  const score = { assen: [{ id: "beheer", naam: "Beheer", score: 18 }, { id: "risico", naam: "Risico", score: 22 }, { id: "data", naam: "Data", score: 40 }] };
  assert.deepEqual(aandachtspunten(score).map((a) => a.id), ["beheer", "risico", "data"]);
  const benchmark = { beschikbaar: true, perAs: { beheer: { mediaan: 20 }, risico: { mediaan: 41 }, data: { mediaan: 36 } } };
  const metGroep = aandachtspunten(score, benchmark);
  assert.deepEqual(metGroep.map((a) => a.id), ["risico", "beheer", "data"]);
  assert.equal(metGroep[0].verschil, -19);
});

test("kenmerken: korte lijsten met unieke id's", () => {
  assert.equal(new Set(SECTOREN.map((s) => s.id)).size, SECTOREN.length);
  assert.equal(new Set(GROOTTES.map((g) => g.id)).size, GROOTTES.length);
  assert.ok(SECTOREN.length <= 12 && GROOTTES.length <= 6);
  assert.ok(isSector("zorg") && !isSector("ruimtevaart") && isGrootte("tot10") && !isGrootte(""));
});

// ---- Het radardiagram --------------------------------------------------------------------------

const ASSEN8 = ["Strategie en sturing", "Mensen en cultuur", "Werkprocessen", "Risico en governance", "Data", "Bouwen en integreren", "Beheer in productie", "Technologie en leveranciers"];

test("radar: as 0 wijst omhoog en de waarde bepaalt de afstand tot het midden", () => {
  const top = punt(0, 8, 100);
  const midden = punt(0, 8, 0);
  assert.equal(top.x, midden.x);
  assert.ok(top.y < midden.y);
  assert.deepEqual([punt(3, 8, 250).x, punt(3, 8, 250).y], [punt(3, 8, 100).x, punt(3, 8, 100).y]);
});

test("radar: lange namen breken op een spatie", () => {
  assert.deepEqual(breekNaam("Data"), ["Data"]);
  assert.deepEqual(breekNaam("Technologie en leveranciers"), ["Technologie en", "leveranciers"]);
});

test("radar: alleen de eigen score", () => {
  const gegevens = { assen: ASSEN8.map((naam, i) => ({ naam, score: 20 + i * 5 })) };
  const svg = radarSvg(gegevens);
  assert.ok(svg.startsWith("<svg") && svg.endsWith("</svg>"));
  for (const naam of ASSEN8) for (const deel of breekNaam(naam)) assert.ok(svg.includes(deel), deel);
  assert.ok(!svg.includes("stroke-dasharray"));
  assert.deepEqual(radarLegenda(gegevens).map((l) => l.id), ["eigen"]);
});

test("radar: met de vergelijkingsgroep komen de stippellijn en de band erbij", () => {
  const gegevens = { assen: ASSEN8.map((naam, i) => ({ naam, score: 20 + i * 5, mediaan: 40, q1: 30, q3: 55 })) };
  const svg = radarSvg(gegevens);
  assert.ok(svg.includes("stroke-dasharray") && svg.includes("evenodd"));
  assert.deepEqual(radarLegenda(gegevens).map((l) => l.id), ["eigen", "vergelijk", "band"]);
});

test("radar: een niet gemeten onderdeel en vreemde tekens breken de tekening niet", () => {
  const svg = radarSvg({ assen: [{ naam: "A <b>", score: null }, { naam: "B & C", score: 50 }, { naam: "D", score: 70 }] });
  assert.ok(svg.includes("niet gemeten") && svg.includes("A &lt;b&gt;") && svg.includes("B &amp; C"));
  assert.ok(!svg.includes("NaN"));
  assert.equal(radarSvg({ assen: [{ naam: "A", score: 1 }] }), "");
});
