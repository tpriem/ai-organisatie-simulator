"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ASSEN, nietNodig } from "../../../../src/volwassenheid.js";
import { FEITEN } from "../../../../src/feiten.js";
import HodLogo from "@/components/HodLogo";

// De pagina die een invuller via zijn persoonlijke link ziet. Alleen de vragen: geen resultaten,
// geen andere gegevens. Antwoorden worden direct opgeslagen; "Versturen" markeert ze als klaar.
//
// Eén vraag per scherm. Bovenaan staat hoe ver de invuller is, een antwoord kiezen brengt hem vanzelf
// naar de volgende vraag, en aan het eind staat een overzicht van waaruit hij verstuurt. De lijst past
// zich aan: wat volgens de antwoorden nog niet speelt, komt niet langs (zie nietNodig).

const TOTAAL = ASSEN.reduce((s, a) => s + a.themas.reduce((t, th) => t + th.stellingen.length, 0), 0);

// De vier antwoorden op een stelling, in de volgorde van de toetsen 1 tot en met 4.
const KEUZES = [
  { waarde: "nee", label: "Nee", uitleg: "Het is er niet", tint: "bg-red-100 text-red-700", pad: "M6 6l8 8M14 6l-8 8" },
  { waarde: "deels", label: "Deels", uitleg: "Voor een deel, of in de maak", tint: "bg-amber-100 text-amber-700", pad: "M5 10h10" },
  { waarde: "ja", label: "Ja", uitleg: "Het klopt grotendeels", tint: "bg-emerald-100 text-emerald-700", pad: "M5 10.5l3.5 3.5L15 7" },
  { waarde: "nvt", label: "N.v.t.", uitleg: "Niet van toepassing", tint: "bg-slate-100 text-slate-600", pad: "M6 14L14 6" },
];

function datum(iso) {
  try {
    return new Date(iso).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return iso;
  }
}

function Icoon({ pad, className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={pad} />
    </svg>
  );
}

// Een antwoord op een stelling: een grote tegel met een teken, het woord en wat het betekent.
function Tegel({ keuze, toets, gekozen, onKies }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={gekozen}
      onClick={onKies}
      className={`group relative flex flex-col items-start gap-3 rounded-lg border-2 p-4 text-left transition-all sm:p-5 ${
        gekozen ? "border-indigo-600 bg-indigo-50 shadow-kaart" : "border-slate-200 bg-card hover:border-indigo-400 hover:shadow-kaart"
      }`}
    >
      <span className="flex w-full items-center justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-full ${keuze.tint}`}>
          <Icoon pad={keuze.pad} />
        </span>
        <span aria-hidden="true" className={`hidden h-6 w-6 items-center justify-center rounded border text-xs font-semibold sm:flex ${gekozen ? "border-indigo-300 text-indigo-700" : "border-slate-200 text-slate-400"}`}>
          {toets}
        </span>
      </span>
      <span>
        <span className="block font-display text-lg font-bold text-slate-900">{keuze.label}</span>
        <span className="mt-0.5 block text-sm leading-snug text-slate-600">{keuze.uitleg}</span>
      </span>
    </button>
  );
}

// Een antwoord op een feitenvraag: een brede regel, want de antwoorden zijn hier zinnen.
function Regel({ tekst, toets, gekozen, onKies }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={gekozen}
      onClick={onKies}
      className={`flex w-full items-center gap-3 rounded-lg border-2 px-4 py-3.5 text-left transition-all ${
        gekozen ? "border-indigo-600 bg-indigo-50 shadow-kaart" : "border-slate-200 bg-card hover:border-indigo-400 hover:shadow-kaart"
      }`}
    >
      <span aria-hidden="true" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${gekozen ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"}`}>
        {gekozen ? <Icoon pad="M5 10.5l3.5 3.5L15 7" className="h-4 w-4" /> : toets}
      </span>
      <span className="text-base font-medium text-slate-900">{tekst}</span>
    </button>
  );
}

function KopieerKnop({ tekst }) {
  const [gedaan, setGedaan] = useState(false);
  async function kopieer() {
    try {
      await navigator.clipboard.writeText(tekst);
      setGedaan(true);
      setTimeout(() => setGedaan(false), 2500);
    } catch {
      // Zonder toegang tot het klembord blijft de link zichtbaar om met de hand te kopiëren.
    }
  }
  return (
    <button type="button" onClick={kopieer} className="shrink-0 rounded-lg border border-slate-300 bg-card px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-500 hover:text-indigo-700">
      {gedaan ? "✓ Gekopieerd" : "Kopieer"}
    </button>
  );
}

function Collega({ url, organisatie }) {
  if (!url) return null;
  return (
    <div className="kaart mt-5 p-6">
      <p className="etiket">Samen invullen</p>
      <h2 className="mt-2 text-lg font-bold text-slate-900">Collega&apos;s laten meedoen</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
        Het beeld wordt beter als meer mensen invullen, bij voorkeur uit verschillende rollen. Stuur de link hieronder door: iedereen krijgt een eigen vragenlijst en alle
        antwoorden komen bij {organisatie} terecht. De link in uw adresbalk is persoonlijk; stuur die niet door.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 break-all rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 font-mono text-xs text-slate-800">{url}</p>
        <KopieerKnop tekst={url} />
      </div>
    </div>
  );
}

export default function Invullen({ token }) {
  const [fase, setFase] = useState("laden"); // laden | ongeldig | klaar
  const [info, setInfo] = useState(null);
  const [antwoorden, setAntwoorden] = useState({});
  const [status, setStatus] = useState("nieuw");
  const [opslaan, setOpslaan] = useState("");
  const [vraagBevestiging, setVraagBevestiging] = useState(false);
  // Waar de invuller is: "welkom", "overzicht", "bedankt" of het id van een vraag.
  const [plek, setPlek] = useState("welkom");
  const laatste = useRef({});
  // De feitenvragen (src/feiten.js): { vraag: gekozen antwoord }. Worden samen met de antwoorden bewaard.
  const [feiten, setFeiten] = useState({});
  const laatsteFeiten = useRef({});
  const timer = useRef(null);
  const doorTimer = useRef(null);
  const wacht = useRef(false);
  const kop = useRef(null);
  const url = `/api/invullen/${encodeURIComponent(token)}`;

  useEffect(() => {
    let leeft = true;
    fetch(url, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (!leeft) return;
        setInfo(d);
        laatste.current = d.antwoorden ?? {};
        setAntwoorden(d.antwoorden ?? {});
        laatsteFeiten.current = d.feiten ?? {};
        setFeiten(d.feiten ?? {});
        setStatus(d.status);
        setPlek(d.status === "ingediend" ? "bedankt" : "welkom");
        setFase("klaar");
      })
      .catch(() => leeft && setFase("ongeldig"));
    return () => {
      leeft = false;
    };
  }, [url]);

  const stuur = useCallback(
    async (nieuweStatus, antw) => {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ antwoorden: antw, feiten: laatsteFeiten.current, status: nieuweStatus }),
        keepalive: true,
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    [url]
  );

  function straksOpslaan() {
    setOpslaan("Opslaan…");
    wacht.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        await stuur("bezig", laatste.current);
        wacht.current = false;
        setOpslaan("Opgeslagen");
      } catch {
        setOpslaan("Opslaan mislukt, probeer het opnieuw");
      }
    }, 800);
  }

  // Sluit de gebruiker de pagina terwijl er nog iets wacht, dan toch opslaan.
  useEffect(() => {
    const flush = () => {
      if (wacht.current) {
        clearTimeout(timer.current);
        stuur("bezig", laatste.current).catch(() => {});
      }
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [stuur]);

  // De lijst past zich aan: zegt de invuller bij een stelling dat de organisatie iets niet of maar deels
  // kan, dan zijn de verdergaande stellingen van dat thema niet meer nodig (zie nietNodig). Die komen
  // niet langs, tenzij ze al beantwoord zijn.
  const stappen = useMemo(() => {
    const uit = FEITEN.map((f) => ({ soort: "feit", id: `feit:${f.id}`, deel: "feiten", feit: f }));
    for (const as of ASSEN) {
      for (const th of as.themas) {
        const over = nietNodig(th, antwoorden);
        for (const st of th.stellingen) {
          if (over.has(st.id) && !antwoorden[st.id]) continue;
          uit.push({ soort: "stelling", id: `st:${st.id}`, deel: as.id, as, thema: th, stelling: st });
        }
      }
    }
    return uit;
  }, [antwoorden]);
  const stappenNu = useRef(stappen);
  stappenNu.current = stappen;

  const beantwoord = useCallback((s) => (s.soort === "feit" ? Boolean(feiten[s.feit.id]) : Boolean(antwoorden[s.stelling.id])), [feiten, antwoorden]);

  // De delen van de lijst: eerst de feiten, dan de acht onderdelen. Voor de balk bovenaan en het overzicht.
  const delen = useMemo(() => {
    const lijst = [{ id: "feiten", naam: "Feiten", uitleg: "Wat er in uw organisatie is" }, ...ASSEN.map((a) => ({ id: a.id, naam: a.naam, uitleg: a.beschrijving }))];
    return lijst.map((d) => {
      const eigen = stappen.filter((s) => s.deel === d.id);
      return { ...d, stappen: eigen, klaar: eigen.filter(beantwoord).length };
    });
  }, [stappen, beantwoord]);

  const aantalKlaar = useMemo(() => stappen.filter(beantwoord).length, [stappen, beantwoord]);
  const stellingenKlaar = useMemo(() => Object.keys(antwoorden).length, [antwoorden]);
  const open = stappen.length - aantalKlaar;
  const nietGevraagd = TOTAAL - stappen.filter((s) => s.soort === "stelling").length;

  const ga = useCallback((naar) => {
    clearTimeout(doorTimer.current);
    setVraagBevestiging(false);
    setPlek(naar);
  }, []);

  // Na een wissel van scherm: terug naar boven, en de kop krijgt de aandacht van een schermlezer.
  const eersteKeer = useRef(true);
  useEffect(() => {
    if (fase !== "klaar") return;
    if (eersteKeer.current) {
      eersteKeer.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    kop.current?.focus({ preventScroll: true });
  }, [plek, fase]);

  const volgendeNa = useCallback(
    (id) => {
      const lijst = stappenNu.current;
      const i = lijst.findIndex((s) => s.id === id);
      ga(i === -1 || i + 1 >= lijst.length ? "overzicht" : lijst[i + 1].id);
    },
    [ga]
  );
  const vorigeVoor = useCallback(
    (id) => {
      const lijst = stappenNu.current;
      const i = id === "overzicht" ? lijst.length : lijst.findIndex((s) => s.id === id);
      ga(i <= 0 ? "welkom" : lijst[i - 1].id);
    },
    [ga]
  );

  // Een antwoord kiezen bewaart het en brengt de invuller na een tel naar de volgende vraag. Nog eens
  // op hetzelfde antwoord klikken haalt het weg.
  function kies(stap, waarde) {
    clearTimeout(doorTimer.current);
    if (stap.soort === "feit") {
      const volgende = { ...laatsteFeiten.current };
      if (waarde === null) delete volgende[stap.feit.id];
      else volgende[stap.feit.id] = waarde;
      laatsteFeiten.current = volgende;
      setFeiten(volgende);
    } else {
      const volgende = { ...laatste.current };
      if (waarde === null) delete volgende[stap.stelling.id];
      else volgende[stap.stelling.id] = waarde;
      laatste.current = volgende;
      setAntwoorden(volgende);
    }
    straksOpslaan();
    if (waarde !== null) doorTimer.current = setTimeout(() => volgendeNa(stap.id), 380);
  }
  const kiesNu = useRef(kies);
  kiesNu.current = kies;

  const huidig = stappen.find((s) => s.id === plek) ?? null;
  const huidigNu = useRef(huidig);
  huidigNu.current = huidig;

  // Het toetsenbord: een cijfer kiest een antwoord, de pijlen bladeren.
  useEffect(() => {
    function toets(e) {
      const stap = huidigNu.current;
      if (!stap || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(input|textarea|select)$/i.test(e.target?.tagName ?? "")) return;
      if (e.key === "ArrowLeft") return vorigeVoor(stap.id);
      if (e.key === "ArrowRight") return volgendeNa(stap.id);
      const nr = Number(e.key);
      if (!Number.isInteger(nr) || nr < 1) return;
      const keuzes = stap.soort === "feit" ? stap.feit.opties.map((o) => o.id) : KEUZES.map((k) => k.waarde);
      if (nr <= keuzes.length) kiesNu.current(stap, keuzes[nr - 1]);
    }
    window.addEventListener("keydown", toets);
    return () => window.removeEventListener("keydown", toets);
  }, [volgendeNa, vorigeVoor]);

  useEffect(() => () => clearTimeout(doorTimer.current), []);

  async function versturen() {
    setOpslaan("Versturen…");
    clearTimeout(timer.current);
    try {
      const uit = await stuur("ingediend", laatste.current);
      wacht.current = false;
      setStatus(uit.status);
      setInfo((i) => ({ ...i, ingediendOp: uit.bijgewerktOp }));
      setOpslaan("");
      ga("bedankt");
    } catch {
      setOpslaan("Versturen mislukt, probeer het opnieuw");
    }
  }

  if (fase === "laden") return <Omhulsel><p className="py-16 text-center text-slate-500">Laden…</p></Omhulsel>;
  if (fase === "ongeldig") {
    return (
      <Omhulsel>
        <div className="kaart p-8 text-center sm:p-10">
          <h1 className="text-2xl font-bold text-indigo-800">Deze link is niet (meer) geldig</h1>
          <p className="mx-auto mt-3 max-w-md leading-relaxed text-slate-600">
            De link is verlopen of ingetrokken, of niet goed overgenomen. Vraag uw contactpersoon bij House of Digital om een nieuwe link.
          </p>
        </div>
      </Omhulsel>
    );
  }

  const ingediend = status === "ingediend";
  const eersteOpen = stappen.find((s) => !beantwoord(s));
  const index = huidig ? stappen.indexOf(huidig) : -1;
  const deelNu = huidig ? delen.find((d) => d.id === huidig.deel) : null;

  // ---- Bedankt: na het versturen ----
  if (plek === "bedankt") {
    return (
      <Omhulsel>
        <div className="kaart inkomen border-l-4 border-l-emerald-500 p-6 sm:p-10">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Icoon pad="M5 10.5l3.5 3.5L15 7" className="h-6 w-6" />
          </span>
          <h1 ref={kop} tabIndex={-1} className="mt-5 text-2xl font-bold text-indigo-800 outline-none sm:text-3xl">
            Bedankt, uw antwoorden zijn verstuurd
          </h1>
          <p className="mt-3 leading-relaxed text-slate-600">
            U hoeft verder niets te doen. Wilt u iets aanpassen, dan kan dat nog tot {datum(info.verlooptOp)}. Wijzigingen worden direct opgeslagen.
          </p>
          <button type="button" onClick={() => ga("overzicht")} className="knop-rand mt-6">
            Antwoorden bekijken of aanpassen
          </button>
        </div>
        <Collega url={info.collegaUrl} organisatie={info.organisatie} />
      </Omhulsel>
    );
  }

  // ---- Welkom: wat de invuller te wachten staat ----
  if (plek === "welkom" || (!huidig && plek !== "overzicht")) {
    const begonnen = aantalKlaar > 0;
    return (
      <Omhulsel>
        <div className="kaart inkomen overflow-hidden">
          <div className="bg-indigo-100 px-6 py-8 sm:px-10 sm:py-10">
            <p className="etiket">AI-volwassenheidsscan</p>
            <h1 ref={kop} tabIndex={-1} className="mt-3 text-3xl font-bold tracking-tight text-indigo-800 outline-none sm:text-4xl">
              Hoe ver is {info.organisatie} met AI?
            </h1>
            <p className="mt-3 text-slate-700">
              U vult in als <span className="font-semibold text-slate-900">{info.rolNaam}</span>
              {info.label ? ` (${info.label})` : ""}.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="pil bg-white">± 20 tot 45 minuten</span>
              <span className="pil bg-white">{FEITEN.length} feitenvragen</span>
              <span className="pil bg-white">Hooguit {TOTAAL} stellingen</span>
            </div>
          </div>
          <div className="px-6 py-8 sm:px-10">
            <ol className="space-y-5">
              <li className="flex gap-4">
                <span className="cijfer">1</span>
                <div>
                  <p className="font-semibold text-slate-900">Eén vraag per scherm</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
                    Bij een stelling kiest u ja, deels, nee of niet van toepassing. Weet u het niet, sla de stelling dan over. Er zijn geen goede of foute antwoorden.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="cijfer">2</span>
                <div>
                  <p className="font-semibold text-slate-900">De lijst past zich aan</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600">Is iets er nog niet, dan slaan we de verdergaande stellingen over dat onderwerp over.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="cijfer">3</span>
                <div>
                  <p className="font-semibold text-slate-900">Stoppen en later verdergaan kan</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600">Uw antwoorden worden steeds bewaard. U gaat verder met dezelfde link.</p>
                </div>
              </li>
            </ol>
            <p className="mt-6 text-sm leading-relaxed text-slate-500">De antwoorden worden per rol verwerkt en niet per persoon getoond.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => ga(eersteOpen ? eersteOpen.id : "overzicht")} className="knop">
                {begonnen ? "Verdergaan waar u was" : "Beginnen"}
              </button>
              {begonnen && (
                <button type="button" onClick={() => ga("overzicht")} className="knop-rand">
                  Naar het overzicht
                </button>
              )}
            </div>
            {begonnen && (
              <p className="mt-3 text-sm text-slate-500">
                {aantalKlaar} van {stappen.length} vragen beantwoord.
              </p>
            )}
          </div>
        </div>
        <Collega url={info.collegaUrl} organisatie={info.organisatie} />
      </Omhulsel>
    );
  }

  // De balk bovenaan: hoe ver de invuller is, per deel van de lijst.
  const voortgang = (
    <div className="mb-5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold text-slate-900">{huidig ? `Vraag ${index + 1} van ${stappen.length}` : "Overzicht"}</span>
        <span className="text-slate-500" aria-live="polite">
          {opslaan}
        </span>
      </div>
      <div className="mt-2 flex gap-1">
        {delen.map((d) => {
          const deel = d.stappen.length > 0 ? d.klaar / d.stappen.length : 1;
          const hier = deelNu?.id === d.id;
          const doel = d.stappen.find((s) => !beantwoord(s)) ?? d.stappen[0];
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => doel && ga(doel.id)}
              disabled={!doel}
              title={`${d.naam}: ${d.klaar} van ${d.stappen.length} beantwoord`}
              aria-label={`Naar ${d.naam}: ${d.klaar} van ${d.stappen.length} beantwoord`}
              aria-current={hier ? "step" : undefined}
              className="group flex-1 py-1.5"
            >
              <span className={`block h-2 overflow-hidden rounded-full transition-colors ${hier ? "bg-indigo-200" : "bg-slate-200 group-hover:bg-indigo-200"}`}>
                <span className="block h-2 rounded-full bg-gradient-to-r from-hod-violet to-hod-lilac transition-all" style={{ width: `${Math.round(deel * 100)}%` }} />
              </span>
            </button>
          );
        })}
      </div>
      {deelNu && (
        <p className="mt-1 text-xs text-slate-500">
          Deel {delen.indexOf(deelNu) + 1} van {delen.length}: <span className="font-semibold text-slate-700">{deelNu.naam}</span>
        </p>
      )}
    </div>
  );

  // ---- Overzicht: wat er is ingevuld, en versturen ----
  if (!huidig) {
    return (
      <Omhulsel>
        {voortgang}
        <div className="kaart inkomen p-6 sm:p-10">
          <p className="etiket">Overzicht</p>
          <h1 ref={kop} tabIndex={-1} className="mt-3 text-2xl font-bold text-indigo-800 outline-none sm:text-3xl">
            {open === 0 ? "Alles is beantwoord" : `Nog ${open} ${open === 1 ? "vraag" : "vragen"} open`}
          </h1>
          <p className="mt-2 leading-relaxed text-slate-600">
            {aantalKlaar} van {stappen.length} vragen beantwoord. Kies een deel om antwoorden te bekijken of aan te vullen.
            {nietGevraagd > 0 && ` De lijst sloeg ${nietGevraagd} ${nietGevraagd === 1 ? "stelling" : "stellingen"} over die volgens uw antwoorden nog niet spelen.`}
          </p>
          <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {delen.map((d) => {
              const af = d.klaar === d.stappen.length;
              const doel = d.stappen.find((s) => !beantwoord(s)) ?? d.stappen[0];
              return (
                <li key={d.id} className="flex items-center gap-3 py-3">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${af ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
                    <Icoon pad={af ? "M5 10.5l3.5 3.5L15 7" : "M6 10h8"} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-900">{d.naam}</span>
                    <span className="block text-sm text-slate-500">
                      {d.klaar} van {d.stappen.length} beantwoord
                    </span>
                  </span>
                  {doel && (
                    <button type="button" onClick={() => ga(doel.id)} className="shrink-0 rounded-lg border border-slate-300 bg-card px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-500 hover:text-indigo-700">
                      {af ? "Bekijken" : "Aanvullen"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-8">
            {vraagBevestiging ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
                <p className="text-slate-800">
                  U heeft nog {open} {open === 1 ? "vraag" : "vragen"} niet beantwoord. Een lege stelling telt voor uw antwoord niet mee. Toch versturen?
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="button" onClick={versturen} className="knop">
                    Ja, versturen
                  </button>
                  <button type="button" onClick={() => setVraagBevestiging(false)} className="knop-rand">
                    Terug
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-slate-600">{ingediend ? "Uw antwoorden zijn verstuurd. U kunt ze nog aanpassen en opnieuw versturen." : "Klaar? Verstuur uw antwoorden."}</p>
                <button type="button" onClick={() => (open > 0 ? setVraagBevestiging(true) : versturen())} disabled={stellingenKlaar === 0} className="knop">
                  {ingediend ? "Opnieuw versturen" : "Versturen"}
                </button>
              </div>
            )}
          </div>
        </div>
        <button type="button" onClick={() => vorigeVoor("overzicht")} className="mt-4 text-sm font-semibold text-slate-600 underline-offset-2 hover:text-indigo-700 hover:underline">
          ← Terug naar de laatste vraag
        </button>
        <Collega url={info.collegaUrl} organisatie={info.organisatie} />
      </Omhulsel>
    );
  }

  // ---- Eén vraag ----
  const isFeit = huidig.soort === "feit";
  const waarde = isFeit ? feiten[huidig.feit.id] ?? null : antwoorden[huidig.stelling.id] ?? null;
  const vraag = isFeit ? huidig.feit.vraag : huidig.stelling.tekst;

  return (
    <Omhulsel>
      {voortgang}
      <div key={huidig.id} className="kaart inkomen p-6 sm:p-10">
        <p className="etiket">{isFeit ? "Eerst een paar feiten" : `${huidig.as.naam} · ${huidig.thema.naam}`}</p>
        <h1 ref={kop} tabIndex={-1} className="mt-4 text-xl font-bold leading-snug text-slate-900 outline-none sm:text-2xl">
          {vraag}
        </h1>

        {isFeit ? (
          <div className="mt-7 space-y-2.5" role="radiogroup" aria-label={vraag}>
            {huidig.feit.opties.map((o, i) => (
              <Regel key={o.id} tekst={o.tekst} toets={i + 1} gekozen={waarde === o.id} onKies={() => kies(huidig, waarde === o.id ? null : o.id)} />
            ))}
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4" role="radiogroup" aria-label={vraag}>
            {KEUZES.map((k, i) => (
              <Tegel key={k.waarde} keuze={k} toets={i + 1} gekozen={waarde === k.waarde} onKies={() => kies(huidig, waarde === k.waarde ? null : k.waarde)} />
            ))}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <button type="button" onClick={() => vorigeVoor(huidig.id)} className="rounded-lg border border-slate-300 bg-card px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-500 hover:text-indigo-700">
            ← Vorige
          </button>
          <p className="hidden text-xs text-slate-400 sm:block">Kies met de toetsen 1 tot en met {isFeit ? huidig.feit.opties.length : KEUZES.length}, blader met de pijltjes</p>
          <button
            type="button"
            onClick={() => volgendeNa(huidig.id)}
            className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
              waarde ? "border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700" : "border-slate-300 bg-card text-slate-700 hover:border-indigo-500 hover:text-indigo-700"
            }`}
          >
            {waarde ? "Volgende →" : "Overslaan →"}
          </button>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <button type="button" onClick={() => ga("welkom")} className="font-semibold text-slate-600 underline-offset-2 hover:text-indigo-700 hover:underline">
          Uitleg
        </button>
        <button type="button" onClick={() => ga("overzicht")} className="font-semibold text-slate-600 underline-offset-2 hover:text-indigo-700 hover:underline">
          Overzicht en versturen
        </button>
      </div>
    </Omhulsel>
  );
}

function Omhulsel({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <header className="bg-hod-ink text-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <HodLogo licht priority className="h-5" />
          <span className="text-sm font-semibold">AI-volwassenheidsscan</span>
        </div>
        <div aria-hidden="true" className="h-[3px] bg-gradient-to-r from-hod-violet via-hod-lilac to-hod-cyan" />
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
