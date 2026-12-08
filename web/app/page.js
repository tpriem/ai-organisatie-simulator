import { getLocale, getDictionary } from "@/lib/i18n";
import SiteKop from "@/components/SiteKop";
import SiteVoet from "@/components/SiteVoet";
import DownloadKnop from "@/components/DownloadKnop";

// De landingspagina, in de stijl van House of Digital: licht, met het donkerpaars als inkt en violet
// als merkkleur. De opbouw volgt de vragen van een bezoeker: wat is het, wat levert het op, hoe werkt het.

function OnderzoekKaart({ nr, title, children }) {
  return (
    <li className="kaart flex flex-col p-6">
      <span className="font-display text-2xl font-bold text-indigo-300">{nr}</span>
      <h3 className="mt-3 text-xl font-bold text-slate-900">{title}</h3>
      <p className="mt-2 leading-relaxed text-slate-600">{children}</p>
    </li>
  );
}

function StepRow({ nr, title, children }) {
  return (
    <li className="kaart flex gap-4 p-6">
      <span className="cijfer">{nr}</span>
      <div>
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        <p className="mt-1.5 leading-relaxed text-slate-600">{children}</p>
      </div>
    </li>
  );
}

const directRegel = "group flex items-center justify-between gap-6 border-b border-slate-200 py-3 font-semibold text-slate-800 transition-colors hover:text-indigo-700";

function DirectLink({ href, children }) {
  return (
    <a href={href} className={directRegel}>
      {children}
      <span aria-hidden className="text-indigo-600 transition-transform group-hover:translate-x-1">
        →
      </span>
    </a>
  );
}

// De titel en omschrijving komen uit app/layout.js; hier alleen het vaste adres van deze pagina.
export const metadata = { alternates: { canonical: "/" } };

export default async function LandingPage() {
  const locale = await getLocale();
  const { nav, landing: t } = getDictionary(locale);
  const [disclaimerVoor, disclaimerNa] = t.disclaimer.split("{richting}");

  return (
    <div className="flex-1 bg-page text-slate-900">
      <SiteKop locale={locale} path="/" nav={nav} />

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
          <div className="relative overflow-hidden rounded-2xl bg-indigo-100">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 hidden w-[40%] bg-gradient-to-br from-hod-ink via-indigo-900 to-hod-violet lg:block"
              style={{ clipPath: "polygon(24% 0, 100% 0, 100% 100%, 0 100%)" }}
            />
            <div className="relative grid items-center gap-8 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-[1.45fr_1fr]">
              <div>
                <p className="etiket">{t.badge}</p>
                <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-indigo-800 sm:text-5xl lg:text-6xl">
                  {t.heroTitlePre} <span className="text-hod-violet">{t.heroTitleHighlight}</span> {t.heroTitlePost}
                </h1>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-700">{t.heroText}</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a href="/contact" className="knop">
                    {t.cta}
                  </a>
                  <a href="/onderbouwing" className="knop-rand">
                    {t.cta2}
                  </a>
                </div>
              </div>
              <div className="kaart p-6 shadow-kaart-hoog">
                <p className="etiket">{t.directNaar}</p>
                <div className="mt-2">
                  <DirectLink href="/onderbouwing">{t.linkDoc}</DirectLink>
                  <DownloadKnop href="/onderbouwing/pdf" bezigTekst={t.bezig} klaarTekst={t.klaar} foutTekst={t.fout} className={directRegel + " rounded-md px-1"}>
                    {t.linkPdf}
                    <span aria-hidden className="text-indigo-600">
                      →
                    </span>
                  </DownloadKnop>
                  <DirectLink href="/contact">{t.linkContact}</DirectLink>
                  <DirectLink href="/login">{t.linkLogin}</DirectLink>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* De onderzoeken */}
        <section id="onderzoeken" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-indigo-800 sm:text-4xl">
            {t.resultsHeading} {t.resultsHeadingHighlight}
          </h2>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-600">{t.resultsSub}</p>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            <OnderzoekKaart nr="01" title={t.card1Title}>
              {t.card1Text}
            </OnderzoekKaart>
            <OnderzoekKaart nr="02" title={t.card2Title}>
              {t.card2Text}
            </OnderzoekKaart>
            <OnderzoekKaart nr="03" title={t.card3Title}>
              {t.card3Text}
            </OnderzoekKaart>
          </ol>
        </section>

        {/* Hoe het werkt */}
        <section id="hoe-het-werkt" className="scroll-mt-20 border-y border-slate-200 bg-card">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight text-indigo-800 sm:text-4xl">{t.howHeading}</h2>
            <ol className="mt-10 grid gap-4 lg:grid-cols-3">
              <StepRow nr="1" title={t.step1Title}>
                {t.step1Text}
              </StepRow>
              <StepRow nr="2" title={t.step2Title}>
                {t.step2Text}
              </StepRow>
              <StepRow nr="3" title={t.step3Title}>
                {t.step3Text}
              </StepRow>
            </ol>
          </div>
        </section>

        {/* Het document voor directies */}
        <section id="document" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-16 sm:px-6 sm:pt-20">
          <div className="kaart grid items-center gap-8 p-8 sm:p-12 md:grid-cols-[1.6fr_1fr]">
            <div>
              <p className="etiket">{t.docLabel}</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-indigo-800 sm:text-4xl">{t.docTitle}</h2>
              <p className="mt-3 leading-relaxed text-slate-600">{t.docText}</p>
            </div>
            <div className="flex flex-col gap-3">
              <a href="/onderbouwing" className="knop">
                {t.docRead}
              </a>
              <DownloadKnop href="/onderbouwing/pdf" bezigTekst={t.bezig} klaarTekst={t.klaar} foutTekst={t.fout} className="knop-rand">
                {t.docDownload}
              </DownloadKnop>
            </div>
          </div>
        </section>

        {/* Wat het wel en niet is, met de vraag om contact */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="relative overflow-hidden rounded-2xl bg-hod-ink text-white">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 hidden w-[34%] bg-gradient-to-br from-hod-violet to-hod-cyan opacity-90 md:block"
              style={{ clipPath: "polygon(30% 0, 100% 0, 100% 100%, 0 100%)" }}
            />
            <div className="relative grid items-center gap-8 p-8 sm:p-12 md:grid-cols-[1.7fr_1fr]">
              <p className="text-lg leading-relaxed text-white/85">
                {disclaimerVoor}
                <strong className="text-white">{t.disclaimerStrong}</strong>
                {disclaimerNa}
              </p>
              <div className="md:text-center">
                <a href="/contact" className="inline-flex rounded-lg bg-white px-6 py-3 text-base font-semibold text-hod-ink shadow-kaart-hoog transition-opacity hover:opacity-90">
                  {t.cta}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteVoet tekst={t.footerTagline} />
    </div>
  );
}
