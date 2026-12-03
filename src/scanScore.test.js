import test from "node:test";
import assert from "node:assert/strict";
import { ASSEN, THEMAS, STELLINGEN, leegeInvoer, berekenProfiel } from "./volwassenheid.js";
import { berekenScore, scoreMomentopname, leesMomentopname } from "./scanScore.js";

const metGeldend = (antwoorden, extra = {}) => ({ ...leegeInvoer(), geldend: { antwoorden, bewijs: {}, bewijsGezien: {}, ...extra } });
const alles = (antwoord) => Object.fromEntries(STELLINGEN.map((s) => [s.id, antwoord]));
/** Per thema "ja" tot en met niveau n, daarboven "nee". */
const totNiveau = (n) => Object.fromEntries(STELLINGEN.map((s) => [s.id, s.niveau <= n ? "ja" : "nee"]));
const score = (antwoorden, extra) => berekenScore(berekenProfiel(metGeldend(antwoorden, extra)));
const as = (s, id) => s.assen.find((a) => a.id === id);

test("zonder antwoorden is er geen score", () => {
  const s = berekenScore(berekenProfiel(leegeInvoer()));
  assert.equal(s.totaal, null);
  assert.equal(s.volledig, false);
  assert.ok(s.assen.every((a) => a.score === null));
  assert.equal(scoreMomentopname(s), null);
});

test("alles ja is 100, alles nee is 0", () => {
  const hoog = score(alles("ja"));
  assert.equal(hoog.totaal, 100);
  assert.ok(hoog.assen.every((a) => a.score === 100 && a.doen === 100 && a.borgen === 100));
  const laag = score(alles("nee"));
  assert.equal(laag.totaal, 0);
  assert.equal(laag.volledig, true);
});

test("ja telt 2, deels 1, nee 0, als percentage van het maximum", () => {
  // Elk thema: niveau 1 ja, niveau 2 deels, de rest nee. Dat is 3 van de 10 punten per thema.
  const antwoorden = Object.fromEntries(STELLINGEN.map((s) => [s.id, s.niveau === 1 ? "ja" : s.niveau === 2 ? "deels" : "nee"]));
  const s = score(antwoorden);
  for (const a of s.assen) {
    assert.equal(a.score, 30, a.naam);
    assert.equal(a.punten, a.themas.length * 3);
    assert.equal(a.maximum, a.themas.length * 10);
  }
  assert.equal(s.totaal, 30);
});

test("onderdelen met meer stellingen wegen niet zwaarder in het totaal", () => {
  // Strategie (15 stellingen) alles ja, de rest alles nee: het totaal is 100 gedeeld door 8.
  const antwoorden = Object.fromEntries(STELLINGEN.map((s) => [s.id, s.asId === "strategie" ? "ja" : "nee"]));
  const s = score(antwoorden);
  assert.equal(as(s, "strategie").score, 100);
  assert.equal(s.totaal, Math.round(100 / ASSEN.length));
});

test("niet van toepassing valt uit het maximum", () => {
  const thema = THEMAS[0];
  const antwoorden = totNiveau(2);
  const derde = thema.stellingen.find((x) => x.niveau === 3);
  // Zonder n.v.t.: 4 van de 10 punten in dit thema.
  const voor = score(antwoorden).assen.find((a) => a.id === thema.asId).themas.find((t) => t.id === thema.id);
  assert.deepEqual([voor.punten, voor.maximum], [4, 10]);
  // Met n.v.t. op niveau 3 telt die stelling niet mee: 4 van de 8.
  const na = score({ ...antwoorden, [derde.id]: "nvt" }).assen.find((a) => a.id === thema.asId).themas.find((t) => t.id === thema.id);
  assert.deepEqual([na.punten, na.maximum], [4, 8]);
});

test("boven het breekpunt telt een antwoord niet mee, zodat de score niet afhangt van de invulvolgorde", () => {
  const thema = THEMAS.find((t) => t.stellingen.find((s) => s.niveau === 1).kant === "vaardigheid");
  const eerste = thema.stellingen.find((s) => s.niveau === 1);
  const basis = alles("nee");
  // Iemand zei eerst overal ja en zette daarna niveau 1 op nee: de hogere antwoorden staan er nog.
  const metRest = { ...basis, ...Object.fromEntries(thema.stellingen.map((s) => [s.id, "ja"])), [eerste.id]: "nee" };
  const t = (antwoorden) => score(antwoorden).assen.find((a) => a.id === thema.asId).themas.find((x) => x.id === thema.id);
  assert.equal(t(metRest).punten, 0);
  assert.equal(t(metRest).maximum, 10);
  assert.equal(t(metRest).score, t(basis).score);
});

test("doen en borgen worden apart geteld", () => {
  // Alle vaardigheidsstellingen ja, alle borgingsstellingen nee.
  const antwoorden = Object.fromEntries(STELLINGEN.map((s) => [s.id, s.kant === "vaardigheid" ? "ja" : "nee"]));
  const s = score(antwoorden);
  for (const a of s.assen) {
    assert.equal(a.doen, 100, a.naam);
    assert.equal(a.borgen, 0, a.naam);
    assert.ok(a.score > 0 && a.score < 100);
  }
  assert.equal(s.doen, 100);
  assert.equal(s.borgen, 0);
});

test("een onderdeel zonder antwoorden heeft geen score en maakt de meting onvolledig", () => {
  const antwoorden = Object.fromEntries(STELLINGEN.filter((s) => s.asId !== "data").map((s) => [s.id, "ja"]));
  const s = score(antwoorden);
  assert.equal(as(s, "data").score, null);
  assert.equal(s.volledig, false);
  assert.equal(s.totaal, 100);
  assert.equal(scoreMomentopname(s), null);
});

test("de soort volgt uit het bewijs: zelfbeoordeeld of getoetst", () => {
  assert.equal(score(totNiveau(2)).soort, "zelf");
  assert.equal(score(totNiveau(2), { bewijsGezien: { [STELLINGEN[0].id]: true } }).soort, "getoetst");
});

test("de momentopname bevat alleen getallen en komt ongeschonden terug", () => {
  const m = scoreMomentopname(score(totNiveau(3)), { op: new Date("2026-12-01T10:00:00Z") });
  assert.equal(m.op, "2026-12-01T10:00:00.000Z");
  assert.equal(m.soort, "zelf");
  assert.deepEqual(Object.keys(m.assen), ASSEN.map((a) => a.id));
  assert.ok(Object.values(m.assen).every((w) => w === 60));
  assert.equal(m.totaal, 60);
  assert.deepEqual(leesMomentopname(JSON.parse(JSON.stringify(m))), m);
  assert.ok(!JSON.stringify(m).includes("ja"));
});

test("een kapotte momentopname wordt geweigerd", () => {
  assert.equal(leesMomentopname(null), null);
  assert.equal(leesMomentopname({ versie: "1.0", assen: {} }), null);
  assert.equal(leesMomentopname({ versie: "1.0", totaal: 40, assen: { data: 140 } }), null);
  assert.equal(leesMomentopname({ versie: "1.0", totaal: 40, assen: { data: "veel" } }), null);
});
