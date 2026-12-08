import HodLogo from "@/components/HodLogo";

// De voet van de openbare pagina's.
export default function SiteVoet({ tekst = "AI Organisatie Transformatie Simulator · House of Digital" }) {
  return (
    <footer className="border-t border-slate-200 bg-card">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row sm:justify-between">
        <a href="https://www.houseofdigital.nl" target="_blank" rel="noopener noreferrer" aria-label="Naar de website van House of Digital" className="transition-opacity hover:opacity-70">
          <HodLogo className="h-6" />
        </a>
        <span className="text-center">{tekst}</span>
      </div>
    </footer>
  );
}
