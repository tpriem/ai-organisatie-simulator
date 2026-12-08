import { getLocale, getDictionary } from "@/lib/i18n";
import SiteKop from "@/components/SiteKop";
import SiteVoet from "@/components/SiteVoet";
import Onderbouwing from "@/components/Onderbouwing";
import DownloadKnop from "@/components/DownloadKnop";
import { onderbouwing, ONDERBOUWING_TITEL, ONDERBOUWING_ONDERTITEL, ONDERBOUWING_VERSIE } from "../../../src/onderbouwing.js";

// Het document "Werking en onderbouwing": hoe de simulator werkt, hoe hij rekent en waarop hij is
// gebaseerd. De inhoud staat in src/onderbouwing.js en is ook als pdf te downloaden.

export const metadata = {
  title: { absolute: ONDERBOUWING_TITEL + " | " + ONDERBOUWING_ONDERTITEL },
  alternates: { canonical: "/onderbouwing" },
  description: "Hoe de simulator werkt, hoe hij rekent en op welke onderzoeken hij is gebaseerd. Voor directies en bestuurders.",
};

export default async function OnderbouwingPage() {
  const locale = await getLocale();
  const { nav, doc: t } = getDictionary(locale);
  const hoofdstukken = onderbouwing();

  return (
    <div className="flex-1 bg-page text-slate-900">
      <SiteKop locale={locale} path="/onderbouwing" nav={nav} />

      <main>
        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
          <div className="relative overflow-hidden rounded-2xl bg-indigo-100">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 hidden w-[26%] bg-gradient-to-br from-hod-ink via-indigo-900 to-hod-violet lg:block"
              style={{ clipPath: "polygon(34% 0, 100% 0, 100% 100%, 0 100%)" }}
            />
            <div className="relative px-6 py-12 sm:px-12 sm:py-16 lg:max-w-[72%]">
              <p className="etiket">{t.label}</p>
              <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-indigo-800 sm:text-5xl">{ONDERBOUWING_TITEL}.</h1>
              <p className="mt-3 text-lg font-semibold text-slate-800 sm:text-xl">{ONDERBOUWING_ONDERTITEL}</p>
              <p className="mt-4 max-w-2xl leading-relaxed text-slate-700">{t.intro}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <DownloadKnop href="/onderbouwing/pdf" bezigTekst={t.bezig} klaarTekst={t.klaar} foutTekst={t.fout} className="knop">
                  {t.download}
                </DownloadKnop>
                <a href="/contact" className="knop-rand">
                  {t.contact}
                </a>
                <span className="pil bg-white">
                  {t.versie} {ONDERBOUWING_VERSIE}
                  {locale !== "nl" ? " · " + t.taal : ""}
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[15rem_1fr]">
          <nav aria-label={t.inhoud} className="hidden lg:block">
            <div className="kaart sticky top-24 p-4">
              <p className="etiket px-2">{t.inhoud}</p>
              <ol className="mt-2 space-y-0.5 text-sm">
                {hoofdstukken.map((h, i) => (
                  <li key={h.id}>
                    <a href={"#" + h.id} className="flex gap-2 rounded-md px-2 py-1.5 font-medium text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700">
                      <span className="text-slate-400">{i + 1}</span>
                      {h.titel}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          <article className="min-w-0 space-y-10 text-slate-700">
            <Onderbouwing hoofdstukken={hoofdstukken} />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-hod-ink p-6 text-white sm:p-8">
              <div>
                <h2 className="text-xl font-bold">{t.slotKop}</h2>
                <p className="mt-1 text-sm text-white/85">{t.slotTekst}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <DownloadKnop
                  href="/onderbouwing/pdf"
                  bezigTekst={t.bezig}
                  klaarTekst={t.klaar}
                  foutTekst={t.fout}
                  className="rounded-lg border border-white bg-white px-5 py-2.5 text-sm font-semibold text-hod-ink transition-opacity hover:opacity-90"
                >
                  {t.download}
                </DownloadKnop>
                <a href="/contact" className="rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white">
                  {t.contact}
                </a>
              </div>
            </div>
          </article>
        </div>
      </main>

      <SiteVoet />
    </div>
  );
}
