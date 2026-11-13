import { getLocale, getDictionary } from "@/lib/i18n";
import SiteKop from "@/components/SiteKop";

// Wat een bezoeker ziet bij een adres dat niet bestaat, in de stijl van de site en met een weg terug.
export const metadata = { title: "Pagina niet gevonden", robots: { index: false, follow: false } };

export default async function NotFound() {
  const locale = await getLocale();
  const { nav, nietGevonden: t } = getDictionary(locale);

  return (
    <div className="flex-1 bg-page font-display text-slate-900">
      <SiteKop locale={locale} path="" nav={nav} />
      <main className="mx-auto max-w-2xl px-6 py-24 text-center sm:py-32">
        <span className="mb-6 inline-block rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-white/70">{t.label}</span>
        <h1 className="mb-5 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl">{t.title}</h1>
        <p className="mx-auto mb-9 max-w-xl leading-relaxed text-white/65">{t.text}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href="/"
            className="rounded-full bg-gradient-to-r from-hod-violet to-hod-cyan px-6 py-3 text-base font-semibold text-white shadow-lg shadow-hod-violet/20 transition-opacity hover:opacity-90"
          >
            {t.home}
          </a>
          <a href="/onderbouwing" className="rounded-full border border-white/20 px-6 py-3 text-base font-medium text-white/85 transition-colors hover:border-white/40 hover:text-white">
            {t.doc}
          </a>
        </div>
      </main>
    </div>
  );
}
