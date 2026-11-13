function toggleLinkClasses(active, dark) {
  if (active) return dark ? "text-white font-semibold" : "text-slate-900 font-semibold";
  return dark ? "text-white/60 hover:text-white" : "text-slate-500 hover:text-slate-800";
}

export default function LocaleToggle({ locale, path, dark = true }) {
  return (
    <div className="flex items-center gap-1.5 text-xs">
      <a href={`/api/locale?locale=nl&redirect=${encodeURIComponent(path)}`} hrefLang="nl" lang="nl" aria-label="Nederlands" aria-current={locale === "nl" ? "true" : undefined} className={toggleLinkClasses(locale === "nl", dark)}>
        NL
      </a>
      <span aria-hidden className={dark ? "text-white/20" : "text-slate-300"}>/</span>
      <a href={`/api/locale?locale=en&redirect=${encodeURIComponent(path)}`} hrefLang="en" lang="en" aria-label="English" aria-current={locale === "en" ? "true" : undefined} className={toggleLinkClasses(locale === "en", dark)}>
        EN
      </a>
    </div>
  );
}
