"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DownloadKnop from "@/components/DownloadKnop";
import { radarSvg, RADAR_KLEUREN } from "../../../../../src/radar.js";

// Het rapport op het scherm: hetzelfde verhaal als de pdf, maar in hoofdstukken waar je doorheen klikt
// en met een stand om het te presenteren. Het scherm doet wat papier niet kan: van een balk naar het
// onderdeel springen, een onderwerp kiezen, bij een stap van de route het boek erbij halen.
//
// De opzet is ruim: elk hoofdstuk is een eigen tabblad over de volle breedte, met grote koppen en
// cijfers, en per beeld een eigen vlak. Liever een tabblad meer dan alles op elkaar.
//
// De inhoud komt uit één model (src/rapportVerhaal.js). Dit bestand bevat alleen de weergave; er
// wordt hier niets uitgerekend, zodat scherm, pdf en Word nooit iets anders zeggen.

// Op wit: tinten die ook als tekstkleur leesbaar zijn.
const STAND = { boven: "#047857", net: "#a16207", onder: "#c2410c", ver: "#b91c1c", geen: "#6c638c" };
const OORDEEL = { eens: "#047857", licht: "#a16207", overleg: "#b91c1c" };
const kleur = (id) => STAND[id ?? "geen"] ?? STAND.geen;

// Lopende tekst: groot genoeg om van een afstand te lezen, en niet breder dan prettig leest.
const TEKST = "max-w-4xl text-[17px] leading-relaxed text-slate-700";
const VLAK = "kaart px-5 py-6 sm:px-8 sm:py-7";

function Balk({ score, norm, positieId, mediaan, hoog = false }) {
  const h = hoog ? "h-4" : "h-3";
  return (
    <div className={`relative rounded-full bg-slate-100 ${h}`} role="img" aria-label={`Score ${score ?? "onbekend"} van 100, de norm is ${norm}`}>
      <div className={`rounded-full ${h}`} style={{ width: `${Math.max(0, Math.min(100, score ?? 0))}%`, background: kleur(positieId) }} />
      <div className="absolute -top-1.5 w-0.5 rounded bg-slate-900" style={{ left: `${norm}%`, height: hoog ? 28 : 24 }} title={`De norm: ${norm}`} />
      {Number.isFinite(mediaan) && (
        <div className="absolute h-2.5 w-2.5 rotate-45 bg-[#0e7fa3]" style={{ left: `calc(${mediaan}% - 5px)`, top: hoog ? 3 : 1 }} title={`Middelste organisatie van de groep: ${mediaan}`} />
      )}
    </div>
  );
}

const Stand = ({ id, children }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold" style={{ color: kleur(id), background: `${kleur(id)}14` }}>
    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: kleur(id) }} />
    {children}
  </span>
);

/** Het teken van een trede: gehaald, deels, niet, of niet gevraagd. */
function Teken({ stand }) {
  const basis = "mt-1 inline-block h-5 w-5 shrink-0 rounded-full border-2";
  if (stand === "ja") return <span className={basis} style={{ background: STAND.boven, borderColor: STAND.boven }} />;
  if (stand === "deels") return <span className={basis} style={{ borderColor: STAND.net, background: `linear-gradient(90deg, ${STAND.net} 50%, transparent 50%)` }} />;
  if (stand === "nee") return <span className={basis} style={{ borderColor: STAND.ver }} />;
  return <span className={`${basis} border-dashed border-slate-300`} />;
}

/** Wat het boek erover zegt. `los` is zonder eigen vlak, voor binnen een ander vlak. */
function Boek({ label, titel, kernzin, tekst, verwijzing, los = false }) {
  return (
    <div className={los ? "border-l-4 border-hod-cyan pl-5 sm:pl-7" : `${VLAK} border-l-4 border-l-hod-cyan`}>
      <p className="etiket">{label}</p>
      {titel && <p className="mt-2 text-lg font-semibold text-slate-900">{titel}</p>}
      <p className="mt-3 max-w-4xl font-display text-xl italic leading-snug text-indigo-800 sm:text-2xl">{kernzin}</p>
      <p className={`mt-3 ${TEKST}`}>{tekst}</p>
      <p className="mt-3 text-sm text-slate-500">{verwijzing}</p>
    </div>
  );
}

/** De totaalscore, groot, naast de kop van het hoofdstuk. */
function Totaal({ t }) {
  return (
    <div className="kaart flex shrink-0 items-center gap-5 px-6 py-5">
      <span className="font-display text-5xl font-bold leading-none text-indigo-700 sm:text-6xl">{t.score ?? "–"}</span>
      <span className="text-sm leading-relaxed text-slate-600">
        <span className="block text-base font-semibold text-slate-900">Totaalscore, van 100</span>
        <span className="block">De norm is {t.norm}</span>
        {Number.isFinite(t.mediaan) && <span className="block">Middelste van de groep: {t.mediaan}</span>}
      </span>
    </div>
  );
}

/** De route van Next11, van links naar rechts. Kies een stap voor wat het boek erover zegt. */
function Route({ b, ga }) {
  const begin = b.stappen.find((s) => s.score !== null && s.score < s.norm) ?? b.stappen[0];
  const [open, setOpen] = useState(begin?.nr ?? null);
  const s = b.stappen.find((x) => x.nr === open) ?? begin;
  const naam = (x) => x.label.replace(/^\d+\s/, "");
  if (!s) return null;
  return (
    <div className="my-6">
      <div className="kaart px-3 py-6 sm:px-5">
        <ol className="grid grid-cols-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11">
          {b.stappen.map((x, i) => {
            const actief = x.nr === s.nr;
            return (
              <li key={x.nr} className="relative">
                {i < b.stappen.length - 1 && <span aria-hidden="true" className="absolute left-1/2 top-7 hidden h-0.5 w-full bg-slate-200 xl:block" />}
                <button type="button" onClick={() => setOpen(x.nr)} aria-pressed={actief} className="group relative flex w-full flex-col items-center gap-2 px-1 py-1 text-center">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full font-display text-base font-bold text-white ring-4 transition-shadow ${actief ? "ring-indigo-300" : "ring-white group-hover:ring-indigo-100"}`}
                    style={{ background: kleur(x.positieId) }}
                  >
                    {String(x.nr).padStart(2, "0")}
                  </span>
                  <span className={`text-sm font-semibold leading-tight ${actief ? "text-indigo-700" : "text-slate-800"}`}>{naam(x)}</span>
                  <span className="text-xs text-slate-500">{x.score === null ? "niet gemeten" : `score ${x.score}`}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-5 text-center text-sm text-slate-500">Kies een stap voor wat Next11 erover zegt.</p>
      </div>

      <div className={`${VLAK} mt-4 grid grid-cols-1 gap-8 lg:grid-cols-2`}>
        <div className="min-w-0">
          <p className="etiket">
            Stap {s.nr} van {b.stappen.length}
          </p>
          <h3 className="mt-2 font-display text-3xl font-bold text-indigo-800">{naam(s)}</h3>
          <p className="mt-1 text-lg text-slate-600">{s.titel}</p>
          {s.score !== null ? (
            <div className="mt-6">
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-5xl font-bold leading-none text-slate-900">{s.score}</span>
                <span className="text-sm text-slate-500">van 100 · de norm is {s.norm}</span>
                <Stand id={s.positieId}>{s.positie}</Stand>
              </div>
              <Balk score={s.score} norm={s.norm} positieId={s.positieId} hoog />
            </div>
          ) : (
            <p className="mt-6">
              <Stand id={s.positieId}>{s.positie}</Stand>
            </p>
          )}
          {s.themas.length > 0 ? (
            <div className="mt-7">
              <p className="mb-2 text-sm font-semibold text-slate-700">Onderwerpen bij deze stap</p>
              <div className="flex flex-wrap gap-2">
                {s.themas.map((t, n) => (
                  <button key={t} type="button" onClick={() => ga({ themaId: s.themaIds[n] })} className="rounded-lg border border-slate-300 bg-card px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-500 hover:text-indigo-700">
                    {t} →
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-7 text-sm text-slate-500">Deze stap heeft geen eigen onderwerp in de scan.</p>
          )}
        </div>
        <Boek los label={`Uit Next11 · stap ${s.label}`} kernzin={s.boek.kernzin} tekst={s.boek.tekst} verwijzing={`Lees verder in ${s.boek.verwijzing}.`} />
      </div>
    </div>
  );
}

// Antwoorden in een tabel die een stand zijn, krijgen een kleur.
const CEL = { ja: STAND.boven, "nog niet": STAND.ver, "niet ingevuld": STAND.geen };

/** Eén blok van het model. `ga` springt naar een onderdeel of onderwerp. */
function Blok({ b, ga }) {
  if (b.soort === "kop") return <h3 className="mb-4 mt-12 font-display text-2xl font-bold tracking-tight text-indigo-800 sm:text-3xl">{b.tekst}</h3>;
  if (b.soort === "alinea") {
    if (b.label)
      return (
        <div className="mb-4 mt-8 max-w-4xl">
          <p className="text-lg font-semibold text-slate-900">{b.label}</p>
          <p className="mt-1 text-[17px] leading-relaxed text-slate-700">{b.tekst}</p>
        </div>
      );
    if (b.stijl === "lead") return <p className="mb-5 max-w-5xl text-lg font-semibold leading-snug text-slate-900 sm:text-2xl">{b.tekst}</p>;
    if (b.stijl === "noot") return <p className="mb-4 max-w-4xl text-base italic leading-relaxed text-slate-500">{b.tekst}</p>;
    if (b.stijl === "waarschuwing") return <p className="mb-4 max-w-4xl rounded-lg border border-amber-200 bg-amber-50 px-5 py-4 text-base leading-relaxed text-amber-800">{b.tekst}</p>;
    return <p className={`mb-4 ${TEKST}`}>{b.tekst}</p>;
  }
  if (b.soort === "lijst")
    return (
      <ul className={`${VLAK} mb-5 space-y-3.5`}>
        {b.items.map((i, n) => (
          <li key={n} className="flex max-w-5xl items-start gap-3.5 text-[17px] leading-relaxed text-slate-700">
            <span aria-hidden="true" className="mt-[0.7rem] h-2 w-2 shrink-0 rounded-full bg-indigo-400" />
            <span>{i}</span>
          </li>
        ))}
      </ul>
    );
  if (b.soort === "tabel")
    return (
      <div className="kaart mb-5 overflow-x-auto">
        <table className="w-full text-left text-base">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              {b.kolommen.map((k) => (
                <th key={k} className="px-5 py-3.5 font-semibold sm:px-8">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rijen.map((r, n) => (
              <tr key={n} className="border-b border-slate-100 align-top last:border-b-0">
                {r.map((c, m) => (
                  <td key={m} className={`px-5 py-4 leading-relaxed sm:px-8 ${m === 0 ? "font-semibold text-slate-900" : "text-slate-700"}`}>
                    {CEL[c] ? (
                      <span className="inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold" style={{ color: CEL[c], background: `${CEL[c]}14` }}>
                        {c}
                      </span>
                    ) : (
                      c
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if (b.soort === "onderdelen")
    return (
      <div className="my-6 space-y-8">
        {b.groepen.map((g) => (
          <div key={g.naam}>
            <p className="etiket mb-3">{g.naam}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {g.onderdelen.map((o) => (
                <button key={o.naam} type="button" onClick={() => ga({ onderdeel: o.naam })} className="kaart group flex flex-col border-t-4 border-t-indigo-600 px-5 py-5 text-left transition-shadow hover:shadow-kaart-hoog">
                  <span className="font-display text-xl font-bold text-slate-900">{o.naam}</span>
                  <span className="mt-2 flex-1 text-base leading-relaxed text-slate-600">{o.beschrijving}</span>
                  <span className="mt-4 text-sm leading-relaxed text-indigo-700">{o.themas.join(" · ")}</span>
                  <span aria-hidden="true" className="mt-3 text-sm font-semibold text-indigo-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-700">
                    Bekijk de uitkomst →
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  if (b.soort === "treden")
    return (
      <div className="my-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {b.treden.map((t) => {
          const norm = t.punten === b.norm;
          return (
            <div
              key={t.niveau}
              className={`rounded-lg border border-t-4 px-5 py-5 lg:mt-[var(--trap)] ${norm ? "border-indigo-300 border-t-indigo-600 bg-indigo-50" : "border-slate-200 border-t-indigo-300 bg-card"}`}
              style={{ "--trap": `${(5 - t.niveau) * 20}px` }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-4xl font-bold leading-none text-indigo-700">{t.niveau}</span>
                <span className="text-sm font-semibold text-slate-500">{t.punten} punten</span>
              </div>
              <p className="mt-3 text-lg font-semibold text-slate-900">{t.naam}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.beschrijving}</p>
              {norm && <p className="etiket mt-3">De norm</p>}
            </div>
          );
        })}
      </div>
    );
  if (b.soort === "scorebalken") {
    const groepen = [...new Set(b.rijen.map((r) => r.groep))];
    return (
      <div className={`${VLAK} mb-5`}>
        {groepen.map((g, n) => (
          <div key={g} className={n > 0 ? "mt-7" : ""}>
            <p className="etiket mb-2">{g}</p>
            {b.rijen
              .filter((r) => r.groep === g)
              .map((r) => (
                <button key={r.naam} type="button" onClick={() => ga({ asId: r.asId })} className="-mx-2 grid w-[calc(100%+1rem)] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 rounded-lg px-2 py-3.5 text-left transition-colors hover:bg-indigo-50 sm:grid-cols-[minmax(0,15rem)_1fr_auto]">
                  <span className="text-base font-semibold leading-snug text-slate-900">{r.naam}</span>
                  <span className="order-3 col-span-2 sm:order-none sm:col-span-1">
                    <Balk score={r.score} norm={r.norm} positieId={r.positieId} mediaan={r.mediaan} hoog />
                  </span>
                  <span className="flex items-center gap-3 sm:w-52 sm:justify-end">
                    <span className="font-display text-2xl font-bold text-slate-900">{r.score ?? "–"}</span>
                    <Stand id={r.positieId}>{r.positie}</Stand>
                  </span>
                </button>
              ))}
          </div>
        ))}
        <p className="mt-4 text-sm text-slate-500">De streep is de norm. Klik op een onderdeel om het te openen.</p>
      </div>
    );
  }
  if (b.soort === "radar") {
    const svg = radarSvg({ assen: b.assen, titel: b.titel }, { kleuren: RADAR_KLEUREN.scherm, lettertype: "inherit" });
    return (
      <div className="kaart mb-5 px-3 py-5 sm:px-5">
        <div className="mx-auto max-w-2xl" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-1 text-center text-sm text-slate-500">{b.legenda.join(" · ")}</p>
      </div>
    );
  }
  if (b.soort === "eensheid") {
    const nummer = new Map(b.rollen.map((r, i) => [r, i + 1]));
    return (
      <div className={`${VLAK} mb-5`}>
        {b.rijen.map((r) => (
          <button key={r.naam} type="button" onClick={() => ga({ themaId: r.themaId })} className="-mx-2 grid w-[calc(100%+1rem)] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 rounded-lg px-2 py-4 text-left transition-colors hover:bg-indigo-50 sm:grid-cols-[minmax(0,17rem)_1fr_auto]">
            <span className="min-w-0">
              <span className="block text-base font-semibold leading-snug text-slate-900">{r.naam}</span>
              <span className="block text-sm text-slate-500">{r.onderdeel}</span>
            </span>
            <span className="relative order-3 col-span-2 mx-3 h-6 rounded-full bg-slate-100 sm:order-none sm:col-span-1">
              <span className="absolute top-2 h-2 rounded-full bg-indigo-300" style={{ left: `${r.laagste}%`, width: `${Math.max(r.hoogste - r.laagste, 1)}%` }} />
              {r.perRol.map((p) => (
                <span key={p.rol} title={`${p.rol}: ${p.score}`} className="absolute top-0 -ml-3 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white" style={{ left: `${p.score}%` }}>
                  {nummer.get(p.rol)}
                </span>
              ))}
            </span>
            <span className="whitespace-nowrap text-sm font-semibold sm:w-44 sm:text-right" style={{ color: OORDEEL[r.oordeel] }}>
              {r.oordeelTekst}
            </span>
          </button>
        ))}
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
          {b.rollen.map((r, i) => (
            <span key={r} className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">{i + 1}</span>
              {r}
            </span>
          ))}
          <span className="italic text-slate-500">van 0 (links) tot 100 (rechts)</span>
        </p>
      </div>
    );
  }
  if (b.soort === "route") return <Route b={b} ga={ga} />;
  if (b.soort === "boekkader")
    return (
      <div className="my-6">
        <Boek label={b.stap} titel={b.titel} kernzin={b.kernzin} tekst={b.tekst} verwijzing={b.verwijzing} />
      </div>
    );
  if (b.soort === "acties")
    return (
      <div className="my-6 space-y-4">
        {b.items.map((i) => (
          <button key={i.nr} type="button" onClick={() => ga({ themaId: i.themaId })} className="kaart flex w-full flex-col gap-4 px-5 py-6 text-left transition-shadow hover:shadow-kaart-hoog sm:flex-row sm:items-start sm:gap-6 sm:px-8">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-indigo-600 font-display text-2xl font-bold text-white">{i.nr}</span>
            <span className="min-w-0 flex-1">
              <span className="etiket block">
                {i.onderdeel}
                {i.stap ? ` · ${i.stap}` : ""}
              </span>
              <span className="mt-1 block font-display text-2xl font-bold text-slate-900">{i.titel}</span>
              <span className="mt-2 block max-w-4xl text-[17px] leading-relaxed text-slate-800">{i.tekst}</span>
              {i.concreet && <span className="mt-2 block max-w-4xl text-base leading-relaxed text-slate-500">{i.concreet}</span>}
            </span>
            <span className="shrink-0 rounded-lg bg-indigo-50 px-4 py-2 text-center" title="Wat deze stap op de score van dit onderwerp oplevert">
              <span className="block font-display text-2xl font-bold leading-none text-indigo-700">+{i.winst}</span>
              <span className="mt-1 block text-xs font-semibold text-indigo-700">op de score</span>
            </span>
          </button>
        ))}
      </div>
    );
  return null;
}

/**
 * Een reeks blokken onder elkaar. Staan de scorebalken en het radardiagram in dezelfde reeks, dan
 * komen ze naast elkaar: links de balken, rechts het diagram.
 */
function Reeks({ blokken, ga }) {
  const iBalken = blokken.findIndex((b) => b.soort === "scorebalken");
  const iRadar = blokken.findIndex((b) => b.soort === "radar");
  const los = (lijst, start = 0) => lijst.map((b, n) => <Blok key={start + n} b={b} ga={ga} />);
  if (iBalken < 0 || iRadar < iBalken) return los(blokken);
  // Een noot direct onder het diagram hoort bij het diagram.
  let eind = iRadar + 1;
  while (eind < blokken.length && blokken[eind].soort === "alinea" && blokken[eind].stijl === "noot") eind++;
  return (
    <>
      {los(blokken.slice(0, iBalken))}
      <div className="my-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7">{los(blokken.slice(iBalken, iRadar), iBalken)}</div>
        <div className="min-w-0 xl:col-span-5">{los(blokken.slice(iRadar, eind), iRadar)}</div>
      </div>
      {los(blokken.slice(eind), eind)}
    </>
  );
}

/** Een onderwerp, uitgewerkt: de score, de vijf treden en wat er moet gebeuren. */
function ThemaDetail({ b }) {
  return (
    <div id="thema-detail" className={`${VLAK} min-w-0 scroll-mt-40`}>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 flex-1">
          {b.stap && <p className="etiket">{b.stap}</p>}
          <h4 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">{b.naam}</h4>
          <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-600">{b.beschrijving}</p>
        </div>
        <div className="shrink-0 sm:text-right">
          <span className="font-display text-5xl font-bold leading-none sm:text-6xl" style={{ color: kleur(b.positieId) }}>
            {b.score ?? "–"}
          </span>
          <p className="mt-1 text-sm text-slate-500">van 100 · de norm is {b.norm}</p>
        </div>
      </div>
      <div className="mt-6">
        <Balk score={b.score} norm={b.norm} positieId={b.positieId} hoog />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Stand id={b.positieId}>{b.positie}</Stand>
        {b.overleg && <span className="text-sm font-semibold text-red-700">{b.overleg}</span>}
      </div>

      <p className="etiket mt-9">De vijf treden</p>
      <ol className="mt-2 divide-y divide-slate-100">
        {b.stellingen.map((s) => (
          <li key={s.niveau} className="flex items-start gap-3 py-4 sm:gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 font-display text-sm font-bold text-slate-600">{s.niveau}</span>
            <Teken stand={s.stand} />
            <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:gap-4">
              <span className={`min-w-0 flex-1 break-words text-base leading-relaxed sm:text-[17px] ${s.stand === "open" || s.stand === "nvt" ? "text-slate-400" : "text-slate-800"}`}>{s.tekst}</span>
              <span className={`shrink-0 text-sm sm:w-28 sm:pt-0.5 sm:text-right ${s.verdeeld ? "font-semibold text-red-700" : "text-slate-500"}`}>{s.stemmen || s.standTekst}</span>
            </span>
          </li>
        ))}
      </ol>

      {b.actie ? (
        <div className="mt-6 flex flex-col gap-4 rounded-lg bg-indigo-50 px-5 py-5 sm:flex-row sm:items-start sm:gap-6 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="etiket">{b.actie.kop}</p>
            <p className="mt-2 max-w-3xl text-[17px] font-medium leading-relaxed text-slate-900">{b.actie.tekst}</p>
            {b.actie.concreet && <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-600">{b.actie.concreet}</p>}
          </div>
          <div className="shrink-0 rounded-lg bg-card px-4 py-2 text-center" title="Wat deze stap op de score van dit onderwerp oplevert">
            <span className="block font-display text-2xl font-bold leading-none text-indigo-700">+{b.actie.winst}</span>
            <span className="mt-1 block text-xs font-semibold text-indigo-700">op de score</span>
          </div>
        </div>
      ) : (
        <p className="mt-6 rounded-lg bg-emerald-50 px-5 py-4 text-base text-emerald-800">Alle treden staan. Houd dit vast en toets af en toe of het nog klopt.</p>
      )}
    </div>
  );
}

/** Het hoofdstuk "Per onderdeel": kies een onderdeel, en daarbinnen een onderwerp. */
function Onderdelen({ blokken, gekozen, kies, thema, kiesThema, ga }) {
  const inleiding = [];
  const delen = [];
  for (const b of blokken) {
    if (b.soort === "kop" && b.niveau === 2 && b.asId) delen.push({ kop: b, blokken: [] });
    else if (delen.length === 0) inleiding.push(b);
    else delen.at(-1).blokken.push(b);
  }
  const deel = delen.find((d) => d.kop.asId === gekozen) ?? delen[0];
  const kaarten = deel ? deel.blokken.filter((b) => b.soort === "themakaart") : [];
  const voor = deel ? deel.blokken.filter((b) => b.soort !== "themakaart" && b.soort !== "boekkader") : [];
  const na = deel ? deel.blokken.filter((b) => b.soort === "boekkader") : [];
  const open = kaarten.find((k) => k.themaId === thema) ?? kaarten[0];
  return (
    <div>
      {inleiding.map((b, n) => (
        <Blok key={n} b={b} ga={ga} />
      ))}
      <div className="my-6 grid grid-cols-2 gap-3 lg:grid-cols-4" role="tablist" aria-label="Onderdelen">
        {delen.map((d) => {
          const actief = d === deel;
          return (
            <button
              key={d.kop.asId}
              type="button"
              role="tab"
              aria-selected={actief}
              onClick={() => kies(d.kop.asId)}
              className={`min-w-0 rounded-lg border-2 bg-card px-3 py-4 text-left transition-colors sm:px-4 ${actief ? "border-indigo-600 shadow-kaart-hoog" : "border-slate-200 hover:border-indigo-300"}`}
            >
              <span className="flex items-start justify-between gap-3">
                <span className={`min-w-0 break-words text-sm font-semibold leading-snug [hyphens:auto] sm:text-base ${actief ? "text-indigo-800" : "text-slate-800"}`}>{d.kop.naam}</span>
                <span className="font-display text-2xl font-bold leading-none sm:text-3xl" style={{ color: kleur(d.kop.positieId) }}>
                  {d.kop.score ?? "–"}
                </span>
              </span>
              <span className="mt-4 block h-1.5 rounded-full bg-slate-100">
                <span className="block h-1.5 rounded-full" style={{ width: `${Math.max(0, Math.min(100, d.kop.score ?? 0))}%`, background: kleur(d.kop.positieId) }} />
              </span>
            </button>
          );
        })}
      </div>
      {deel && (
        <div>
          <h3 className="mb-3 mt-10 font-display text-2xl font-bold tracking-tight text-indigo-800 sm:text-3xl">{deel.kop.tekst}</h3>
          {voor.map((b, n) => (
            <Blok key={n} b={b} ga={ga} />
          ))}
          {open && (
            <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-3" role="tablist" aria-label={`Onderwerpen van ${deel.kop.naam}`}>
                <p className="etiket">Onderwerpen</p>
                {kaarten.map((k) => {
                  const actief = k === open;
                  return (
                    <button
                      key={k.themaId}
                      type="button"
                      role="tab"
                      aria-selected={actief}
                      onClick={() => kiesThema(k.themaId)}
                      className={`block w-full rounded-lg border-2 px-4 py-4 text-left transition-colors ${actief ? "border-indigo-600 bg-indigo-50" : "border-slate-200 bg-card hover:border-indigo-300"}`}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-base font-semibold leading-snug text-slate-900">{k.naam}</span>
                        <span className="font-display text-2xl font-bold leading-none text-slate-900">{k.score ?? "–"}</span>
                      </span>
                      <span className="mt-3 block">
                        <Balk score={k.score} norm={k.norm} positieId={k.positieId} />
                      </span>
                      <span className="mt-3 flex flex-wrap items-center gap-2">
                        <Stand id={k.positieId}>{k.positie}</Stand>
                        {k.overleg && <span className="text-xs font-semibold text-red-700">invullers verschillen</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
              <ThemaDetail b={open} />
            </div>
          )}
          {na.map((b, n) => (
            <Blok key={n} b={b} ga={ga} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * @param {string} id          de organisatie
 * @param {function} [vooraf]  wordt afgewacht voordat het rapport wordt opgehaald (openstaande wijzigingen opslaan)
 * @param {string} [sleutel]   verandert als de kenmerken van de organisatie veranderen: dan opnieuw ophalen
 * @param {object} [extra]     { kort, titel, uitleg, inhoud }: een eigen tabblad achter de hoofdstukken, voor
 *                             wat alleen de adviseur ziet. Staat niet in het rapport en niet in de presentatie.
 */
export default function RapportScherm({ id, vooraf, sleutel = "", extra = null }) {
  const [model, setModel] = useState(null);
  const [fout, setFout] = useState(false);
  const [bezig, setBezig] = useState(true);
  const [nr, setNr] = useState(0);
  const [onderdeel, setOnderdeel] = useState(null);
  const [thema, setThema] = useState(null);
  const [presenteren, setPresenteren] = useState(false);
  const top = useRef(null);
  const strook = useRef(null);

  const laad = useCallback(async () => {
    setBezig(true);
    setFout(false);
    try {
      if (vooraf) await vooraf();
      const res = await fetch(`/api/clients/${id}/report-volwassenheid-model`, { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setModel(body.model);
    } catch {
      setFout(true);
    } finally {
      setBezig(false);
    }
    // `vooraf` is elke keer een nieuwe functie en hoort daarom niet in de lijst.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, sleutel]);

  useEffect(() => {
    laad();
  }, [laad]);

  // Het model in hoofdstukken: elke kop van het eerste niveau begint er een.
  const hoofdstukken = useMemo(() => {
    const uit = [];
    for (const b of model?.blokken ?? []) {
      if (b.soort === "kop" && b.niveau === 1) uit.push({ kop: b, blokken: [] });
      else if (uit.length > 0) uit.at(-1).blokken.push(b);
    }
    return uit;
  }, [model]);
  const themaNaarAs = useMemo(() => new Map((model?.blokken ?? []).filter((b) => b.soort === "themakaart").map((b) => [b.themaId, b.asId])), [model]);
  const asVanNaam = useMemo(() => new Map((model?.blokken ?? []).filter((b) => b.soort === "kop" && b.asId).map((b) => [b.naam, b.asId])), [model]);
  const nrOnderdelen = hoofdstukken.findIndex((h) => h.kop.id === "onderdelen");

  const naarHoofdstuk = useCallback((n) => {
    setNr(n);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  /** Springt naar een onderdeel of een onderwerp in het hoofdstuk "Per onderdeel". */
  const ga = useCallback(
    ({ asId, themaId, onderdeel: naam }) => {
      if (nrOnderdelen < 0) return;
      const doel = asId ?? (themaId ? themaNaarAs.get(themaId) : asVanNaam.get(naam));
      if (!doel) return;
      setOnderdeel(doel);
      setThema(themaId ?? null);
      setNr(nrOnderdelen);
      // Na het tekenen naar het onderwerp, of anders naar de bovenkant van het hoofdstuk.
      setTimeout(() => (themaId ? document.getElementById("thema-detail") : top.current)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    },
    [nrOnderdelen, themaNaarAs, asVanNaam]
  );

  const kiesOnderdeel = (asId) => {
    setOnderdeel(asId);
    setThema(null);
  };

  /** Op een smal scherm staat het onderwerp onder de lijst: schuif er dan naartoe. */
  const kiesThema = (themaId) => {
    setThema(themaId);
    if (typeof window !== "undefined" && window.innerWidth < 1024) setTimeout(() => document.getElementById("thema-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  // Op een smal scherm past de strook met hoofdstukken niet: schuif het gekozen hoofdstuk in beeld.
  useEffect(() => {
    const s = strook.current;
    const gekozen = s?.querySelector('[aria-selected="true"]');
    if (gekozen) s.scrollTo({ left: gekozen.offsetLeft - (s.clientWidth - gekozen.clientWidth) / 2, behavior: "smooth" });
  }, [nr, presenteren, model]);

  // In de presentatiestand: pijltjes om te bladeren, Escape om te sluiten.
  useEffect(() => {
    if (!presenteren) return undefined;
    const toets = (e) => {
      if (e.target instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "Escape") setPresenteren(false);
      if (e.key === "ArrowRight" || e.key === "PageDown") setNr((n) => Math.min(n + 1, hoofdstukken.length - 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setNr((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", toets);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", toets);
      document.body.style.overflow = "";
    };
  }, [presenteren, hoofdstukken.length]);

  if (fout) {
    return (
      <div className="kaart mb-5 px-6 py-12 text-center">
        <p className="text-base text-red-600">Het rapport kon niet worden geladen.</p>
        <button type="button" onClick={laad} className="mt-3 text-base font-semibold text-indigo-700 underline">
          Opnieuw proberen
        </button>
      </div>
    );
  }
  if (!model) return <p className="kaart mb-5 px-6 py-16 text-center text-base text-slate-500">Het rapport wordt opgebouwd…</p>;

  const aantal = hoofdstukken.length;
  const opExtra = Boolean(extra) && !presenteren && nr >= aantal;
  const huidig = hoofdstukken[Math.min(nr, aantal - 1)];
  const knop = "inline-flex items-center gap-2 rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-sm sm:px-4 sm:py-2.5 font-semibold text-white transition-colors hover:border-indigo-700 hover:bg-indigo-700";
  const stil = "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm sm:px-4 sm:py-2.5 font-semibold text-slate-700 transition-colors hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-40";

  const tab = (actief) => `flex min-w-[7.25rem] flex-1 flex-col items-start gap-1 rounded-md px-3 py-2.5 text-left transition-colors ${actief ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"}`;
  const navigatie = (metExtra) => (
    <div ref={strook} className="relative flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-card p-1.5 shadow-kaart" role="tablist" aria-label="Hoofdstukken van het rapport">
      {hoofdstukken.map((h, n) => {
        const actief = !opExtra && n === Math.min(nr, aantal - 1);
        return (
          <button key={n} type="button" role="tab" aria-selected={actief} onClick={() => naarHoofdstuk(n)} className={tab(actief)}>
            <span className={`font-display text-xs font-bold ${actief ? "text-white/75" : "text-indigo-500"}`}>{String(n + 1).padStart(2, "0")}</span>
            <span className="text-sm font-semibold leading-tight">{h.kop.kort ?? h.kop.tekst}</span>
          </button>
        );
      })}
      {metExtra && extra && (
        <button type="button" role="tab" aria-selected={opExtra} onClick={() => naarHoofdstuk(aantal)} className={`${tab(opExtra)} ${opExtra ? "" : "border-l border-dashed border-slate-300"}`}>
          <span className={`font-display text-xs font-bold ${opExtra ? "text-white/75" : "text-slate-400"}`}>Intern</span>
          <span className="text-sm font-semibold leading-tight">{extra.kort}</span>
        </button>
      )}
    </div>
  );

  const bladeren = (laatste) => (
    <div className="mt-12 flex items-center justify-between gap-3 border-t border-slate-200 pt-5">
      <button type="button" onClick={() => naarHoofdstuk(nr - 1)} disabled={nr === 0} className={stil}>
        ← Vorige
      </button>
      <span className="text-sm text-slate-500">
        {Math.min(nr, laatste) + 1} van {laatste + 1}
      </span>
      <button type="button" onClick={() => naarHoofdstuk(nr + 1)} disabled={nr >= laatste} className={nr >= laatste ? stil : knop}>
        Volgende →
      </button>
    </div>
  );

  const totaal = huidig?.blokken.find((b) => b.soort === "scorebalken")?.totaal ?? null;
  const inhoud = opExtra ? (
    <div>
      <header className="mb-8">
        <p className="etiket">Alleen voor de adviseur</p>
        <h2 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-indigo-800 sm:text-4xl">{extra.titel}</h2>
        {extra.uitleg && <p className={`mt-3 ${TEKST}`}>{extra.uitleg}</p>}
      </header>
      {extra.inhoud}
      {bladeren(aantal)}
    </div>
  ) : (
    huidig && (
      <div>
        <header className="mb-8 flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
          <div className="min-w-0 flex-1 basis-full sm:basis-[28rem]">
            <p className="etiket">
              Hoofdstuk {Math.min(nr, aantal - 1) + 1} van {aantal}
            </p>
            <h2 className="mt-2 max-w-4xl break-words font-display text-2xl font-bold leading-tight tracking-tight text-indigo-800 sm:text-4xl">{huidig.kop.tekst}</h2>
          </div>
          {totaal && <Totaal t={totaal} />}
        </header>
        {huidig.kop.id === "onderdelen" ? (
          <Onderdelen blokken={huidig.blokken} gekozen={onderdeel} kies={kiesOnderdeel} thema={thema} kiesThema={kiesThema} ga={ga} />
        ) : (
          <Reeks blokken={huidig.blokken} ga={ga} />
        )}
        {bladeren(extra && !presenteren ? aantal : aantal - 1)}
      </div>
    )
  );

  if (presenteren) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-page" role="dialog" aria-modal="true" aria-label={`Presentatie van het rapport van ${model.ondertitel}`}>
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-page/95 px-4 py-3 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2">
            <p className="mr-auto text-base font-semibold text-slate-900">
              {model.titel} <span className="font-normal text-slate-500">· {model.ondertitel}</span>
            </p>
            <button type="button" onClick={() => setPresenteren(false)} className={stil}>
              ✕ Sluiten (Esc)
            </button>
          </div>
          <div className="mx-auto mt-3 max-w-7xl">{navigatie(false)}</div>
        </div>
        <div ref={top} className="mx-auto max-w-7xl px-4 py-10 sm:px-8" style={{ zoom: 1.1 }}>
          {inhoud}
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className="mb-10 scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 flex-1 basis-full sm:basis-[24rem]">
          <p className="etiket">Het rapport van {model.ondertitel}</p>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
            Klik door de hoofdstukken, of presenteer het op het scherm. De organisatie ziet dit niet in de tool: jij laat het zien of geeft het door.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (nr >= aantal) setNr(0);
              setPresenteren(true);
            }}
            className={knop}
          >
            ▶ Presenteren
          </button>
          <DownloadKnop href={`/api/clients/${id}/report-volwassenheid-pdf`} className={stil}>
            ⬇ PDF
          </DownloadKnop>
          <DownloadKnop href={`/api/clients/${id}/report-volwassenheid`} className={stil}>
            ⬇ Word
          </DownloadKnop>
          <button type="button" onClick={laad} disabled={bezig} className={stil} title="Het rapport opnieuw opbouwen met de laatste antwoorden" aria-label="Het rapport opnieuw opbouwen">
            {bezig ? "Laden…" : "↻"}
          </button>
        </div>
      </div>
      {/* De hoofdstukken blijven in beeld, onder de balk van de adviseursomgeving. */}
      <div className="sticky top-[59px] z-20 -mx-2 mb-8 bg-page/95 px-2 py-2 backdrop-blur print:static">{navigatie(true)}</div>
      {inhoud}
    </div>
  );
}
