import HodLogo from "@/components/HodLogo";
import LocaleToggle from "@/components/LocaleToggle";
import HomeIcoon from "@/components/HomeIcoon";

// De kop van de openbare pagina's: een effen donkerpaarse balk met het logo en de naam links, rechts
// de links en de knop om in te loggen. Op elke pagina behalve de startpagina staat een Home-knop, ook
// op een telefoon. De dunne lijn eronder is het verloop van House of Digital.
export default function SiteKop({ locale, path, nav }) {
  const link = "text-sm font-medium text-white/80 transition-colors hover:text-white";
  return (
    <header className="sticky top-0 z-20 bg-hod-ink text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-6">
        <a href="/" aria-label="Naar de startpagina" className="flex items-center gap-3">
          <HodLogo licht priority className="h-6" />
          <span className="hidden h-4 w-px bg-white/25 lg:block" />
          <span className="hidden text-sm font-semibold tracking-tight lg:block">AI Organisatie Transformatie Simulator</span>
        </a>
        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
          {path !== "/" && (
            <a href="/" className={`flex items-center gap-1.5 ${link}`}>
              <HomeIcoon />
              {nav.home}
            </a>
          )}
          {path !== "/onderbouwing" && (
            <a href="/onderbouwing" className={`hidden sm:block ${link}`}>
              {nav.onderbouwing}
            </a>
          )}
          {path !== "/contact" && (
            <a href="/contact" className={`hidden sm:block ${link}`}>
              {nav.contact}
            </a>
          )}
          <div className="hidden sm:block">
            <LocaleToggle locale={locale} path={path} dark />
          </div>
          <a href="/login" className="rounded-lg bg-hod-violet px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500">
            {nav.login}
          </a>
        </div>
      </div>
      <div aria-hidden="true" className="h-[3px] bg-gradient-to-r from-hod-violet via-hod-lilac to-hod-cyan" />
    </header>
  );
}
