"use client";

import { useEffect, useMemo, useState } from "react";
import { berekenScoreVanInvoer } from "../../../../../src/scanScore.js";
import { FEITEN, WEET_NIET, feitenVanInvoer, feitenSignalen } from "../../../../../src/feiten.js";
import { POSITIE_TEKST, MIN_GROEP, aandachtspunten } from "../../../../../src/benchmark.js";
import { radarSvg, radarLegenda, RADAR_KLEUREN } from "../../../../../src/radar.js";

// De score per onderdeel als radardiagram, met de vergelijking met andere organisaties zodra die er
// is. Dezelfde getallen en dezelfde tekening als in het rapport (src/rapportVolwassenheid.js).
//
// De score zelf wordt hier uitgerekend uit het profiel op het scherm, zodat hij meteen meebeweegt met
// een wijziging. De vergelijkingsgroep komt van de server; bij het ophalen bewaart de server ook de
// score van deze organisatie, zodat zij meetelt in de groep van anderen.

const POSITIE_KLEUR = { boven: "text-emerald-700", midden: "text-slate-600", onder: "text-amber-700" };

function Tegel({ label, waarde, groep, uitleg }) {
  return (
    <div className="rounded-lg bg-slate-50 px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-2xl font-bold text-slate-900">
        {waarde ?? "–"}
        <span className="ml-1 text-xs font-normal text-slate-500">van 100</span>
      </p>
      {groep && (
        <p className="text-xs text-slate-500">
          Groep: {groep.mediaan}
          {groep.positie && <span className={`ml-1.5 ${POSITIE_KLEUR[groep.positie]}`}>{POSITIE_TEKST[groep.positie]}</span>}
        </p>
      )}
      {uitleg && <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{uitleg}</p>}
    </div>
  );
}

function Teken({ soort }) {
  if (soort === "vergelijk") return <span className="inline-block w-5 border-t-2 border-dashed border-[#0e7fa3]" />;
  if (soort === "band") return <span className="inline-block h-2.5 w-5 rounded-sm bg-[#0e7fa3]/20" />;
  if (soort === "vorige") return <span className="inline-block w-5 border-t-2 border-dotted border-slate-500" />;
  return <span className="inline-block w-5 border-t-[3px] border-hod-violet" />;
}

/**
 * De feiten over de organisatie, naast het zelfbeeld. De adviseur kan een feit hier vaststellen; dat
 * gaat voor op wat invullers opgaven.
 */
export function Feiten({ invoer, profiel, groep, onFeit }) {
  const feiten = feitenVanInvoer(invoer);
  const signalen = feitenSignalen(feiten, profiel);
  const vast = invoer?.geldend?.feiten ?? {};
  const metGroep = groep && Object.keys(groep).length > 0;
  return (
    <div>
      <h3 className="font-display text-2xl font-bold text-slate-900">Feiten vaststellen</h3>
      <p className="mb-4 mt-2 max-w-4xl text-base leading-relaxed text-slate-600">
        Controleerbare feiten, naast het zelfbeeld. Ze tellen niet mee in het niveau of de score. Onder Vastgesteld leg je vast wat jij hebt gezien; dat gaat voor op de opgave
        van de invullers.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <th className="py-3 pr-4 font-semibold">Feit</th>
              <th className="px-3 py-3 font-semibold">Antwoord</th>
              <th className="px-3 py-3 font-semibold">Opgave invullers</th>
              {metGroep && <th className="px-3 py-3 font-semibold">In de groep</th>}
              <th className="py-3 pl-3 font-semibold">Vastgesteld</th>
            </tr>
          </thead>
          <tbody>
            {feiten.map((f) => {
              const g = metGroep ? groep[f.id] : null;
              return (
                <tr key={f.id} className="border-b border-slate-100 align-top">
                  <td className="py-3.5 pr-4 text-base text-slate-800" title={f.vraag}>
                    {f.kort}
                  </td>
                  <td className="px-3 py-3.5 text-base font-semibold text-slate-900">{f.tekst ?? <span className="font-normal text-slate-400">{f.uiteenlopend ? "uiteenlopend" : "niet beantwoord"}</span>}</td>
                  <td className="px-3 py-3.5 text-slate-600">{f.verdeling.length > 0 ? f.verdeling.map((v) => `${v.tekst} (${v.aantal})`).join(", ") : ""}</td>
                  {metGroep && <td className="px-3 py-3.5 text-slate-600">{g ? `${g.verdeling[0].tekst}: ${g.verdeling[0].aantal} van de ${g.aantal}` : ""}</td>}
                  <td className="py-2.5 pl-3">
                    <select
                      value={vast[f.id] ?? ""}
                      onChange={(e) => onFeit?.(f.id, e.target.value || null)}
                      aria-label={`Vastgesteld: ${f.kort}`}
                      className="w-full min-w-[11rem] rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    >
                      <option value="">Niet vastgesteld</option>
                      {FEITEN.find((x) => x.id === f.id)
                        .opties.filter((o) => o.id !== WEET_NIET)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.tekst}
                          </option>
                        ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {signalen.length > 0 && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-800">
          <p className="font-semibold">Waar het zelfbeeld gunstiger is dan de feiten</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {signalen.map((s) => (
              <li key={s.feit}>
                {s.kort}: {s.antwoord.toLowerCase()}, terwijl {s.themaNaam} ({s.asNaam}) op niveau {s.niveau} staat.
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * @param {object} invoer        de meting zelf (invullers en het oordeel van de adviseur)
 * @param {function} [onFeit]    (feitId, antwoord) legt een feit vast zoals de adviseur het ziet
 * @param {object} profiel       de uitkomst van berekenProfiel
 * @param {string} id            de organisatie
 * @param {function} [vooraf]    wordt afgewacht voordat de vergelijking wordt opgehaald (openstaande
 *                               wijzigingen opslaan), zodat de server met de laatste antwoorden rekent
 * @param {string} [sleutel]     verandert als de kenmerken van de organisatie veranderen: dan opnieuw ophalen
 * @param {boolean} [heeftKenmerken] of sector en grootte bekend zijn
 * @param {boolean} [teltMee]    of deze organisatie meetelt in de groep van anderen
 */
export default function ScoreKaart({ invoer, profiel, id, vooraf, onFeit, sleutel = "", heeftKenmerken = true, teltMee = true }) {
  const score = useMemo(() => berekenScoreVanInvoer(invoer), [invoer]);
  const [benchmark, setBenchmark] = useState(null);
  const [fout, setFout] = useState(false);
  // Opnieuw ophalen als de score verandert: de groep blijft gelijk, de eigen positie niet.
  const stand = JSON.stringify(score.assen.map((a) => a.score));

  useEffect(() => {
    let actief = true;
    const wacht = setTimeout(async () => {
      try {
        if (vooraf) await vooraf();
        const res = await fetch(`/api/clients/${id}/vergelijking`, { cache: "no-store" });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        if (actief) {
          setBenchmark(body.benchmark);
          setFout(false);
        }
      } catch {
        if (actief) setFout(true);
      }
    }, 600);
    return () => {
      actief = false;
      clearTimeout(wacht);
    };
    // `vooraf` is elke keer een nieuwe functie en hoort daarom niet in de lijst.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, stand, sleutel]);

  const metGroep = Boolean(benchmark?.beschikbaar);
  const groepVan = (asId) => (metGroep ? (benchmark.perAs[asId] ?? null) : null);
  const radarAssen = score.assen.map((a) => {
    const g = groepVan(a.id);
    return { naam: a.naam, score: a.score, ...(g ? { mediaan: g.mediaan, q1: g.q1, q3: g.q3 } : {}) };
  });
  const svg = radarSvg(
    { assen: radarAssen, titel: `Radardiagram van de score per onderdeel, van 0 tot 100${metGroep ? ", met de vergelijkingsgroep" : ""}` },
    { kleuren: RADAR_KLEUREN.scherm, lettertype: "inherit" }
  );
  const legenda = radarLegenda({ assen: radarAssen });
  const aandacht = aandachtspunten(score, benchmark).slice(0, 3);
  const achter = metGroep ? aandacht.filter((a) => a.verschil !== null && a.verschil < 0) : [];

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-card p-4 shadow-sm sm:p-6">
      <h2 className="mb-1 text-sm font-semibold text-slate-800">Score en vergelijking</h2>
      <p className="mb-4 text-xs leading-relaxed text-slate-500">
        Hoe ver elk onderdeel onderweg is, van 0 tot 100: ja telt 2 punten, deels 1, nee 0. Het niveau hierboven zegt wat er helemaal staat; de score telt ook mee wat
        deels is bereikt.
        {score.aantalInvullers > 1 && ` De score is het gemiddelde van ${score.aantalInvullers} invullers; voor het niveau telt het strengste antwoord.`}
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        <Tegel label="Totaalscore" waarde={score.totaal} groep={metGroep ? benchmark.totaal : null} uitleg={score.volledig ? "Het gemiddelde van de acht onderdelen." : "Over de gemeten onderdelen."} />
        <Tegel label="Doen" waarde={score.doen} groep={metGroep ? benchmark.doen : null} uitleg="Wat de organisatie kan." />
        <Tegel label="Borgen" waarde={score.borgen} groep={metGroep ? benchmark.borgen : null} uitleg="Wat is vastgelegd: eigenaar, afspraken, middelen." />
      </div>

      <div className="mx-auto mt-4 max-w-2xl" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="mt-1 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-slate-500">
        {legenda.map((l) => (
          <span key={l.id} className="flex items-center gap-2">
            <Teken soort={l.id} />
            {l.tekst}
          </span>
        ))}
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[30rem] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-3 font-semibold">Onderdeel</th>
              <th className="px-2 py-2 text-right font-semibold">Score</th>
              <th className="px-2 py-2 text-right font-semibold">Doen</th>
              <th className="px-2 py-2 text-right font-semibold">Borgen</th>
              {metGroep && <th className="px-2 py-2 text-right font-semibold">Groep</th>}
              {metGroep && <th className="py-3 pl-3 font-semibold">Positie</th>}
            </tr>
          </thead>
          <tbody>
            {score.assen.map((a) => {
              const g = groepVan(a.id);
              return (
                <tr key={a.id} className="border-b border-slate-100">
                  <td className="py-2 pr-3 text-slate-700">{a.naam}</td>
                  <td className="px-2 py-2 text-right font-semibold text-slate-900">{a.score ?? <span className="font-normal text-slate-400">niet gemeten</span>}</td>
                  <td className="px-2 py-2 text-right text-slate-600">{a.doen ?? ""}</td>
                  <td className="px-2 py-2 text-right text-slate-600">{a.borgen ?? ""}</td>
                  {metGroep && <td className="px-2 py-2 text-right text-slate-600">{g?.mediaan ?? ""}</td>}
                  {metGroep && <td className={`py-2 pl-2 ${g?.positie ? POSITIE_KLEUR[g.positie] : ""}`}>{g?.positie ? POSITIE_TEKST[g.positie] : ""}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {metGroep ? (
        <div className="mt-4 space-y-2 text-xs leading-relaxed text-slate-600">
          <p>
            Vergeleken met {benchmark.groep.aantal} andere organisaties ({benchmark.groep.soort === "alle" ? "alle sectoren en groottes" : benchmark.groep.label}). Groep is
            de score van de middelste organisatie.
            {benchmark.groep.getoetst < benchmark.groep.aantal &&
              ` ${benchmark.groep.getoetst === 0 ? "Alle scores in de groep" : `${benchmark.groep.aantal - benchmark.groep.getoetst} van de ${benchmark.groep.aantal} scores`} zijn een zelfbeoordeling; die valt doorgaans gunstiger uit dan een getoetste meting.`}
          </p>
          {achter.length > 0 ? (
            <div>
              <p className="font-semibold text-slate-800">Waar de afstand tot de groep het grootst is</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {achter.map((a) => (
                  <li key={a.id}>
                    {a.naam}: {a.score}, tegenover {a.mediaan} in de groep ({Math.abs(a.verschil)} {Math.abs(a.verschil) === 1 ? "punt" : "punten"} lager)
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p>Op geen enkel onderdeel scoort deze organisatie lager dan de middelste organisatie van de groep.</p>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-1 text-xs leading-relaxed text-slate-500">
          {aandacht.length > 0 && (
            <p>
              Laagste scores: {aandacht.map((a) => `${a.naam} (${a.score})`).join(", ")}.
            </p>
          )}
          <p>
            {fout
              ? "De vergelijking met andere organisaties kon niet worden geladen."
              : benchmark
                ? `Nog geen vergelijkingsgroep: er zijn ${benchmark.aantal} andere organisaties met een volledige scan, en er zijn er minstens ${benchmark.nodig} nodig.`
                : `De vergelijking met andere organisaties wordt geladen. Een groep telt vanaf ${MIN_GROEP} organisaties.`}
          </p>
        </div>
      )}

      <Feiten invoer={invoer} profiel={profiel} groep={metGroep ? benchmark.feiten : null} onFeit={onFeit} />

      {!score.volledig && <p className="mt-2 text-xs text-amber-700">Nog niet alle onderdelen zijn gemeten. Deze organisatie telt pas mee in de vergelijking als dat wel zo is.</p>}
      {score.volledig && !teltMee && <p className="mt-2 text-xs text-amber-700">Deze organisatie telt niet mee in de groep van andere organisaties (zie Kenmerken).</p>}
      {teltMee && !heeftKenmerken && (
        <p className="mt-2 text-xs text-amber-700">De sector of de grootte is nog niet ingevuld (zie Kenmerken). Zonder wordt deze organisatie met alle organisaties vergeleken.</p>
      )}
    </div>
  );
}
