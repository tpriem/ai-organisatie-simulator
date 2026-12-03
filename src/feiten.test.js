import test from "node:test";
import assert from "node:assert/strict";
import { STELLINGEN, THEMAS, leegeInvoer, berekenProfiel, schoonInvoer } from "./volwassenheid.js";
import { FEITEN, WEET_NIET, schoneFeiten, feitenVanInvoer, feitenKort, feitenSignalen, optieTekst } from "./feiten.js";
import { berekenScore, berekenScoreVanInvoer, scoreMomentopname, leesMomentopname } from "./scanScore.js";
import { berekenBenchmark } from "./benchmark.js";

const totNiveau = (n) => Object.fromEntries(STELLINGEN.map((s) => [s.id, s.niveau <= n ? "ja" : "nee"]));
const invuller = (id, antwoorden, extra = {}) => ({ id, rol: "directie", label: id, antwoorden, bewijs: {}, ...extra });
const metInvullers = (invullers, geldend = {}) => ({ ...leegeInvoer(), invullers, geldend: { ...leegeInvoer().geldend, ...geldend } });
const as = (score, id) => score.assen.find((a) => a.id === id);

// ---- De feitenvragen ---------------------------------------------------------------------------

test("feiten: elke vraag heeft unieke id's, een optie 'weet ik niet' en een toets op een bestaand thema", () => {
  assert.equal(new Set(FEITEN.map((f) => f.id)).size, FEITEN.length);
  assert.ok(FEITEN.length >= 5 && FEITEN.length <= 8);
  for (const f of FEITEN) {
    assert.equal(new Set(f.opties.map((o) => o.id)).size, f.opties.length, f.id);
    assert.equal(f.opties.at(-1).id, WEET_NIET, f.id);
    assert.ok(!f.vraag.includes("—"));
    if (f.toets) {
      assert.ok(f.opties.some((o) => o.id === f.toets.als), f.id);
      const thema = THEMAS.find((t) => t.id === f.toets.thema);
      assert.ok(thema, `${f.id}: thema ${f.toets.thema} bestaat niet`);
      assert.ok(thema.stellingen.some((s) => s.niveau === f.toets.minimaal), f.id);
    }
  }
});

test("feiten: onbekende vragen en antwoorden verdwijnen, ook uit de invoer", () => {
  assert.deepEqual(schoneFeiten({ beleid: "ja", budget: "veel", onzin: "ja" }), { beleid: "ja" });
  assert.deepEqual(schoneFeiten(null), {});
  const s = schoonInvoer({ invullers: [{ id: "a", rol: "hr", antwoorden: {}, feiten: { beleid: "nee", x: "y" } }, { id: "b", rol: "hr", antwoorden: {} }], geldend: { feiten: { eigenaar: "ja", z: 1 } } });
  assert.deepEqual(s.invullers[0].feiten, { beleid: "nee" });
  assert.equal("feiten" in s.invullers[1], false);
  assert.deepEqual(s.geldend.feiten, { eigenaar: "ja" });
});

test("feiten: het meest gegeven antwoord telt, 'weet ik niet' niet, en een gelijke stand heet uiteenlopend", () => {
  const invoer = metInvullers([
    invuller("a", {}, { feiten: { beleid: "ja", eigenaar: "ja", budget: WEET_NIET } }),
    invuller("b", {}, { feiten: { beleid: "ja", eigenaar: "nee" } }),
    invuller("c", {}, { feiten: { beleid: "nee" } }),
    // Via een link maar nog niet verstuurd: telt niet mee.
    invuller("d", {}, { bron: "link", status: "bezig", feiten: { beleid: "nee", eigenaar: "nee" } }),
  ]);
  const f = Object.fromEntries(feitenVanInvoer(invoer).map((x) => [x.id, x]));
  assert.equal(f.beleid.antwoord, "ja");
  assert.equal(f.beleid.tekst, "Ja, vastgesteld");
  assert.equal(f.beleid.aantal, 3);
  assert.deepEqual(f.beleid.verdeling.map((v) => [v.optie, v.aantal]), [["ja", 2], ["nee", 1]]);
  assert.equal(f.eigenaar.antwoord, null);
  assert.equal(f.eigenaar.uiteenlopend, true);
  assert.equal(f.budget.antwoord, null);
  assert.equal(f.budget.uiteenlopend, false);
  assert.deepEqual(feitenKort(feitenVanInvoer(invoer)), { beleid: "ja" });
});

test("feiten: wat de adviseur vaststelt gaat voor", () => {
  const invoer = metInvullers([invuller("a", {}, { feiten: { beleid: "ja" } })], { feiten: { beleid: "nee" } });
  const beleid = feitenVanInvoer(invoer).find((f) => f.id === "beleid");
  assert.equal(beleid.antwoord, "nee");
  assert.equal(optieTekst("beleid", "nee"), "Nee");
});

test("feiten: een signaal als het niveau meer belooft dan het feit laat zien", () => {
  // Alle thema's op niveau 2, en volgens de feiten is er geen beleid en heeft niemand een training gevolgd.
  const invoer = metInvullers([invuller("a", totNiveau(2), { feiten: { beleid: "nee", training: "niemand", eigenaar: "ja" } })]);
  const signalen = feitenSignalen(feitenVanInvoer(invoer), berekenProfiel(invoer));
  assert.deepEqual(signalen.map((s) => s.feit).sort(), ["beleid", "training"]);
  assert.equal(signalen.find((s) => s.feit === "beleid").themaNaam, "Beleid en naleving");
  // Staat het thema lager, dan is er niets tegenstrijdigs.
  const laag = metInvullers([invuller("a", totNiveau(1), { feiten: { beleid: "nee", training: "niemand" } })]);
  assert.deepEqual(feitenSignalen(feitenVanInvoer(laag), berekenProfiel(laag)), []);
});

// ---- De score bij meerdere invullers -----------------------------------------------------------

test("score: met één invuller gelijk aan de gewone score", () => {
  const invoer = metInvullers([invuller("a", totNiveau(3))]);
  const een = berekenScoreVanInvoer(invoer);
  const gewoon = berekenScore(berekenProfiel(invoer));
  assert.equal(een.aantalInvullers, 1);
  assert.equal(een.totaal, gewoon.totaal);
  assert.deepEqual(een.assen.map((a) => [a.score, a.doen, a.borgen]), gewoon.assen.map((a) => [a.score, a.doen, a.borgen]));
});

test("score: met meer invullers telt het gemiddelde, niet het strengste antwoord", () => {
  const invoer = metInvullers([invuller("a", totNiveau(4)), invuller("b", totNiveau(2))]);
  const score = berekenScoreVanInvoer(invoer);
  // Niveau 4 is 80, niveau 2 is 40: het gemiddelde is 60. Het strengste antwoord zou 40 geven.
  assert.equal(score.aantalInvullers, 2);
  assert.ok(score.assen.every((a) => a.score === 60));
  assert.equal(score.totaal, 60);
  assert.equal(berekenScore(berekenProfiel(invoer)).totaal, 40);
  // Het niveau blijft streng.
  assert.ok(score.assen.every((a) => a.niveau === 2));
});

test("score: meer invullers met hetzelfde beeld veranderen de score niet", () => {
  const een = berekenScoreVanInvoer(metInvullers([invuller("a", totNiveau(3))]));
  const vijf = berekenScoreVanInvoer(metInvullers(["a", "b", "c", "d", "e"].map((id) => invuller(id, totNiveau(3)))));
  assert.equal(vijf.totaal, een.totaal);
});

test("score: wie een stelling leeg laat trekt het gemiddelde niet omlaag", () => {
  const thema = THEMAS[0];
  const eerste = thema.stellingen.find((s) => s.niveau === 1);
  // A beantwoordt alles met ja; B weet alleen de eerste stelling van dit thema niet.
  const alles = Object.fromEntries(STELLINGEN.map((s) => [s.id, "ja"]));
  const { [eerste.id]: _weg, ...zonderEerste } = alles;
  const score = berekenScoreVanInvoer(metInvullers([invuller("a", alles), invuller("b", zonderEerste)]));
  assert.equal(score.totaal, 100);
});

test("score: invullers via een link tellen pas mee als ze hebben verstuurd", () => {
  const invoer = metInvullers([invuller("a", totNiveau(4)), invuller("b", totNiveau(0), { bron: "link", status: "bezig" })]);
  assert.equal(berekenScoreVanInvoer(invoer).totaal, 80);
  assert.equal(berekenScoreVanInvoer(invoer).aantalInvullers, 1);
});

test("score: het oordeel van de adviseur vervangt op die stelling alle invullers", () => {
  const geldend = { antwoorden: Object.fromEntries(STELLINGEN.map((s) => [s.id, "ja"])) };
  const invoer = metInvullers([invuller("a", totNiveau(1)), invuller("b", totNiveau(2))], geldend);
  assert.equal(berekenScoreVanInvoer(invoer).totaal, 100);
  // Alleen het oordeel van de adviseur, zonder invullers.
  assert.equal(berekenScoreVanInvoer(metInvullers([], geldend)).totaal, 100);
  assert.equal(berekenScoreVanInvoer(leegeInvoer()).totaal, null);
});

test("score: de momentopname bewaart het aantal invullers en de feiten", () => {
  const invoer = metInvullers([invuller("a", totNiveau(3), { feiten: { beleid: "ja" } }), invuller("b", totNiveau(3))]);
  const m = scoreMomentopname(berekenScoreVanInvoer(invoer), { feiten: feitenKort(feitenVanInvoer(invoer)) });
  assert.equal(m.invullers, 2);
  assert.deepEqual(m.feiten, { beleid: "ja" });
  assert.deepEqual(leesMomentopname(JSON.parse(JSON.stringify(m))), m);
  // Een oudere momentopname zonder deze velden blijft leesbaar.
  const { invullers: _i, feiten: _f, ...oud } = m;
  assert.deepEqual(leesMomentopname(oud).feiten, {});
});

test("vergelijking: per feit hoe de groep antwoordde, vanaf het minimum", () => {
  const lid = (i, beleid) => ({ id: `o${i}`, sector: "zorg", grootte: "tot10", score: { versie: "1.0", soort: "zelf", totaal: 40, doen: 40, borgen: 40, assen: { data: 40 }, feiten: beleid ? { beleid } : {} } });
  const leden = [...Array.from({ length: 7 }, (_, i) => lid(i, "nee")), ...Array.from({ length: 4 }, (_, i) => lid(10 + i, "ja")), lid(20, null)];
  const b = berekenBenchmark(leden, { id: "ik", sector: "zorg", grootte: "tot10", score: { versie: "1.0", assen: { data: 30 }, totaal: 30 } });
  assert.equal(b.feiten.beleid.aantal, 11);
  assert.deepEqual(b.feiten.beleid.verdeling.map((v) => [v.optie, v.aantal]), [["nee", 7], ["ja", 4]]);
  assert.equal(b.feiten.eigenaar, undefined);
});

