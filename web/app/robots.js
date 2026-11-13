import { SITE_URL } from "@/lib/siteUrl";

// Wat zoekmachines mogen bezoeken: de openbare pagina's wel, alles achter de inlog en de persoonlijke
// links van klanten niet. Die pagina's zijn ook zelf afgeschermd; dit voorkomt alleen onnodig bezoek.
// De inlogpagina's staan hier bewust niet bij: die geven zelf aan dat ze niet in zoekresultaten horen.
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app/", "/api/", "/aanleveren/", "/invullen/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
