import { opmaak } from "../../src/onderbouwing.js";

// Toont de blokken van het document "Werking en onderbouwing" (src/onderbouwing.js) in de huisstijl.

function Tekst({ children }) {
  return opmaak(children).map((d, i) =>
    d.soort === "vet" ? (
      <strong key={i} className="font-semibold text-slate-900">
        {d.tekst}
      </strong>
    ) : d.soort === "link" ? (
      <a key={i} href={d.href} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:decoration-indigo-700">
        {d.tekst}
      </a>
    ) : (
      <span key={i}>{d.tekst}</span>
    )
  );
}

function Blok({ blok }) {
  switch (blok.soort) {
    case "p":
      return (
        <p className="leading-relaxed">
          <Tekst>{blok.tekst}</Tekst>
        </p>
      );
    case "kop":
      return <h3 className="pt-3 text-lg font-bold text-indigo-700">{blok.tekst}</h3>;
    case "kader":
      return (
        <p className="rounded-r-lg border-l-4 border-hod-violet bg-indigo-50 px-5 py-4 text-lg font-medium leading-relaxed text-slate-900">
          <Tekst>{blok.tekst}</Tekst>
        </p>
      );
    case "lijst":
      return (
        <ul className="space-y-2.5">
          {blok.punten.map((p, i) => (
            <li key={i} className="flex gap-3 leading-relaxed">
              <span aria-hidden className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-hod-violet" />
              <span>
                <Tekst>{p}</Tekst>
              </span>
            </li>
          ))}
        </ul>
      );
    case "stappen":
      return (
        <ol className="space-y-3">
          {blok.punten.map((p, i) => (
            <li key={i} className="flex gap-3 leading-relaxed">
              <span aria-hidden className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-hod-violet text-sm font-semibold text-white">
                {i + 1}
              </span>
              <span>
                <Tekst>{p}</Tekst>
              </span>
            </li>
          ))}
        </ol>
      );
    case "formule":
      return (
        <p className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-5 py-4 text-sm font-medium text-slate-900">
          <span className="rounded-full bg-hod-violet px-3 py-1 text-white">{blok.uitkomst}</span>
          <span aria-hidden>=</span>
          {blok.delen.map((d, i) => (
            <span key={d} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden>×</span>}
              <span className="rounded-full border border-indigo-200 bg-white px-3 py-1">{d}</span>
            </span>
          ))}
        </p>
      );
    case "tabel": {
      const smal = new Set(blok.smal ?? []);
      return (
        <div className="kaart overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-indigo-50 text-slate-900">
                {blok.kop.map((k, i) => (
                  <th key={i} scope="col" className={"px-4 py-3 font-semibold" + (smal.has(i) ? " whitespace-nowrap" : "")}>
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {blok.rijen.map((r, i) => (
                <tr key={i} className="border-t border-slate-200 even:bg-slate-50">
                  {r.map((c, j) => (
                    <td key={j} className={"px-4 py-3 align-top leading-relaxed" + (smal.has(j) ? " whitespace-nowrap" : "")}>
                      <Tekst>{c}</Tekst>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    default:
      return null;
  }
}

export default function Onderbouwing({ hoofdstukken }) {
  return hoofdstukken.map((h, i) => (
    <section key={h.id} id={h.id} className="scroll-mt-24 space-y-4 border-t border-slate-200 pt-10 first:border-t-0 first:pt-0">
      <h2 className="flex items-center gap-3 text-2xl font-bold text-indigo-800 sm:text-3xl">
        <span aria-hidden className="cijfer">
          {i + 1}
        </span>
        {h.titel}
      </h2>
      {h.blokken.map((b, j) => (
        <Blok key={j} blok={b} />
      ))}
    </section>
  ));
}
