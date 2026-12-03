/**
 * Het radardiagram van de score: acht assen, één per onderdeel, van 0 in het midden tot 100 aan de
 * rand. De eigen score is een gevuld vlak; de vergelijkingsgroep een stippellijn (de mediaan) met
 * eventueel een band eromheen (de middelste helft van de groep).
 *
 * Eén tekening voor het scherm, de pdf en het Word-rapport: dit bestand maakt de svg als tekst, zonder
 * afhankelijkheid van de browser. Alleen de kleuren verschillen per plek (donker scherm, wit papier).
 */

const BREEDTE = 640;
const HOOGTE = 470;
const MIDDEN = { x: BREEDTE / 2, y: HOOGTE / 2 + 4 };
const STRAAL = 158;
const RINGEN = [25, 50, 75, 100];

export const RADAR_KLEUREN = {
  // Op het donkere scherm van de adviseur.
  scherm: { achtergrond: "#282050", raster: "#413776", as: "#54488f", tekst: "#d3d0ea", zacht: "#a59ecd", eigen: "#a58bf5", vlak: "#7b4feb", vergelijk: "#3ed5ff", band: "#3ed5ff", vorige: "#aca5d3" },
  // Op wit papier: de pdf en het Word-rapport.
  papier: { achtergrond: "#ffffff", raster: "#d2d0e6", as: "#bdb9dc", tekst: "#241b4b", zacht: "#6b6a8f", eigen: "#7b4feb", vlak: "#7b4feb", vergelijk: "#0e7fa3", band: "#0e7fa3", vorige: "#8a88a8" },
};

const esc = (t) =>
  String(t ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const r1 = (n) => Math.round(n * 10) / 10;
const begrens = (w) => (Number.isFinite(w) ? Math.min(100, Math.max(0, w)) : 0);

/** Het punt op as `i` van `n` bij waarde 0-100. As 0 wijst omhoog; daarna met de klok mee. */
export function punt(i, n, waarde, straal = STRAAL) {
  const hoek = -Math.PI / 2 + (2 * Math.PI * i) / n;
  const afstand = (straal * begrens(waarde)) / 100;
  return { x: r1(MIDDEN.x + Math.cos(hoek) * afstand), y: r1(MIDDEN.y + Math.sin(hoek) * afstand), hoek };
}

/** Een lange naam over twee regels, gebroken bij de spatie die het dichtst bij het midden ligt. */
export function breekNaam(naam, max = 16) {
  const tekst = String(naam ?? "");
  if (tekst.length <= max || !tekst.includes(" ")) return [tekst];
  const midden = tekst.length / 2;
  let beste = -1;
  for (let i = 0; i < tekst.length; i++) if (tekst[i] === " " && (beste === -1 || Math.abs(i - midden) < Math.abs(beste - midden))) beste = i;
  return [tekst.slice(0, beste), tekst.slice(beste + 1)];
}

const veelhoek = (waarden) => waarden.map((w, i) => punt(i, waarden.length, w)).map((p) => `${p.x},${p.y}`).join(" ");

/**
 * @param {object} gegevens
 *   assen:     [{ naam, score, mediaan?, q1?, q3?, vorige? }]  score 0-100 of null (niet gemeten)
 *   titel:     de beschrijving voor wie de tekening niet ziet
 * @param {object} opties  { kleuren, lettertype }
 * @returns {string} een svg-element
 */
export function radarSvg({ assen, titel = "Radardiagram van de score per onderdeel" }, { kleuren = RADAR_KLEUREN.papier, lettertype = "Arial, Helvetica, sans-serif" } = {}) {
  const n = assen.length;
  if (n < 3) return "";
  const k = kleuren;
  const heeft = (sleutel) => assen.every((a) => Number.isFinite(a[sleutel]));
  const metMediaan = heeft("mediaan");
  const metBand = heeft("q1") && heeft("q3");
  const metVorige = heeft("vorige");
  const metNorm = heeft("norm");
  const uit = [];

  uit.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BREEDTE} ${HOOGTE}" width="100%" role="img" aria-label="${esc(titel)}" font-family="${esc(lettertype)}">`,
    `<title>${esc(titel)}</title>`
  );

  // Het raster: ringen op 25, 50, 75 en 100, en een spaak per onderdeel.
  for (const ring of RINGEN) {
    uit.push(`<polygon points="${veelhoek(assen.map(() => ring))}" fill="none" stroke="${k.raster}" stroke-width="${ring === 100 ? 1.4 : 1}" />`);
  }
  for (let i = 0; i < n; i++) {
    const p = punt(i, n, 100);
    uit.push(`<line x1="${MIDDEN.x}" y1="${MIDDEN.y}" x2="${p.x}" y2="${p.y}" stroke="${k.as}" stroke-width="1" />`);
  }

  // De middelste helft van de vergelijkingsgroep: een band tussen het eerste en het derde kwartiel.
  if (metBand) {
    const buiten = assen.map((a, i) => punt(i, n, a.q3));
    const binnen = assen.map((a, i) => punt(i, n, a.q1));
    const pad = (punten) => `M${punten.map((p) => `${p.x} ${p.y}`).join("L")}Z`;
    uit.push(`<path d="${pad(buiten)}${pad(binnen)}" fill="${k.band}" fill-opacity="0.13" fill-rule="evenodd" stroke="none" />`);
  }

  // De norm: de lijn waar het rapport naar meet.
  if (metNorm) {
    uit.push(`<polygon points="${veelhoek(assen.map((a) => a.norm))}" fill="none" stroke="${k.tekst}" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="3 3" stroke-linejoin="round" />`);
  }

  if (metVorige) {
    uit.push(`<polygon points="${veelhoek(assen.map((a) => a.vorige))}" fill="none" stroke="${k.vorige}" stroke-width="1.5" stroke-dasharray="2 4" stroke-linejoin="round" />`);
  }

  // De eigen score.
  uit.push(
    `<polygon points="${veelhoek(assen.map((a) => a.score))}" fill="${k.vlak}" fill-opacity="0.22" stroke="${k.eigen}" stroke-width="2.5" stroke-linejoin="round" />`
  );

  // De mediaan van de groep, over het eigen vlak heen zodat hij altijd te zien is.
  if (metMediaan) {
    uit.push(`<polygon points="${veelhoek(assen.map((a) => a.mediaan))}" fill="none" stroke="${k.vergelijk}" stroke-width="2" stroke-dasharray="7 5" stroke-linejoin="round" />`);
    assen.forEach((a, i) => {
      const p = punt(i, n, a.mediaan);
      uit.push(`<rect x="${r1(p.x - 3.5)}" y="${r1(p.y - 3.5)}" width="7" height="7" fill="${k.vergelijk}" />`);
    });
  }
  assen.forEach((a, i) => {
    const p = punt(i, n, a.score);
    // Niet gemeten: een open punt in het midden.
    uit.push(
      Number.isFinite(a.score)
        ? `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="${k.eigen}" />`
        : `<circle cx="${p.x}" cy="${p.y}" r="4" fill="none" stroke="${k.eigen}" stroke-width="1.5" />`
    );
  });

  // De schaal, langs de bovenste as.
  for (const ring of RINGEN) {
    const p = punt(0, n, ring);
    // Met een rand in de kleur van de achtergrond, zodat het getal leesbaar blijft als er een lijn onderdoor loopt.
    uit.push(`<text x="${p.x + 6}" y="${p.y + 4}" font-size="11" fill="${k.zacht}" stroke="${k.achtergrond}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${ring}</text>`);
  }

  // De namen van de onderdelen, met de eigen score eronder.
  assen.forEach((a, i) => {
    const p = punt(i, n, 100, STRAAL + 16);
    const cos = Math.cos(p.hoek);
    const sin = Math.sin(p.hoek);
    const anker = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
    const regels = [...breekNaam(a.naam), Number.isFinite(a.score) ? String(Math.round(a.score)) : "niet gemeten"];
    const regelhoogte = 15;
    // Boven de cirkel groeit het blok omhoog, eronder omlaag, opzij staat het midden op de as.
    const start = sin < -0.3 ? p.y - (regels.length - 1) * regelhoogte : sin > 0.3 ? p.y + 11 : p.y - ((regels.length - 1) * regelhoogte) / 2 + 4;
    regels.forEach((regel, r) => {
      const laatste = r === regels.length - 1;
      uit.push(
        `<text x="${p.x}" y="${r1(start + r * regelhoogte)}" text-anchor="${anker}" font-size="${laatste ? 12 : 13}" font-weight="${laatste ? "bold" : "normal"}" fill="${
          laatste ? k.eigen : k.tekst
        }">${esc(regel)}</text>`
      );
    });
  });

  uit.push("</svg>");
  return uit.join("");
}

/** Wat er in de tekening staat, voor de legenda eronder. */
export function radarLegenda({ assen }) {
  const heeft = (sleutel) => assen.every((a) => Number.isFinite(a[sleutel]));
  return [
    { id: "eigen", tekst: "Deze organisatie" },
    ...(heeft("norm") ? [{ id: "norm", tekst: "De norm" }] : []),
    ...(heeft("mediaan") ? [{ id: "vergelijk", tekst: "Middelste organisatie van de vergelijkingsgroep" }] : []),
    ...(heeft("q1") && heeft("q3") ? [{ id: "band", tekst: "Middelste helft van de vergelijkingsgroep" }] : []),
    ...(heeft("vorige") ? [{ id: "vorige", tekst: "Vorige meting" }] : []),
  ];
}
