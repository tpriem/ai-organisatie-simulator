import { getLocale, getDictionary } from "@/lib/i18n";
import SiteKop from "@/components/SiteKop";

// Wat een bezoeker ziet bij een adres dat niet bestaat, in de stijl van de site en met een weg terug.
export const metadata = { title: "Pagina niet gevonden", robots: { index: false, follow: false } };

export default async function NotFound() {
  const locale = await getLocale();
  const { nav, nietGevonden: t } = getDictionary(locale);

  return (
    <div className="flex-1 bg-page text-slate-900">
      <SiteKop locale={locale} path="" nav={nav} />
      <main className="mx-auto max-w-2xl px-6 py-20 sm:py-28">
        <div className="kaart p-8 text-center sm:p-12">
          <p className="etiket">{t.label}</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-indigo-800 sm:text-4xl">{t.title}</h1>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-slate-600">{t.text}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="/" className="knop">
              {t.home}
            </a>
            <a href="/onderbouwing" className="knop-rand">
              {t.doc}
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
