import { NextResponse } from "next/server";
import { laadVolwassenheidsRapport } from "@/lib/volwassenheidRapport";
import { meldStoring } from "@/lib/alert";

// Het rapport als gegevens, voor het scherm van de adviseur: hetzelfde model waar de pdf en het
// Word-document van worden gemaakt. Alleen voor ingelogde adviseurs (zie middleware.js).

export async function GET(request, { params }) {
  const { id } = await params;
  try {
    const geladen = await laadVolwassenheidsRapport(id);
    if (!geladen) return NextResponse.json({ error: "Organisatie niet gevonden" }, { status: 404 });
    return NextResponse.json({ model: geladen.model }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    meldStoring("Het rapport voor het scherm laden mislukt", { klantId: id, fout: err.message });
    return NextResponse.json({ error: "Het rapport kon niet worden geladen." }, { status: 502 });
  }
}
