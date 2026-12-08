"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function initials(naam) {
  return naam
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

const AVATAR_COLORS = [
  "bg-indigo-500/20 text-indigo-700",
  "bg-teal-500/20 text-teal-700",
  "bg-amber-500/20 text-amber-700",
  "bg-rose-500/20 text-rose-700",
  "bg-violet-500/20 text-violet-700",
];

function avatarColor(naam) {
  let hash = 0;
  for (let i = 0; i < naam.length; i++) hash = (hash + naam.charCodeAt(i)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[hash];
}

export default function HomePage() {
  const router = useRouter();
  const [clients, setClients] = useState([]);
  const [naam, setNaam] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadClients();
  }, []);

  async function loadClients() {
    setLoading(true);
    const res = await fetch("/api/clients");
    setClients(await res.json());
    setLoading(false);
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!naam.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ naam }),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Aanmaken mislukt");
      }
      const client = await res.json();
      router.push(`/app/klant/${client.id}?nieuw=1`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="flex-1">
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Waar de adviseur is, met de belangrijkste actie erbij: een nieuwe klant. */}
        <section className="relative overflow-hidden rounded-2xl bg-indigo-100">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 hidden w-[22%] bg-gradient-to-br from-hod-ink via-indigo-900 to-hod-violet lg:block"
            style={{ clipPath: "polygon(38% 0, 100% 0, 100% 100%, 0 100%)" }}
          />
          <div className="relative px-6 py-8 sm:px-10 sm:py-10 lg:max-w-[76%]">
            <p className="etiket">Adviseursomgeving</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-indigo-800 sm:text-4xl">Uw klanten</h1>
            <p className="mt-2 text-slate-700">Kies een klant om verder te gaan, of maak een nieuwe aan.</p>
            <form onSubmit={handleCreate} className="mt-6 flex flex-col gap-2 sm:flex-row">
              <label htmlFor="nieuwe-klant" className="sr-only">
                Naam van de nieuwe klant
              </label>
              <input
                id="nieuwe-klant"
                type="text"
                value={naam}
                onChange={(e) => setNaam(e.target.value)}
                placeholder="Naam van de klant of organisatie"
                className="veld flex-1 bg-white"
              />
              <button type="submit" disabled={creating || !naam.trim()} className="knop shrink-0">
                + Nieuwe klant
              </button>
            </form>
          </div>
        </section>

        {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="mt-8 flex items-center justify-between gap-3">
          <h2 className="etiket">Klanten</h2>
          {!loading && clients.length > 0 && (
            <span className="pil">
              {clients.length} {clients.length === 1 ? "klant" : "klanten"}
            </span>
          )}
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Laden...</p>
        ) : clients.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-card px-6 py-12 text-center">
            <p className="text-sm text-slate-500">Nog geen klanten. Maak hierboven de eerste aan.</p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {clients.map((c) => (
              <li key={c.id}>
                <a href={`/app/klant/${c.id}`} className="kaart group flex items-center gap-4 px-4 py-4 transition-all hover:border-indigo-400 hover:shadow-kaart-hoog">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ${avatarColor(c.naam)}`}>{initials(c.naam)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-slate-900">{c.naam}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{c.scope === "afdeling" && c.scopeLabel ? c.scopeLabel : "Hele organisatie"}</span>
                  </span>
                  <span aria-hidden="true" className="text-indigo-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-700">
                    →
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
