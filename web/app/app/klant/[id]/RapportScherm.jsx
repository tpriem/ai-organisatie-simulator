"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DownloadKnop from "@/components/DownloadKnop";
import { radarSvg, RADAR_KLEUREN } from "../../../../../src/radar.js";

// Het rapport op het scherm: hetzelfde verhaal als de pdf, maar in hoofdstukken waar je doorheen klikt
// en met een stand om het te presenteren. Het scherm doet wat papier niet kan: van een balk naar het
// onderdeel springen, een onderwerp openklappen, bij een stap van de route het boek erbij halen.
//
// De inhoud komt uit één model (src/rapportVerhaal.js). Dit bestand bevat alleen de weergave; er
// wordt hier niets uitgerekend, zodat scherm, pdf en Word nooit iets anders zeggen.

// Op wit: tinten die ook als tekstkleur leesbaar zijn.
const STAND = { boven: "#047857", net: "#a16207", onder: "#c2410c", ver: "#b91c1c", geen: "#6c638c" };
const OORDEEL = { eens: "#047857", licht: "#a16207", overleg: "#b91c1c" };
const kleur = (id) => STAND[id ?? "geen"] ?? STAND.geen;

function Balk({ score, norm, positieId, mediaan, hoog = false }) {
  return (
    <div className={`relative rounded-full bg-slate-100 ${hoog ? "h-3" : "h-2.5"}`} role="img" aria-label={`Score ${score ?? "onbekend"} van 100, de norm is ${norm}`}>
      <div className={`rounded-full ${hoog ? "h-3" : "h-2.5"}`} style={{ width: `${Math.max(0, Math.min(100, score ?? 0))}%`, background: kleur(positieId) }} />
      <div className="absolute -top-1 w-0.5 bg-slate-800" style={{ left: `${norm}%`, height: hoog ? 20 : 18 }} title={`De norm: ${norm}`} />
      {Number.isFinite(mediaan) && <div className="absolute top-0.5 h-2 w-2 rotate-45 bg-[#0e7fa3]" style={{ left: `calc(${mediaan}% - 4px)` }} title={`Middelste organisatie van de groep: ${mediaan}`} />}
    </div>
  );
}

const Stand = ({ id, children }) => (
  <span className="whitespace-nowrap text-xs font-semibold" style={{ color: kleur(id) }}>
    {children}
  </span>
);

/** Het teken van een trede: gehaald, deels, niet, of niet gevraagd. */
function Teken({ stand }) {
  const basis = "mt-0.5 inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2";
  if (stand === "ja") return <span className={basis} style={{ background: STAND.boven, borderColor: STAND.boven }} />;
  if (stand === "deels") return <span className={basis} style={{ borderColor: STAND.net, background: `linear-gradient(90deg, ${STAND.net} 50%, transparent 50%)` }} />;
  if (stand === "nee") return <span className={basis} style={{ borderColor: STAND.ver }} />;
  return <span className={`${basis} border-dashed border-slate-300`} />;
}

function Boek({ label, titel, kernzin, tekst, verwijzing }) {
  return (
    <div className="rounded-r-xl border-l-4 border-hod-cyan bg-slate-50 px-5 py-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">{label}</p>
      {titel && <p className="mt-1 text-sm font-semibold text-slate-900">{titel}</p>}
      <p className="mt-2 text-lg italic leading-snug text-slate-900">{kernzin}</p>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">{tekst}</p>
      <p className="mt-2 text-xs text-slate-500">{verwijzing}</p>
    </div>
  );
}

function ThemaKaart({ b, open, onWissel }) {
  return (
    <div id={`thema-${b.themaId}`} className={`scroll-mt-28 rounded-xl border bg-card transition-colors ${open ? "border-indigo-300" : "border-slate-200"}`}>
      <button type="button" onClick={onWissel} aria-expanded={open} className="block w-full px-5 py-4 text-left">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <span className="text-base font-semibold text-slate-900">{b.naam}</span>
            {b.stap && <span className="ml-2 whitespace-nowrap rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">{b.stap}</span>}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{b.score ?? "–"}</span>
            <Stand id={b.positieId}>{b.positie}</Stand>
            <span aria-hidden="true" className={`ml-1 text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}>
              ▶
            </span>
          </div>
        </div>
        <div className="mt-3">
          <Balk score={b.score} norm={b.norm} positieId={b.positieId} hoog />
        </div>
        {b.overleg && <p className="mt-2 text-xs font-semibold text-red-600">{b.overleg}</p>}
      </button>
      {open && (
        <div className="border-t border-slate-100 px-5 pb-5 pt-4">
          <p className="mb-3 text-sm text-slate-500">{b.beschrijving}</p>
          <ol className="space-y-2">
            {b.stellingen.map((s) => (
              <li key={s.niveau} className="flex items-start gap-3 text-sm leading-relaxed">
                <span className="w-3 shrink-0 text-right font-semibold text-slate-400">{s.niveau}</span>
                <Teken stand={s.stand} />
                <span className={s.stand === "open" || s.stand === "nvt" ? "text-slate-400" : "text-slate-800"}>
                  {s.tekst} <span className={`ml-1 whitespace-nowrap text-xs ${s.verdeeld ? "font-semibold text-red-600" : "text-slate-500"}`}>{s.stemmen || s.standTekst}</span>
                </span>
              </li>
            ))}
          </ol>
          {b.actie ? (
            <div className="relative mt-4 rounded-lg bg-slate-50 py-3 pl-4 pr-16">
              <span className="absolute right-3 top-3 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white" title="Wat deze stap op de score van dit onderwerp oplevert">
                +{b.actie.winst}
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">{b.actie.kop}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-800">{b.actie.tekst}</p>
              {b.actie.concreet && <p className="mt-1 text-sm text-slate-500">{b.actie.concreet}</p>}
            </div>
          ) : (
            <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Alle treden staan. Houd dit vast en toets af en toe of het nog klopt.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** De route van Next11: klik op een stap voor wat het boek erover zegt en welke onderwerpen erbij horen. */
function Route({ b, ga }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="my-4">
      {b.stappen.map((s, i) => {
        const actief = open === s.nr;
        return (
          <div key={s.nr} className="relative pl-12">
            {i < b.stappen.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[17px] top-9 w-0.5 bg-slate-200" />}
            <span className="absolute left-0 top-1.5 flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-page" style={{ background: kleur(s.positieId) }}>
              {String(s.nr).padStart(2, "0")}
            </span>
            <button type="button" onClick={() => setOpen(actief ? null : s.nr)} aria-expanded={actief} className="grid w-full grid-cols-1 items-center gap-x-4 gap-y-1 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto]">
              <span>
                <span className="text-base font-semibold text-slate-900">{s.label.replace(/^\d+\s/, "")}</span>
                <span className="ml-2 text-sm text-slate-500">{s.titel}</span>
              </span>
              {s.score === null ? <span /> : <Balk score={s.score} norm={s.norm} positieId={s.positieId} />}
              <span className="flex items-baseline gap-2 sm:w-44 sm:justify-end">
                {s.score !== null && <span className="text-lg font-bold text-slate-900">{s.score}</span>}
                <Stand id={s.positieId}>{s.positie}</Stand>
              </span>
            </button>
            {actief && (
              <div className="mb-3 ml-2 mt-1 space-y-3">
                <Boek label={`Uit Next11 · stap ${s.label}`} kernzin={s.boek.kernzin} tekst={s.boek.tekst} verwijzing={`Lees verder in ${s.boek.verwijzing}.`} />
                {s.themas.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">Onderwerpen bij deze stap:</span>
                    {s.themas.map((naam, n) => (
                      <button key={naam} type="button" onClick={() => ga({ themaId: s.themaIds[n] })} className="rounded-full border border-slate-300 px-3 py-1 text-slate-700 hover:border-indigo-500 hover:text-indigo-700">
                        {naam} →
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Deze stap heeft geen eigen onderwerp in de scan.</p>
                )}
              </div>
            )}
          </div>
        );
      })}
      <p className="mt-2 text-xs text-slate-400">Klik op een stap voor wat Next11 erover zegt.</p>
    </div>
  );
}

/** Eén blok van het model. `ga` springt naar een onderdeel of onderwerp. */
function Blok({ b, ga }) {
  if (b.soort === "kop") return <h3 className="mb-2 mt-7 text-lg font-semibold text-indigo-700">{b.tekst}</h3>;
  if (b.soort === "alinea") {
    if (b.label)
      return (
        <p className="mb-2 mt-4 text-sm leading-relaxed text-slate-700">
          <strong className="block text-slate-900">{b.label}</strong>
          {b.tekst}
        </p>
      );
    const stijl = { lead: "text-lg font-semibold leading-snug text-slate-900", noot: "text-sm italic text-slate-500", waarschuwing: "text-sm text-amber-700" }[b.stijl] ?? "text-base leading-relaxed text-slate-700";
    return <p className={`mb-3 ${stijl}`}>{b.tekst}</p>;
  }
  if (b.soort === "lijst")
    return (
      <ul className="mb-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
        {b.items.map((i, n) => (
          <li key={n}>{i}</li>
        ))}
      </ul>
    );
  if (b.soort === "tabel")
    return (
      <div className="mb-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              {b.kolommen.map((k) => (
                <th key={k} className="px-3 py-2 font-semibold first:pl-0">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rijen.map((r, n) => (
              <tr key={n} className="border-b border-slate-100">
                {r.map((c, m) => (
                  <td key={m} className={`px-3 py-2 first:pl-0 ${m === 0 ? "text-slate-800" : "text-slate-600"}`}>
                    {c}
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
      <div className="my-4 grid gap-4 md:grid-cols-2">
        {b.groepen.map((g) => (
          <div key={g.naam}>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-700">{g.naam}</p>
            <div className="space-y-2">
              {g.onderdelen.map((o) => (
                <button key={o.naam} type="button" onClick={() => ga({ onderdeel: o.naam })} className="block w-full rounded-r-lg border border-l-4 border-slate-200 border-l-indigo-600 bg-card px-4 py-3 text-left hover:border-indigo-500">
                  <span className="block text-sm font-semibold text-slate-900">{o.naam}</span>
                  <span className="block text-sm leading-snug text-slate-600">{o.beschrijving}</span>
                  <span className="mt-1 block text-xs text-indigo-700">{o.themas.join(" · ")}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  if (b.soort === "treden")
    return (
      <div className="my-4 grid grid-cols-2 items-end gap-2 sm:grid-cols-5">
        {b.treden.map((t) => {
          const norm = t.punten === b.norm;
          return (
            <div key={t.niveau} className={`rounded-lg border border-t-4 px-3 py-2.5 ${norm ? "border-slate-300 border-t-hod-cyan bg-indigo-50" : "border-slate-200 border-t-indigo-300 bg-slate-50"}`} style={{ marginTop: (5 - t.niveau) * 8 }}>
              <span className="float-right text-sm font-bold text-indigo-700">{t.punten}</span>
              <p className="text-sm font-semibold text-slate-900">
                {t.niveau} · {t.naam}
              </p>
              <p className="mt-1 text-xs leading-snug text-slate-600">{t.beschrijving}</p>
              {norm && <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700">de norm</p>}
            </div>
          );
        })}
      </div>
    );
  if (b.soort === "scorebalken") {
    const groepen = [...new Set(b.rijen.map((r) => r.groep))];
    return (
      <div className="my-4">
        {groepen.map((g) => (
          <div key={g} className="mb-2">
            <p className="mb-1 mt-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-700">{g}</p>
            {b.rijen
              .filter((r) => r.groep === g)
              .map((r) => (
                <button key={r.naam} type="button" onClick={() => ga({ asId: r.asId })} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-lg px-2 py-2 text-left hover:bg-slate-50 sm:grid-cols-[minmax(0,14rem)_1fr_auto]">
                  <span className="truncate text-sm font-semibold text-slate-800">{r.naam}</span>
                  <span className="order-3 col-span-2 sm:order-none sm:col-span-1">
                    <Balk score={r.score} norm={r.norm} positieId={r.positieId} mediaan={r.mediaan} hoog />
                  </span>
                  <span className="flex items-baseline gap-2 sm:w-44 sm:justify-end">
                    <span className="text-lg font-bold text-slate-900">{r.score ?? "–"}</span>
                    <Stand id={r.positieId}>{r.positie}</Stand>
                  </span>
                </button>
              ))}
          </div>
        ))}
        <p className="mt-1 text-xs text-slate-400">De streep is de norm. Klik op een onderdeel om het te openen.</p>
      </div>
    );
  }
  if (b.soort === "radar") {
    const svg = radarSvg({ assen: b.assen, titel: b.titel }, { kleuren: RADAR_KLEUREN.scherm, lettertype: "inherit" });
    return (
      <div className="mx-auto my-4 max-w-2xl">
        <div dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-center text-xs text-slate-500">{b.legenda.join(" · ")}</p>
      </div>
    );
  }
  if (b.soort === "eensheid") {
    const nummer = new Map(b.rollen.map((r, i) => [r, i + 1]));
    return (
      <div className="my-4">
        {b.rijen.map((r) => (
          <button key={r.naam} type="button" onClick={() => ga({ themaId: r.themaId })} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50 sm:grid-cols-[minmax(0,15rem)_1fr_auto]">
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-800">{r.naam}</span>
              <span className="block text-xs text-slate-500">{r.onderdeel}</span>
            </span>
            <span className="relative order-3 col-span-2 mx-2 h-4 rounded-full bg-slate-100 sm:order-none sm:col-span-1">
              <span className="absolute top-1 h-2 rounded-full bg-indigo-300" style={{ left: `${r.laagste}%`, width: `${Math.max(r.hoogste - r.laagste, 1)}%` }} />
              {r.perRol.map((p) => (
                <span key={p.rol} title={`${p.rol}: ${p.score}`} className="absolute top-0 -ml-2 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-page" style={{ left: `${p.score}%` }}>
                  {nummer.get(p.rol)}
                </span>
              ))}
            </span>
            <span className="whitespace-nowrap text-xs font-semibold sm:w-36 sm:text-right" style={{ color: OORDEEL[r.oordeel] }}>
              {r.oordeelTekst}
            </span>
          </button>
        ))}
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          {b.rollen.map((r, i) => (
            <span key={r} className="flex items-center gap-1.5">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-page">{i + 1}</span>
              {r}
            </span>
          ))}
          <span className="italic">van 0 (links) tot 100 (rechts)</span>
        </p>
      </div>
    );
  }
  if (b.soort === "route") return <Route b={b} ga={ga} />;
  if (b.soort === "boekkader")
    return (
      <div className="my-4">
        <Boek label={b.stap} titel={b.titel} kernzin={b.kernzin} tekst={b.tekst} verwijzing={b.verwijzing} />
      </div>
    );
  if (b.soort === "acties")
    return (
      <div className="my-4 space-y-3">
        {b.items.map((i) => (
          <button key={i.nr} type="button" onClick={() => ga({ themaId: i.themaId })} className="relative flex w-full items-start gap-4 rounded-xl border border-slate-200 bg-card py-4 pl-4 pr-16 text-left hover:border-indigo-500">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">{i.nr}</span>
            <span className="min-w-0">
              <span className="block">
                <span className="text-base font-semibold text-slate-900">{i.titel}</span>
                <span className="ml-2 text-xs text-indigo-700">
                  {i.onderdeel}
                  {i.stap ? ` · ${i.stap}` : ""}
                </span>
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-slate-800">{i.tekst}</span>
              {i.concreet && <span className="mt-1 block text-sm text-slate-500">{i.concreet}</span>}
            </span>
            <span className="absolute right-3 top-4 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">+{i.winst}</span>
          </button>
        ))}
      </div>
    );
  return null;
}

/** Het hoofdstuk "Per onderdeel": kies een onderdeel, en klap de onderwerpen open. */
function Onderdelen({ blokken, gekozen, kies, openThemas, wisselThema, ga }) {
  const inleiding = [];
  const delen = [];
  for (const b of blokken) {
    if (b.soort === "kop" && b.niveau === 2 && b.asId) delen.push({ kop: b, blokken: [] });
    else if (delen.length === 0) inleiding.push(b);
    else delen.at(-1).blokken.push(b);
  }
  const deel = delen.find((d) => d.kop.asId === gekozen) ?? delen[0];
  return (
    <div>
      {inleiding.map((b, n) => (
        <Blok key={n} b={b} ga={ga} />
      ))}
      <div className="my-4 flex flex-wrap gap-2" role="tablist" aria-label="Onderdelen">
        {delen.map((d) => {
          const actief = d === deel;
          return (
            <button key={d.kop.asId} type="button" role="tab" aria-selected={actief} onClick={() => kies(d.kop.asId)} className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${actief ? "border-indigo-600 bg-indigo-600 font-semibold text-white" : "border-slate-300 text-slate-700 hover:border-indigo-500"}`}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: kleur(d.kop.positieId) }} />
              {d.kop.naam}
              <span className={actief ? "font-bold" : "font-semibold text-slate-900"}>{d.kop.score ?? "–"}</span>
            </button>
          );
        })}
      </div>
      {deel && (
        <div>
          <h3 className="mb-2 mt-6 text-xl font-semibold text-slate-900">{deel.kop.tekst}</h3>
          <div className="space-y-3">
            {deel.blokken.map((b, n) =>
              b.soort === "themakaart" ? <ThemaKaart key={b.themaId} b={b} open={openThemas.has(b.themaId)} onWissel={() => wisselThema(b.themaId)} /> : <Blok key={n} b={b} ga={ga} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * @param {string} id          de organisatie
 * @param {function} [vooraf]  wordt afgewacht voordat het rapport wordt opgehaald (openstaande wijzigingen opslaan)
 * @param {string} [sleutel]   verandert als de kenmerken van de organisatie veranderen: dan opnieuw ophalen
 */
export default function RapportScherm({ id, vooraf, sleutel = "" }) {
  const [model, setModel] = useState(null);
  const [fout, setFout] = useState(false);
  const [bezig, setBezig] = useState(true);
  const [nr, setNr] = useState(0);
  const [onderdeel, setOnderdeel] = useState(null);
  const [openThemas, setOpenThemas] = useState(() => new Set());
  const [presenteren, setPresenteren] = useState(false);
  const top = useRef(null);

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
      if (themaId) setOpenThemas((s) => new Set(s).add(themaId));
      setNr(nrOnderdelen);
      // Na het tekenen naar het onderwerp, of anders naar de bovenkant van het hoofdstuk.
      setTimeout(() => (themaId ? document.getElementById(`thema-${themaId}`) : top.current)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    },
    [nrOnderdelen, themaNaarAs, asVanNaam]
  );

  const wisselThema = (themaId) =>
    setOpenThemas((s) => {
      const n = new Set(s);
      if (n.has(themaId)) n.delete(themaId);
      else n.add(themaId);
      return n;
    });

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
      <div className="mb-5 rounded-xl border border-slate-200 bg-card p-6 text-center shadow-sm">
        <p className="text-sm text-red-600">Het rapport kon niet worden geladen.</p>
        <button type="button" onClick={laad} className="mt-2 text-sm text-indigo-700 underline">
          Opnieuw proberen
        </button>
      </div>
    );
  }
  if (!model) return <p className="mb-5 rounded-xl border border-slate-200 bg-card px-6 py-12 text-center text-sm text-slate-400 shadow-sm">Het rapport wordt opgebouwd…</p>;

  const huidig = hoofdstukken[Math.min(nr, hoofdstukken.length - 1)];
  const knop = "rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-1.5 text-xs text-white shadow-sm transition-colors hover:bg-indigo-700";
  const stil = "rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40";

  const navigatie = (
    <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Hoofdstukken van het rapport">
      {hoofdstukken.map((h, n) => (
        <button key={n} type="button" role="tab" aria-selected={n === nr} onClick={() => naarHoofdstuk(n)} className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition-colors ${n === nr ? "border-indigo-600 bg-indigo-600 font-semibold text-white" : "border-slate-200 text-slate-600 hover:border-indigo-500 hover:text-indigo-700"}`}>
          <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${n === nr ? "bg-white/20" : "bg-slate-100"}`}>{n + 1}</span>
          {h.kop.kort ?? h.kop.tekst}
        </button>
      ))}
    </div>
  );

  const inhoud = huidig && (
    <div>
      <h2 className="mb-4 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">{huidig.kop.tekst}</h2>
      {huidig.kop.id === "onderdelen" ? (
        <Onderdelen blokken={huidig.blokken} gekozen={onderdeel} kies={setOnderdeel} openThemas={openThemas} wisselThema={wisselThema} ga={ga} />
      ) : (
        huidig.blokken.map((b, n) => <Blok key={n} b={b} ga={ga} />)
      )}
      <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-4">
        <button type="button" onClick={() => naarHoofdstuk(nr - 1)} disabled={nr === 0} className={stil}>
          ← Vorige
        </button>
        <span className="text-xs text-slate-500">
          {nr + 1} van {hoofdstukken.length}
        </span>
        <button type="button" onClick={() => naarHoofdstuk(nr + 1)} disabled={nr >= hoofdstukken.length - 1} className={nr >= hoofdstukken.length - 1 ? stil : knop}>
          Volgende →
        </button>
      </div>
    </div>
  );

  if (presenteren) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-page" role="dialog" aria-modal="true" aria-label={`Presentatie van het rapport van ${model.ondertitel}`}>
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-page/95 px-4 py-3 backdrop-blur sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2">
            <p className="mr-auto text-sm font-semibold text-slate-900">
              {model.titel} <span className="font-normal text-slate-500">· {model.ondertitel}</span>
            </p>
            <button type="button" onClick={() => setPresenteren(false)} className={stil}>
              ✕ Sluiten (Esc)
            </button>
          </div>
          <div className="mx-auto mt-3 max-w-6xl">{navigatie}</div>
        </div>
        <div ref={top} className="mx-auto max-w-6xl px-4 py-8 sm:px-8" style={{ zoom: 1.15 }}>
          {inhoud}
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className="mb-5 scroll-mt-4 rounded-xl border border-slate-200 bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-xs text-slate-500">
          Het rapport van {model.ondertitel}. Klik door de hoofdstukken, of presenteer het op het scherm. De organisatie ziet dit niet in de tool: jij laat het zien of geeft het door.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setPresenteren(true)} className={knop}>
            ▶ Presenteren
          </button>
          <DownloadKnop href={`/api/clients/${id}/report-volwassenheid-pdf`} className={stil}>
            ⬇ PDF
          </DownloadKnop>
          <DownloadKnop href={`/api/clients/${id}/report-volwassenheid`} className={stil}>
            ⬇ Word
          </DownloadKnop>
          <button type="button" onClick={laad} disabled={bezig} className={stil} title="Het rapport opnieuw opbouwen met de laatste antwoorden">
            {bezig ? "Laden…" : "↻"}
          </button>
        </div>
      </div>
      <div className="mb-6">{navigatie}</div>
      {inhoud}
    </div>
  );
}
