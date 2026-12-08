"use client";

import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import HodLogo from "@/components/HodLogo";

// De balk bovenaan elk scherm achter de inlog: dezelfde effen donkerpaarse balk als op de openbare
// site, met het logo terug naar de klantenlijst en rechts de vaste links van de adviseur.
export default function AppKop({ naam = "AI Organisatie Transformatie Simulator", lijst = "Klanten" }) {
  const pad = usePathname() ?? "";
  const link = (actief) => `rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${actief ? "bg-white/15 text-white" : "text-white/80 hover:text-white"}`;
  return (
    <header className="sticky top-0 z-30 bg-hod-ink text-white print:hidden">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="/app" aria-label={`Naar ${lijst.toLowerCase()}`} className="flex min-w-0 items-center gap-3">
          <HodLogo licht priority className="h-5 shrink-0" />
          <span className="hidden h-4 w-px bg-white/25 md:block" />
          <span className="hidden truncate text-sm font-semibold tracking-tight md:block">{naam}</span>
        </a>
        <nav aria-label="Adviseursomgeving" className="flex shrink-0 items-center gap-1 sm:gap-2">
          <a href="/app" aria-current={pad === "/app" ? "page" : undefined} className={link(pad === "/app" || pad.startsWith("/app/klant"))}>
            {lijst}
          </a>
          <a href="/app/gebruikers" aria-current={pad === "/app/gebruikers" ? "page" : undefined} className={link(pad === "/app/gebruikers")}>
            Gebruikers
          </a>
          <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="ml-1 rounded-md border border-white/30 px-2.5 py-1.5 text-sm font-medium text-white/90 transition-colors hover:border-white hover:text-white">
            Uitloggen
          </button>
        </nav>
      </div>
      <div aria-hidden="true" className="h-[3px] bg-gradient-to-r from-hod-violet via-hod-lilac to-hod-cyan" />
    </header>
  );
}
