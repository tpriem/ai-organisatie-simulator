import { getClientMeta, readResults } from "./clientStore";
import { readMaturiteit } from "./maturiteitStore";
import { bouwVerhaalRapport } from "../../src/rapportVerhaal.js";

/**
 * Het gegevensmodel van het rapport van de scan voor één klant, of null als de klant niet bestaat.
 * Het rapport is het verhalende rapport (src/rapportVerhaal.js); de pdf, het Word-document en het
 * scherm van de adviseur tonen dit ene model. Is er ook een analyse van de functies, dan komt er een
 * hoofdstuk bij over de voorwaarden om de vrijkomende tijd te benutten.
 */
export async function laadVolwassenheidsRapport(id) {
  const meta = await getClientMeta(id);
  if (!meta) return null;

  const [{ huidig }, results] = await Promise.all([readMaturiteit(id), readResults(id).catch(() => null)]);
  const datum = new Date().toLocaleDateString("nl-NL", { year: "numeric", month: "long", day: "numeric" });

  const model = bouwVerhaalRapport({ invoer: huidig, benchmark: null, results, klantNaam: meta.naam, scope: meta.scope, scopeLabel: meta.scopeLabel, datum });
  return { meta, model };
}

export const bestandsnaam = (naam, extensie) => `volwassenheid_${naam.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "")}.${extensie}`;
