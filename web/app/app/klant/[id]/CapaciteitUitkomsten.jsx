"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { calculateCapaciteitBestemming } from "../../../../../src/calculate.js";
import { calculateCompetentieAgenda, agendaRijen, agendaCellen, agendaRestZin, agendaLaagZin, AGENDA_INTRO } from "../../../../../src/competencyAgenda.js";
import { calculateCapaciteitHerkomst, herkomstRijen, herkomstZin, herkomstCellen, HERKOMST_KOLOMMEN } from "../../../../../src/taakprofiel.js";
import { isHandmatig, waardetypeHerkomst, rollenDieBevestigingVragen } from "../../../../../src/waardetype.js";
import { WAARDETYPES, getWaardetype } from "../../../../../src/config.js";
import { nl, euroKort, fteBereik, urenRond } from "../../../../../src/formatNl.js";
import { isGoedgekeurd } from "../../../../../src/aanbevelingen.js";
import { kernpunten } from "../../../../../src/samenvatting.js";
import Organogram from "./Organogram";
import { BESTEMMING_STIJL } from "./bestemmingStijl";
import { RealisatieKort } from "./Maturiteit";
import Aanbevelingen from "./Aanbevelingen";
import DownloadKnop from "@/components/DownloadKnop";

// De uitkomsten van de capaciteitsanalyse als een rapport dat je doorbladert: eerst het antwoord, dan
// stap voor stap dieper. Dezelfde cijfers en dezelfde bediening als voorheen; alleen de vorm is anders.
// Eén boodschap per scherm, een kop die de conclusie zegt, en grote blokken om op door te klikken.

const TEKST = "max-w-4xl text-[17px] leading-relaxed text-slate-700";
const VLAK = "kaart px-5 py-6 sm:px-8 sm:py-7";
const TITEL = "mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-indigo-800 [text-wrap:balance] sm:text-4xl";
const TUSSENKOP = "font-display text-2xl font-bold leading-tight text-indigo-800";
const BLOK = "kaart group flex min-w-0 flex-col px-5 py-6 text-left transition-all hover:border-indigo-400 hover:shadow-kaart-hoog sm:px-7";
const KNOP = "inline-flex items-center gap-2 rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:border-indigo-700 hover:bg-indigo-700 sm:px-4 sm:py-2.5";
const STIL = "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-40 sm:px-4 sm:py-2.5";

const UITLEG = {
  kostenreductie: "De uren verdwijnen uit de kosten.",
  capaciteitsgroei: "Meer werk met hetzelfde team.",
  kwaliteitsverbetering: "Tijd voor beter werk.",
};

const TRAINBAARHEID = {
  hoog: "bg-emerald-50 text-emerald-800 border-emerald-200",
  midden: "bg-blue-50 text-blue-800 border-blue-200",
  laag: "bg-orange-50 text-orange-800 border-orange-200",
};

const sleutelVan = (r) => r.roleId ?? r.rolnaam;
const naamVan = (r) => r.roleLabel ?? r.rolnaam;
const afdelingVan = (r) => r.afdeling || "Geen afdeling";
const procent = (deel) => `${nl(deel * 100, 0)}%`;

/** De kop van een hoofdstuk: een klein label, de conclusie als kop, en een zin toelichting. */
function Kop({ label, titel, children }) {
  return (
    <header className="mb-8">
      <p className="etiket">{label}</p>
      <h2 className={TITEL}>{titel}</h2>
      {children && <div className={`mt-3 ${TEKST}`}>{children}</div>}
    </header>
  );
}

/** Honderd vakjes: hoeveel van het werk automatiseerbaar is, realistisch en ambitieus. */
function Honderd({ van, tot }) {
  const a = Math.round(Math.max(0, Math.min(1, van)) * 100);
  const b = Math.max(a, Math.round(Math.max(0, Math.min(1, tot)) * 100));
  return (
    <div className="w-full max-w-[17rem]">
      <div className="grid grid-cols-10 gap-1" role="img" aria-label={`Van elke honderd uur zijn er ${a} tot ${b} automatiseerbaar`}>
        {Array.from({ length: 100 }, (_, i) => (
          <span key={i} className={`aspect-square rounded-[3px] ${i < a ? "bg-indigo-600" : i < b ? "bg-indigo-300" : "bg-white"}`} />
        ))}
      </div>
      <p className="mt-4 font-display text-3xl font-bold leading-none text-indigo-800">
        {a === b ? `${a}%` : `${a}–${b}%`}
      </p>
      <p className="mt-1.5 text-base font-semibold text-slate-800">automatiseerbaar</p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-indigo-600" /> realistisch
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-indigo-300" /> ambitieus
        </span>
      </p>
    </div>
  );
}

/** Een balk met twee lagen: wat er realistisch vrijkomt en wat er ambitieus bij komt. */
function Balk({ deel, tot = 0, hoog = false }) {
  const w = (x) => `${Math.max(0, Math.min(1, x)) * 100}%`;
  return (
    <div className={`relative w-full overflow-hidden rounded-full bg-slate-100 ${hoog ? "h-4" : "h-3"}`}>
      <div className="absolute inset-y-0 left-0 rounded-full bg-indigo-300" style={{ width: w(Math.max(tot, deel)) }} />
      <div className="absolute inset-y-0 left-0 rounded-full bg-indigo-600" style={{ width: w(deel) }} />
    </div>
  );
}

/** De bestemming van een functie als leesbaar label, met wat er nog over te zeggen valt. */
function BestemmingLabel({ rol, bevestiging }) {
  const w = getWaardetype(rol.waardetype);
  if (!w) return <span className="text-base text-slate-400">Bestemming nog niet bepaald</span>;
  const stijl = BESTEMMING_STIJL[w.id] ?? BESTEMMING_STIJL.onbepaald;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-slate-700" title={rol.waardetypeToelichting || undefined}>
      <span className={`h-3 w-3 shrink-0 rounded-full ${stijl.balk}`} />
      <span className="font-semibold">{w.label}</span>
      {isHandmatig(rol) && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800">handmatig bepaald</span>}
      {bevestiging?.bevestigd === false && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800" title={`Deze functie draagt ${Math.round(bevestiging.aandeel * 100)}% van de vrijgekomen capaciteit`}>
          nog bevestigen
        </span>
      )}
    </span>
  );
}

/** Rollen die niet in de totalen zitten. Staat boven de cijfers: wie ze leest moet weten dat ze niet compleet zijn. */
function Meldingen({ results }) {
  const mist = results.missingProfiles ?? [];
  const mislukt = results.mislukteRollen ?? [];
  if (mist.length === 0 && mislukt.length === 0) return null;
  return (
    <div className="mb-6 space-y-3">
      {mist.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-5 py-4">
          <p className="text-base font-semibold text-amber-900">Niet meegenomen in de totalen: geen functieprofiel aangeleverd</p>
          <p className="mt-1 text-base text-amber-800">{mist.join(", ")}</p>
        </div>
      )}
      {mislukt.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4">
          <p className="text-base font-semibold text-red-900">
            Niet meegenomen in de totalen: {mislukt.length} {mislukt.length === 1 ? "rol is" : "rollen zijn"} niet geanalyseerd
          </p>
          <p className="mt-1 text-base text-red-800">
            De overige rollen zijn wél volledig. Draai de analyse opnieuw om deze rollen alsnog mee te nemen; eerder geslaagde rollen blijven behouden.
          </p>
          <ul className="mt-2 space-y-1">
            {mislukt.map((r) => (
              <li key={r.roleId ?? r.roleLabel} className="text-base text-red-800">
                <span className="font-semibold">{r.roleLabel}</span>: {r.fout}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Een genummerde rij in een ranglijst, met een balk voor het deel van de eigen tijd dat vrijkomt. */
function RangRij({ nr, punt, onClick }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="group flex w-full min-w-0 items-start gap-4 rounded-lg px-2 py-3 text-left transition-colors hover:bg-indigo-50">
        <span className="cijfer">{nr}</span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="min-w-0 break-words text-lg font-semibold text-slate-900 [hyphens:auto] group-hover:text-indigo-700">{punt.naam}</span>
            <span className="font-display text-xl font-bold text-indigo-700">{nl(punt.fteVrij, punt.fteVrij >= 10 ? 0 : 1)} FTE</span>
          </span>
          <span className="mt-2 block">
            <Balk deel={punt.deelVanEigenTijd} />
          </span>
          <span className="mt-1.5 block text-sm text-slate-600">{procent(punt.deelVanEigenTijd)} van de eigen tijd</span>
        </span>
      </button>
    </li>
  );
}

/** Hoofdstuk 1: het antwoord eerst. */
function InHetKort({ results, kern, onOpenScan, naarAfdeling, naarRol, naarTab, heeftAanbevelingen }) {
  const real = results.organisatieTotaal.realistisch;
  const ambi = results.organisatieTotaal.agressief;
  const uren = urenRond(real.totaalVrijgekomenUrenPerWeek ?? real.totaalFteWeg * 36);
  const rolBijNaam = (naam) => results.rollen.find((r) => naamVan(r) === naam);

  return (
    <div>
      <Meldingen results={results} />

      <div className="grid grid-cols-1 items-center gap-8 rounded-2xl bg-indigo-100 px-6 py-8 sm:px-10 sm:py-10 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-12">
        <div className="min-w-0">
          <p className="etiket">Capaciteit die vrijkomt</p>
          <p className="mt-3 font-display text-5xl font-bold leading-none tracking-tight text-indigo-800 sm:text-7xl">{fteBereik(real.totaalFteWeg, ambi.totaalFteWeg)}</p>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-800 sm:text-xl">
            Dat is circa <span className="font-semibold">{uren} uur per week</span> in het realistische scenario. Het bereik loopt van realistisch tot ambitieus.
          </p>
        </div>
        <Honderd van={real.reductiePercentageOrganisatie} tot={ambi.reductiePercentageOrganisatie} />
      </div>

      <p className="mt-5 border-l-4 border-indigo-300 pl-4 text-[17px] leading-relaxed text-slate-700">
        <span className="font-semibold text-slate-900">Richtinggevend, geen voorspelling.</span> Dit is een vertrekpunt voor gesprek: de basis voor het vervolgtraject, niet het eindoordeel.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className={VLAK}>
          <p className="etiket">FTE totaal</p>
          <p className="mt-3 font-display text-5xl font-bold leading-none text-indigo-700">{real.totaalFteHuidig}</p>
          <p className="mt-3 text-[17px] text-slate-600">{results.rollen.length} rollen</p>
        </div>
        <div className={VLAK}>
          <p className="etiket">Waarde van die tijd</p>
          <p className="mt-3 font-display text-5xl font-bold leading-none text-indigo-700">
            {euroKort(real.totaalKostenBesparingPerJaar)}–{euroKort(ambi.totaalKostenBesparingPerJaar)}
          </p>
          <p className="mt-3 text-[17px] text-slate-600">per jaar, realistisch – ambitieus</p>
          <p className="mt-2 text-base text-slate-500">Alleen een besparing als de uren uit de kosten verdwijnen.</p>
        </div>
      </div>

      {kern.functies.length > 0 && (
        <section className="mt-12">
          <p className="etiket">Om te onthouden</p>
          <h3 className={`mt-2 ${TUSSENKOP}`}>Waar de meeste tijd vrijkomt, en of het haalbaar is</h3>
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {kern.afdelingen.length > 0 && (
              <div className={`${VLAK} min-w-0`}>
                <p className="text-lg font-semibold text-slate-900">Afdelingen</p>
                <ol className="mt-3 space-y-1">
                  {kern.afdelingen.map((p, i) => (
                    <RangRij key={p.naam} nr={i + 1} punt={p} onClick={() => naarAfdeling(p.naam)} />
                  ))}
                </ol>
              </div>
            )}
            <div className={`${VLAK} min-w-0`}>
              <p className="text-lg font-semibold text-slate-900">Grootste functies</p>
              <ol className="mt-3 space-y-1">
                {kern.functies.map((p, i) => (
                  <RangRij key={p.naam} nr={i + 1} punt={p} onClick={() => { const r = rolBijNaam(p.naam); if (r) naarRol(r); }} />
                ))}
              </ol>
            </div>
            <div className={`${VLAK} min-w-0 border-l-4 border-l-hod-cyan`}>
              <p className="text-lg font-semibold text-slate-900">Haalbaarheid</p>
              <div className="mt-3 [&_button]:font-semibold [&_p]:text-[17px]! [&_p]:leading-relaxed!">
                <RealisatieKort results={results} onOpen={onOpenScan} />
              </div>
            </div>
          </div>
        </section>
      )}

      {heeftAanbevelingen && !isGoedgekeurd(results.aanbevelingen) && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 px-5 py-4">
          <p className="min-w-0 flex-1 text-base leading-relaxed text-amber-900">
            De bevindingen en aanbevelingen zijn nog een concept en staan daarom niet in het rapport. Keur ze goed om ze mee te nemen.
          </p>
          <button type="button" onClick={() => naarTab("nu")} className={STIL}>
            Naar de aanbevelingen →
          </button>
        </div>
      )}
    </div>
  );
}

/** Eén afdeling als blok: wat er vrijkomt, en door naar de functies. */
function AfdelingBlok({ s, onClick }) {
  const r = s.scenarios.realistisch;
  const a = s.scenarios.agressief;
  return (
    <button type="button" onClick={onClick} className={BLOK}>
      <span className="break-words font-display text-2xl font-bold leading-tight text-slate-900 [hyphens:auto] group-hover:text-indigo-700">{s.afdeling}</span>
      <span className="mt-1 text-base text-slate-600">
        {s.aantalRollen} {s.aantalRollen === 1 ? "functie" : "functies"} · {nl(r.totaalFteHuidig, 1)} FTE
      </span>
      <span className="mt-6 flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-5xl font-bold leading-none text-indigo-700">{nl(r.totaalFteWeg, 1)}</span>
        <span className="text-lg font-semibold text-slate-800">FTE komt vrij</span>
      </span>
      <span className="mt-4 block w-full">
        <Balk deel={r.totaalFteHuidig > 0 ? r.totaalFteWeg / r.totaalFteHuidig : 0} tot={r.totaalFteHuidig > 0 ? a.totaalFteWeg / r.totaalFteHuidig : 0} hoog />
      </span>
      <span className="mt-5 grid w-full grid-cols-2 gap-4 border-t border-slate-200 pt-4">
        <span className="min-w-0">
          <span className="block text-sm text-slate-500">Ambitieus</span>
          <span className="block text-lg font-semibold text-slate-900">{nl(a.totaalFteWeg, 1)} FTE</span>
        </span>
        <span className="min-w-0">
          <span className="block text-sm text-slate-500">Waarde per jaar</span>
          <span className="block text-lg font-semibold text-slate-900">
            {euroKort(r.totaalKostenBesparingPerJaar)}–{euroKort(a.totaalKostenBesparingPerJaar)}
          </span>
        </span>
      </span>
      <span className="mt-5 text-base font-semibold text-indigo-700">Bekijk de functies →</span>
    </button>
  );
}

/** Eén functie als blok: wat er vrijkomt, waar het heen gaat, en door naar de taken. */
function FunctieBlok({ rol, bevestiging, metAfdeling, onClick }) {
  const r = rol.scenarios.realistisch;
  const a = rol.scenarios.agressief;
  return (
    <button type="button" onClick={onClick} className={BLOK}>
      <span className="break-words font-display text-xl font-bold leading-tight text-slate-900 [hyphens:auto] group-hover:text-indigo-700">{naamVan(rol)}</span>
      <span className="mt-1 text-base text-slate-600">
        {rol.fte} FTE{metAfdeling && rol.afdeling ? ` · ${rol.afdeling}` : ""}
      </span>
      <span className="mt-5 flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-4xl font-bold leading-none text-indigo-700">{nl(r.fteWeg, 1)}</span>
        <span className="text-lg font-semibold text-slate-800">FTE komt vrij</span>
        <span className="text-base text-slate-500">· {Math.round(r.automatiseerbareUrenPerWeek)} uur per week</span>
      </span>
      <span className="mt-4 block w-full">
        <Balk deel={rol.fte > 0 ? r.fteWeg / rol.fte : 0} tot={rol.fte > 0 ? a.fteWeg / rol.fte : 0} />
      </span>
      <span className="mt-5 block w-full border-t border-slate-200 pt-4">
        <BestemmingLabel rol={rol} bevestiging={bevestiging} />
      </span>
      <span className="mt-3 block text-base text-slate-600">
        Waarde per jaar: <span className="font-semibold text-slate-900">{euroKort(r.kostenBesparingPerJaar)}</span> – {euroKort(a.kostenBesparingPerJaar)}
      </span>
      <span className="mt-5 text-base font-semibold text-indigo-700">Bekijk de taken →</span>
    </button>
  );
}

/** Hoofdstuk 2: van de organisatie naar de afdeling naar de functie. */
function WaarHetVrijkomt({ results, kern, afdelingen, afd, rol, weergave, setWeergave, kies, bevestigingVan, rolDetail }) {
  const heeftAfdelingen = afdelingen.length > 0;
  const niveau = rol ? "functie" : afd || !heeftAfdelingen ? "afdeling" : "organisatie";
  const alle = afd === "*" || !heeftAfdelingen;
  const functies = useMemo(
    () => results.rollen.filter((r) => alle || afdelingVan(r) === afd).sort((x, y) => y.scenarios.realistisch.fteWeg - x.scenarios.realistisch.fteWeg),
    [results.rollen, afd, alle]
  );
  const gekozenAfd = afdelingen.find((s) => s.afdeling === afd) ?? null;
  const plek = rol ? functies.findIndex((r) => sleutelVan(r) === sleutelVan(rol)) : -1;

  const kruimel = (
    <nav aria-label="Waar u bent" className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-base">
      {niveau === "organisatie" && !heeftAfdelingen ? null : (
        <>
          {heeftAfdelingen && (
            <button type="button" onClick={() => kies(null, null)} className={niveau === "organisatie" ? "font-semibold text-slate-900" : "font-semibold text-indigo-700 hover:underline"}>
              Organisatie
            </button>
          )}
          {niveau !== "organisatie" && (
            <>
              {heeftAfdelingen && <span className="text-slate-400">›</span>}
              <button type="button" onClick={() => kies(afd, null)} className={niveau === "afdeling" ? "font-semibold text-slate-900" : "font-semibold text-indigo-700 hover:underline"}>
                {alle ? "Alle functies" : afd}
              </button>
            </>
          )}
          {rol && (
            <>
              <span className="text-slate-400">›</span>
              <span className="min-w-0 break-words font-semibold text-slate-900">{naamVan(rol)}</span>
            </>
          )}
        </>
      )}
    </nav>
  );

  if (niveau === "functie") {
    const r = rol.scenarios.realistisch;
    return (
      <div>
        {kruimel}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="etiket">Functie{rol.afdeling ? ` · ${rol.afdeling}` : ""}</p>
            <h2 className={TITEL}>
              {naamVan(rol)}: {nl(r.fteWeg, 1)} van de {rol.fte} FTE komt vrij
            </h2>
          </div>
          {functies.length > 1 && plek >= 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={() => kies(afd, functies[plek - 1])} disabled={plek === 0} className={STIL} aria-label="Vorige functie">
                ←
              </button>
              <span className="text-sm text-slate-500">
                {plek + 1} van {functies.length}
              </span>
              <button type="button" onClick={() => kies(afd, functies[plek + 1])} disabled={plek >= functies.length - 1} className={STIL} aria-label="Volgende functie">
                →
              </button>
            </div>
          )}
        </header>
        <div className="ruim">{rolDetail(rol)}</div>
      </div>
    );
  }

  if (niveau === "afdeling") {
    const titel = gekozenAfd
      ? `${gekozenAfd.afdeling}: ${nl(gekozenAfd.scenarios.realistisch.totaalFteWeg, 1)} van de ${nl(gekozenAfd.scenarios.realistisch.totaalFteHuidig, 1)} FTE komt vrij`
      : kern.functies[0]
        ? `De meeste tijd komt vrij bij ${kern.functies[0].naam}`
        : "Alle functies";
    return (
      <div>
        {kruimel}
        <Kop label={gekozenAfd ? "Afdeling" : "Alle functies"} titel={titel}>
          <p>
            {functies.length} {functies.length === 1 ? "functie" : "functies"}, de grootste eerst. Kies een functie om de taken te zien, de bestemming te bevestigen of de verdeling bij te stellen.
          </p>
        </Kop>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {functies.map((f) => (
            <FunctieBlok key={sleutelVan(f)} rol={f} bevestiging={bevestigingVan(f)} metAfdeling={alle} onClick={() => kies(afd, f)} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <Kop label="Waar het vrijkomt" titel={kern.afdelingen[0] ? `De meeste tijd komt vrij bij ${kern.afdelingen[0].naam}` : "Per afdeling"}>
        <p>Elke afdeling is een blok. Kies er een om de functies te zien, en daarna een functie om de taken te zien.</p>
      </Kop>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-card p-1 shadow-kaart" role="group" aria-label="Weergave">
          {[
            ["blokken", "Afdelingen"],
            ["organogram", "Organogram"],
          ].map(([w, label]) => (
            <button key={w} type="button" onClick={() => setWeergave(w)} aria-pressed={weergave === w} className={`rounded-md px-4 py-2 text-base font-semibold transition-colors ${weergave === w ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"}`}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => kies("*", null)} className={STIL}>
          Alle {results.rollen.length} functies →
        </button>
      </div>

      {weergave === "organogram" ? (
        <div className={`${VLAK} min-w-0`}>
          <h3 className={`mb-4 ${TUSSENKOP}`}>Organogram: waar de capaciteit vrijkomt</h3>
          {/* Het organogram heeft vaste maten per vakje. Daarom wordt het als geheel vergroot in plaats van
              alleen de letters: zo blijft elke naam binnen zijn vakje. */}
          <div className="[zoom:1.1] lg:[zoom:1.3]">
            <Organogram rollen={results.rollen} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {afdelingen.map((s) => (
            <AfdelingBlok key={s.afdeling} s={s} onClick={() => kies(s.afdeling, null)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Hoofdstuk 3: de drie bestemmingen als blokken naar verhouding. */
function WaarHetHeenGaat({ results, rijen, naarRol }) {
  const herkomst = useMemo(() => waardetypeHerkomst(results.rollen), [results.rollen]);
  const bevestiging = useMemo(() => rollenDieBevestigingVragen(results.rollen), [results.rollen]);
  const grootste = rijen.find((b) => b.rollen > 0 && getWaardetype(b.waardetype));
  const rollenVan = (waardetype) => results.rollen.filter((r) => (r.waardetype || "onbepaald") === waardetype);
  const rolBijId = (roleId) => results.rollen.find((r) => sleutelVan(r) === roleId);

  return (
    <div>
      <Kop label="Waar het heen gaat" titel={grootste ? `De meeste vrijgekomen tijd is ingeschat op ${getWaardetype(grootste.waardetype).label.toLowerCase()}` : "Waar gaat die capaciteit heen?"}>
        <p>
          Drie opties om de vrijgekomen tijd in te zetten. Per functie is ingeschat welke optie het meest voor de hand ligt; dat is een vertrekpunt voor het gesprek, geen voorschrift. De keuze is
          aan de organisatie.
        </p>
      </Kop>

      {/* De verdeling in één beeld: de breedte van elk vlak is het aandeel in de vrijgekomen capaciteit. */}
      <div className="flex h-16 w-full overflow-hidden rounded-lg" role="img" aria-label="Verdeling van de vrijgekomen capaciteit over de bestemmingen">
        {rijen
          .filter((b) => b.rollen > 0 && b.aandeel > 0)
          .map((b) => {
            const stijl = BESTEMMING_STIJL[b.waardetype] ?? BESTEMMING_STIJL.onbepaald;
            const donker = b.waardetype === "capaciteitsgroei" || b.waardetype === "kostenreductie";
            return (
              <div key={b.waardetype} className={`flex min-w-0 items-center justify-center border-r-2 border-white last:border-r-0 ${stijl.balk}`} style={{ width: `${Math.max(b.aandeel * 100, 1.5)}%` }}>
                {b.aandeel >= 0.08 && <span className={`font-display text-xl font-bold ${donker ? "text-white" : "text-hod-ink"}`}>{procent(b.aandeel)}</span>}
              </div>
            );
          })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {rijen.map((b) => {
          const type = getWaardetype(b.waardetype);
          const stijl = BESTEMMING_STIJL[b.waardetype] ?? BESTEMMING_STIJL.onbepaald;
          const gebruikt = b.rollen > 0;
          const functies = gebruikt ? rollenVan(b.waardetype) : [];
          return (
            <section key={b.waardetype} className={`kaart min-w-0 overflow-hidden ${gebruikt ? "" : "opacity-60"}`}>
              <div className={`h-2 ${stijl.balk}`} />
              <div className="px-5 py-6 sm:px-7">
                <h3 className="font-display text-2xl font-bold leading-tight text-slate-900">{type ? type.label : "Nog niet bepaald"}</h3>
                {UITLEG[b.waardetype] && <p className="mt-1 text-[17px] text-slate-600">{UITLEG[b.waardetype]}</p>}
                {gebruikt ? (
                  <>
                    <p className="mt-6 flex flex-wrap items-baseline gap-x-2">
                      <span className="font-display text-5xl font-bold leading-none text-indigo-700">{nl(b.fte, 1)}</span>
                      <span className="text-lg font-semibold text-slate-800">FTE</span>
                    </p>
                    <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
                      <div className="min-w-0">
                        <dt className="text-sm text-slate-500">Uur per week</dt>
                        <dd className="text-lg font-semibold text-slate-900">{Math.round(b.urenPerWeek)}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-sm text-slate-500">Waarde per jaar</dt>
                        <dd className="text-lg font-semibold text-slate-900">{euroKort(b.waardePerJaar)}</dd>
                      </div>
                    </dl>
                    <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-slate-500">
                      {b.rollen} {b.rollen === 1 ? "functie" : "functies"}
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {functies.map((r) => (
                        <li key={sleutelVan(r)} className="min-w-0">
                          <button type="button" onClick={() => naarRol(r)} className="max-w-full break-words rounded-full border border-slate-200 bg-card px-3 py-1.5 text-left text-base text-slate-800 transition-colors [hyphens:auto] hover:border-indigo-500 hover:text-indigo-700">
                            {naamVan(r)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-6 text-[17px] text-slate-500">geen functies</p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <p className={`mt-6 ${TEKST}`}>
        De bedragen zijn de waarde van de vrijgekomen uren tegen de kosten per uur. Het is alleen een besparing als die uren daadwerkelijk uit de kosten verdwijnen; bij groei of kwaliteit is het
        extra output of beter werk.
      </p>

      {/* Welke rollen nog bevestigd moeten worden: de kleinste groep die samen de helft van de capaciteit
          draagt. Bij die rollen keert één afwijkende inschatting de verdeling om. */}
      {bevestiging.rollen.length > 0 &&
        (bevestiging.alleBevestigd ? (
          <p className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-4 text-[17px] leading-relaxed text-emerald-900">
            De {bevestiging.rollen.length === 1 ? "rol die" : `${bevestiging.rollen.length} rollen die`} samen de helft van de capaciteit {bevestiging.rollen.length === 1 ? "draagt is" : "dragen zijn"}{" "}
            bevestigd.
          </p>
        ) : (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-5 py-5">
            <p className="font-display text-xl font-bold text-amber-900">Nog te bevestigen: samen {Math.round(bevestiging.onbevestigdAandeel * 100)}% van de vrijgekomen capaciteit</p>
            <p className="mt-2 max-w-4xl text-[17px] leading-relaxed text-amber-900">
              Eén afwijkende inschatting bij zulke rollen verschuift deze verdeling merkbaar. Open de rol en kies Bevestigen of Bijsturen.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {bevestiging.rollen
                .filter((r) => !r.bevestigd)
                .map((r) => {
                  const rol = rolBijId(r.roleId);
                  return (
                    <li key={r.roleId ?? r.roleLabel} className="min-w-0">
                      <button type="button" onClick={() => rol && naarRol(rol)} className="max-w-full break-words rounded-full border border-amber-300 bg-white px-4 py-2 text-left text-base font-semibold text-amber-900 transition-colors hover:bg-amber-100">
                        {r.roleLabel} ({Math.round(r.aandeel * 100)}%) →
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}

      {herkomst.handmatig > 0 && (
        <p className={`mt-5 ${TEKST}`}>
          Voor {herkomst.handmatig} van de {herkomst.totaal} {herkomst.totaal === 1 ? "rol" : "rollen"} is de bestemming handmatig bepaald
          {herkomst.afwijkend > 0 ? `; ${herkomst.afwijkend} daarvan wijkt af van de inschatting van Claude` : ""}.
        </p>
      )}
    </div>
  );
}

/** Hoofdstuk 4: de competenties die de hele organisatie raken. */
function WatHetVraagt({ agenda }) {
  const [alles, setAlles] = useState(false);
  const breed = agenda.competenties.filter((c) => c.aantalRollen > 1);
  const { rijen, rest } = agendaRijen(agenda, alles ? agenda.competenties.length : 5);
  const mogelijkRest = agendaRijen(agenda, 5).rest > 0;
  const laagZin = agendaLaagZin(agenda);
  const laag = agenda.competenties.filter((c) => c.trainbaarheid === "laag").length;

  const tegel = (label, waarde, sub) => (
    <div className={`${VLAK} min-w-0`}>
      <p className="etiket">{label}</p>
      <p className="mt-3 font-display text-5xl font-bold leading-none text-indigo-700">{waarde}</p>
      <p className="mt-3 text-[17px] text-slate-600">{sub}</p>
    </div>
  );

  return (
    <div>
      <Kop label="Wat het vraagt" titel={`${agenda.competenties.length} competenties zijn nieuw nodig, waarvan ${breed.length} in meerdere functies`}>
        <p>{AGENDA_INTRO}</p>
      </Kop>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {tegel("Competenties nieuw nodig", agenda.competenties.length, "over alle functies")}
        {tegel("Raakt meerdere functies", breed.length, breed.length > 0 ? "kandidaat voor één programma" : "allemaal functiespecifiek")}
        {tegel(
          "Niet met training op te lossen",
          agenda.aandeelNietTrainbaar === null ? "—" : `${Math.round(agenda.aandeelNietTrainbaar * 100)}%`,
          `${laag} van de ${agenda.competenties.length} competenties`
        )}
      </div>

      <h3 className={`mt-12 ${TUSSENKOP}`}>Welke competenties raken de hele organisatie?</h3>
      <p className="mt-2 text-base text-slate-500">Klik op een competentie om te zien in welke functies die nodig is.</p>
      <ul className="mt-5 space-y-3">
        {rijen.map((c) => {
          const [naam, nodigIn, trainbaar] = agendaCellen(c, agenda.aantalRollenTotaal);
          return (
            <li key={c.naam}>
              <details className="kaart group min-w-0 open:shadow-kaart-hoog">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 sm:px-7 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1 basis-56 break-words text-lg font-semibold text-slate-900 [hyphens:auto]">{naam}</span>
                  <span className="flex w-44 shrink-0 flex-col gap-1.5">
                    <span className="text-base text-slate-700">{nodigIn}</span>
                    <Balk deel={agenda.aantalRollenTotaal > 0 ? c.aantalRollen / agenda.aantalRollenTotaal : 0} />
                  </span>
                  <span className={`shrink-0 rounded-full border px-3 py-1 text-sm font-semibold ${TRAINBAARHEID[c.trainbaarheid] ?? "border-slate-200 bg-slate-50 text-slate-600"}`}>{trainbaar}</span>
                  <span className="shrink-0 text-xl text-indigo-600 transition-transform group-open:rotate-90" aria-hidden="true">
                    ›
                  </span>
                </summary>
                <div className="border-t border-slate-200 px-5 py-4 sm:px-7">
                  <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">Nodig in</p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {c.rollen.map((r) => (
                      <li key={r} className="rounded-full bg-indigo-50 px-3 py-1.5 text-base text-slate-800">
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      {rest > 0 && <p className="mt-4 text-[17px] text-slate-600">{agendaRestZin(rest)}</p>}
      {mogelijkRest && (
        <button type="button" onClick={() => setAlles((a) => !a)} className={`mt-4 ${STIL}`}>
          {alles ? "Alleen de breedste vijf tonen" : `Toon alle ${agenda.competenties.length} competenties`}
        </button>
      )}

      {laagZin && <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-5 py-4 text-[17px] leading-relaxed text-amber-900">{laagZin}</p>}
    </div>
  );
}

const CEL = "px-4 py-3";

/** Hoofdstuk 6: waar de cijfers vandaan komen, en alle cijfers in tabellen voor wie wil naslaan. */
function Onderbouwing({ results, herkomst, afdelingen, bevestigingVan, naarRol }) {
  const [alles, setAlles] = useState(false);
  const aantal = herkomst.categorieen.length;
  const rijen = herkomst.heeftData ? herkomstRijen(herkomst, alles ? aantal : 5) : [];

  return (
    <div>
      <Kop label="Onderbouwing" titel="Waar de cijfers vandaan komen">
        <p>Alle cijfers uit de vorige hoofdstukken, hier in tabellen om na te slaan. Per functie ziet u de taken en de inschatting door op de functie te klikken.</p>
      </Kop>

      {herkomst.heeftData && (
        <section className={`${VLAK} mb-6 min-w-0`}>
          <h3 className={TUSSENKOP}>Waar komt de capaciteit vandaan?</h3>
          <p className={`mt-2 ${TEKST}`}>{herkomstZin(herkomst)}</p>
          <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[34rem] text-base">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-sm text-slate-500">
                  {HERKOMST_KOLOMMEN.map((k, i) => (
                    <th key={k} className={`${CEL} font-semibold ${i === 0 ? "text-left" : "text-right"}`}>
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rijen.map((rij) => {
                  const totaal = rij.soort === "totaal";
                  return (
                    <tr key={rij.id} className={`border-b border-slate-100 last:border-0 ${totaal ? "bg-slate-50 font-semibold text-slate-900" : "text-slate-700"}`}>
                      {herkomstCellen(rij).map((c, i) => (
                        <td key={i} className={`${CEL} ${i === 0 ? "text-left" : "text-right tabular-nums"} ${i === 2 && !totaal ? "font-semibold" : ""} ${rij.soort === "overig" && i === 0 ? "text-slate-500" : ""}`}>
                          {c}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {aantal > 6 && (
            <button type="button" onClick={() => setAlles((a) => !a)} className={`mt-4 ${STIL}`}>
              {alles ? "Alleen de grootste vijf tonen" : `Toon alle ${aantal} categorieën`}
            </button>
          )}
        </section>
      )}

      <section className={`${VLAK} mb-6 min-w-0`}>
        <h3 className={TUSSENKOP}>Alle functies in één tabel</h3>
        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[46rem] text-base">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-sm text-slate-500">
                <th className={`${CEL} font-semibold`}>Functie</th>
                <th className={`${CEL} font-semibold`}>FTE</th>
                <th className={`${CEL} font-semibold`}>Vrijkomend</th>
                <th className={`${CEL} font-semibold`}>Bestemming</th>
                <th className={`${CEL} text-right font-semibold`}>Waarde per jaar</th>
              </tr>
            </thead>
            <tbody>
              {results.rollen.map((r) => (
                <tr key={sleutelVan(r)} onClick={() => naarRol(r)} className="cursor-pointer border-b border-slate-100 transition-colors last:border-0 hover:bg-indigo-50">
                  <td className={`${CEL} font-semibold text-slate-900`}>
                    <button type="button" onClick={(e) => { e.stopPropagation(); naarRol(r); }} className="text-left hover:text-indigo-700 hover:underline">
                      {naamVan(r)}
                    </button>
                  </td>
                  <td className={`${CEL} tabular-nums`}>{r.fte}</td>
                  <td className={`${CEL} whitespace-nowrap`}>
                    <span className="font-semibold">{nl(r.scenarios.realistisch.fteWeg, 1)} FTE</span>
                    <span className="text-slate-500"> · {Math.round(r.scenarios.realistisch.automatiseerbareUrenPerWeek)} u/wk</span>
                  </td>
                  <td className={CEL}>
                    <BestemmingLabel rol={r} bevestiging={bevestigingVan(r)} />
                  </td>
                  <td className={`${CEL} whitespace-nowrap text-right`}>
                    <span className="font-semibold">{euroKort(r.scenarios.realistisch.kostenBesparingPerJaar)}</span>
                    <span className="text-slate-500"> – {euroKort(r.scenarios.agressief.kostenBesparingPerJaar)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {afdelingen.length > 0 && (
        <section className={`${VLAK} min-w-0`}>
          <h3 className={TUSSENKOP}>Subtotalen per afdeling</h3>
          <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[46rem] text-base">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-sm text-slate-500">
                  <th className={`${CEL} font-semibold`}>Afdeling</th>
                  <th className={`${CEL} font-semibold`}>Rollen</th>
                  <th className={`${CEL} font-semibold`}>FTE huidig</th>
                  <th className={`${CEL} font-semibold`}>Komt vrij (realistisch)</th>
                  <th className={`${CEL} font-semibold`}>Komt vrij (ambitieus)</th>
                  <th className={`${CEL} font-semibold`}>Waarde per jaar (realistisch–ambitieus)</th>
                </tr>
              </thead>
              <tbody>
                {results.subtotalenPerAfdeling.map((s) => (
                  <tr key={s.afdeling} className="border-b border-slate-100 last:border-0">
                    <td className={`${CEL} font-semibold text-slate-900`}>{s.afdeling}</td>
                    <td className={`${CEL} tabular-nums`}>{s.aantalRollen}</td>
                    <td className={`${CEL} tabular-nums`}>{nl(s.scenarios.realistisch.totaalFteHuidig, 1)}</td>
                    <td className={`${CEL} tabular-nums`}>{nl(s.scenarios.realistisch.totaalFteWeg, 1)} FTE</td>
                    <td className={`${CEL} tabular-nums`}>{nl(s.scenarios.agressief.totaalFteWeg, 1)} FTE</td>
                    <td className={`${CEL} whitespace-nowrap tabular-nums`}>
                      €{Math.round(s.scenarios.realistisch.totaalKostenBesparingPerJaar / 1000)}k–€{Math.round(s.scenarios.agressief.totaalKostenBesparingPerJaar / 1000)}k
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default function CapaciteitUitkomsten({ id, results, bevestigingVan, onResults, onOpenScan, versies, rolDetail }) {
  const [tabId, setTabId] = useState("kort");
  const [afd, setAfd] = useState(null);
  const [rolSleutel, setRolSleutel] = useState(null);
  const [weergave, setWeergave] = useState("blokken");
  const top = useRef(null);
  const strook = useRef(null);

  const kern = useMemo(() => kernpunten(results), [results]);
  const agenda = useMemo(() => calculateCompetentieAgenda(results.rollen ?? [], "realistisch"), [results.rollen]);
  const herkomst = useMemo(() => calculateCapaciteitHerkomst(results.rollen ?? [], "realistisch"), [results.rollen]);
  const afdelingen = useMemo(
    () => [...(results.subtotalenPerAfdeling ?? [])].sort((a, b) => b.scenarios.realistisch.totaalFteWeg - a.scenarios.realistisch.totaalFteWeg),
    [results.subtotalenPerAfdeling]
  );

  // Alle drie de opties tonen, ook als er geen rol voor is gekozen: het zijn de keuzes van de
  // organisatie, niet alleen wat er nu uit de inschatting komt.
  const bestemming = useMemo(() => {
    const lijst = calculateCapaciteitBestemming(results.rollen, "realistisch");
    if (lijst.length === 0 || lijst.every((b) => b.waardetype === "onbepaald")) return [];
    const perType = new Map(lijst.map((b) => [b.waardetype, b]));
    const leeg = (w) => ({ waardetype: w, fte: 0, urenPerWeek: 0, rollen: 0, aandeel: 0, waardePerJaar: 0 });
    return [...WAARDETYPES.map((w) => perType.get(w.id) ?? leeg(w.id)), ...(perType.has("onbepaald") ? [perType.get("onbepaald")] : [])].sort(
      (a, b) => (b.rollen > 0) - (a.rollen > 0) || b.fte - a.fte
    );
  }, [results.rollen]);

  const tabs = [
    { id: "kort", kort: "In het kort" },
    { id: "vrij", kort: "Waar het vrijkomt" },
    bestemming.length > 0 && { id: "heen", kort: "Waar het heen gaat" },
    agenda.competenties.length > 0 && { id: "vraagt", kort: "Wat het vraagt" },
    results.aanbevelingen && { id: "nu", kort: "Wat nu" },
    { id: "onder", kort: "Onderbouwing" },
  ].filter(Boolean);
  const nr = Math.max(0, tabs.findIndex((t) => t.id === tabId));
  const huidig = tabs[nr].id;
  const rol = rolSleutel ? (results.rollen.find((r) => sleutelVan(r) === rolSleutel) ?? null) : null;

  /** Terug naar het begin van de uitkomsten, zodat een nieuw scherm bovenaan begint. */
  const naarBoven = () => {
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: "smooth" });
  };
  const naarTab = (t) => {
    setTabId(t);
    naarBoven();
  };
  const kies = (nieuweAfd, nieuweRol) => {
    setAfd(nieuweAfd);
    setRolSleutel(nieuweRol ? sleutelVan(nieuweRol) : null);
    setWeergave("blokken");
    naarBoven();
  };
  const naarAfdeling = (naam) => {
    setTabId("vrij");
    kies(naam, null);
  };
  const naarRol = (r) => {
    setTabId("vrij");
    kies(afdelingen.length > 0 ? afdelingVan(r) : "*", r);
  };

  // Op een smal scherm past de strook met hoofdstukken niet: schuif het gekozen hoofdstuk in beeld.
  useEffect(() => {
    const s = strook.current;
    const gekozen = s?.querySelector('[aria-selected="true"]');
    if (gekozen) s.scrollTo({ left: gekozen.offsetLeft - (s.clientWidth - gekozen.clientWidth) / 2, behavior: "smooth" });
  }, [huidig]);

  const tab = (actief) =>
    `flex min-w-[7.75rem] flex-1 flex-col items-start gap-1 rounded-md px-3 py-2.5 text-left transition-colors ${actief ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"}`;

  return (
    <div ref={top} className="mb-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="etiket">Capaciteitsanalyse</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">De uitkomsten</h2>
        </div>
        <div className="ruim flex flex-wrap items-center gap-2">
          <DownloadKnop href={`/api/clients/${id}/report`} className={KNOP}>
            ⬇ Rapport (Word)
          </DownloadKnop>
          <DownloadKnop href={`/api/clients/${id}/report-pdf`} className={STIL}>
            ⬇ Rapport (PDF)
          </DownloadKnop>
          {versies}
        </div>
      </div>

      <div className="sticky top-[59px] z-20 -mx-2 mb-8 bg-page/95 px-2 py-2 backdrop-blur">
        <div ref={strook} className="relative flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-card p-1.5 shadow-kaart" role="tablist" aria-label="Hoofdstukken van de uitkomsten">
          {tabs.map((t, n) => {
            const actief = t.id === huidig;
            return (
              <button key={t.id} type="button" role="tab" aria-selected={actief} onClick={() => (t.id === "vrij" && actief ? kies(null, null) : naarTab(t.id))} className={tab(actief)}>
                <span className={`font-display text-xs font-bold ${actief ? "text-white/75" : "text-indigo-500"}`}>{String(n + 1).padStart(2, "0")}</span>
                <span className="text-sm font-semibold leading-tight">{t.kort}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div key={`${huidig}-${afd ?? ""}-${rolSleutel ?? ""}`} className="inkomen">
        {huidig === "kort" && (
          <InHetKort results={results} kern={kern} onOpenScan={onOpenScan} naarAfdeling={naarAfdeling} naarRol={naarRol} naarTab={naarTab} heeftAanbevelingen={Boolean(results.aanbevelingen)} />
        )}
        {huidig === "vrij" && (
          <WaarHetVrijkomt
            results={results}
            kern={kern}
            afdelingen={afdelingen}
            afd={afd}
            rol={rol}
            weergave={weergave}
            setWeergave={setWeergave}
            kies={kies}
            bevestigingVan={bevestigingVan}
            rolDetail={rolDetail}
          />
        )}
        {huidig === "heen" && <WaarHetHeenGaat results={results} rijen={bestemming} naarRol={naarRol} />}
        {huidig === "vraagt" && <WatHetVraagt agenda={agenda} />}
        {huidig === "nu" && (
          <div>
            <Kop label="Wat nu" titel="Bevindingen en aanbevelingen">
              {!isGoedgekeurd(results.aanbevelingen) && <p>De bevindingen en aanbevelingen zijn nog een concept en staan daarom niet in het rapport. Keur ze hieronder goed om ze mee te nemen.</p>}
            </Kop>
            <div className={`${VLAK} ruim min-w-0`}>
              <Aanbevelingen id={id} aanbevelingen={results.aanbevelingen} onOpgeslagen={onResults} />
            </div>
          </div>
        )}
        {huidig === "onder" && <Onderbouwing results={results} herkomst={herkomst} afdelingen={afdelingen} bevestigingVan={bevestigingVan} naarRol={naarRol} />}
      </div>

      <div className="mt-12 flex items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <button type="button" onClick={() => naarTab(tabs[nr - 1].id)} disabled={nr === 0} className={STIL}>
          ← Vorige
        </button>
        <span className="text-sm text-slate-500">
          {nr + 1} van {tabs.length}
        </span>
        <button type="button" onClick={() => naarTab(tabs[nr + 1].id)} disabled={nr >= tabs.length - 1} className={nr >= tabs.length - 1 ? STIL : KNOP}>
          Volgende →
        </button>
      </div>
    </div>
  );
}
