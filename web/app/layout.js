import { Funnel_Sans, Funnel_Display, Geist_Mono } from "next/font/google";
import "./globals.css";
import { getLocale, getDictionary } from "@/lib/i18n";
import { SITE_NAAM, SITE_URL } from "@/lib/siteUrl";

// Het lettertype van houseofdigital.nl: Funnel Display voor koppen, Funnel Sans voor lopende tekst.
const funnelSans = Funnel_Sans({
  variable: "--font-funnel-sans",
  subsets: ["latin"],
});

const funnelDisplay = Funnel_Display({
  variable: "--font-funnel-display",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Wat zoekmachines en deelkaarten van de site te zien krijgen. Een pagina die zelf een titel opgeeft,
// krijgt de naam van de tool erachter; het deelplaatje komt uit app/opengraph-image.js.
export async function generateMetadata() {
  const locale = await getLocale();
  const { meta } = getDictionary(locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${SITE_NAAM} | House of Digital`, template: `%s | ${SITE_NAAM}` },
    description: meta.description,
    applicationName: SITE_NAAM,
    openGraph: {
      type: "website",
      siteName: SITE_NAAM,
      locale: locale === "nl" ? "nl_NL" : "en_US",
      title: `${SITE_NAAM} | House of Digital`,
      description: meta.description,
      url: "/",
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }) {
  // De taal van de pagina volgt de gekozen taal, zodat een schermlezer en de vertaalfunctie van de
  // browser weten wat ze voor zich hebben.
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className={`${funnelSans.variable} ${funnelDisplay.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-page text-slate-900">{children}</body>
    </html>
  );
}
