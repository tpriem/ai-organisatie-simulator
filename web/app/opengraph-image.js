import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE_NAAM, SITE_URL } from "@/lib/siteUrl";

// Het plaatje dat verschijnt als iemand een link naar de site deelt (LinkedIn, WhatsApp, Teams).
// Het wordt hier getekend in de kleuren van de site, zodat er geen los beeldbestand bij te houden is.
export const alt = "AI Organisatie Transformatie Simulator van House of Digital: wat betekent AI voor het werk in uw organisatie?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public", "hod-logo-white.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#1f1741",
          backgroundImage: "radial-gradient(circle at 85% 15%, rgba(123,79,235,0.55), rgba(31,23,65,0) 55%), radial-gradient(circle at 10% 100%, rgba(62,213,255,0.22), rgba(31,23,65,0) 50%)",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- dit is een getekend plaatje, geen pagina */}
          <img src={logoSrc} alt="" width={160} height={80} />
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 76, fontWeight: 700, lineHeight: 1.1, letterSpacing: -2 }}>
            <span style={{ marginRight: 20 }}>Wat betekent AI voor</span>
            <span style={{ color: "#a58bf5", marginRight: 20 }}>het werk</span>
            <span>in uw organisatie?</span>
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: "rgba(255,255,255,0.75)", lineHeight: 1.35 }}>
            Hoeveel tijd AI per functie kan vrijmaken, en of uw organisatie klaar is om die tijd te benutten.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26 }}>
          <span style={{ fontWeight: 700 }}>{SITE_NAAM}</span>
          <span style={{ color: "#3ed5ff" }}>{SITE_URL.replace(/^https?:\/\//, "")}</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
