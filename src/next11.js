/**
 * De koppeling tussen de scan en Next11, het managementboek van House of Digital (2026): een
 * bestuurlijke route in elf stappen voor organisaties die willen bewegen in een wereld met AI.
 *
 * Het rapport gebruikt de route als rode draad: elk onderwerp van de scan hoort bij een stap, en bij
 * elk onderdeel staat in een kader wat het boek over die stap zegt en waar de lezer verder kan lezen.
 *
 * Wat hier staat:
 *  - STAPPEN: nummer, werkwoord en titel zoals in het boek; `kernzin` is een zin uit het boek zelf
 *    (managementsamenvatting), `vraagt` is een eigen samenvatting van wat de stap van een organisatie
 *    vraagt; `pagina` is de pagina waar het hoofdstuk begint (editie 2026).
 *  - THEMA_STAP: bij welke stap elk thema van de scan hoort. Dit is een eerste indeling; de auteur
 *    van het boek loopt haar na. Stap 11 (Verankeren) heeft geen eigen thema: verankeren is wat de
 *    hoogste treden van elk thema vragen.
 *
 * Het boek zegt zelf dat de volgorde er is om te denken, niet om star te doen. Het rapport gebruikt de
 * volgorde dan ook om te ordenen, niet om iets te verbieden.
 */

export const BOEK = { titel: "Next11", uitgever: "House of Digital", jaar: 2026, ondertitel: "Een bestuurlijke route voor organisaties die willen bewegen in een wereld met AI" };

export const STAPPEN = [
  {
    nr: 1,
    werkwoord: "Begrijpen",
    titel: "Bewustwording en leiderschap",
    pagina: 15,
    kernzin: "Je kunt geen richting geven aan een toekomst die je niet begrijpt.",
    vraagt: "Een gedeeld beeld bij de leiding van wat AI mogelijk maakt en volgens welke uitgangspunten de organisatie ermee wil omgaan. Nog geen strategie, wel gezamenlijk eigenaarschap.",
  },
  {
    nr: 2,
    werkwoord: "Verkennen",
    titel: "Van richting naar waardecreatie",
    pagina: 23,
    kernzin: "AI is niet uw concurrentievoordeel. AI bepaalt hoe snel u uw concurrentievoordeel kunt vergroten.",
    vraagt: "Eerst bepalen welke waarde de organisatie wil blijven leveren en waarop zij zich wil onderscheiden, en pas dan welke toepassingen daarbij passen. De uitkomst is een hypothese die u gaat toetsen.",
  },
  {
    nr: 3,
    werkwoord: "Vertrouwen",
    titel: "Data als strategisch kapitaal",
    pagina: 31,
    kernzin: "AI maakt slechte data niet beter. AI maakt de gevolgen ervan groter.",
    vraagt: "Weten welke informatie bepalend is voor belangrijke beslissingen en toepassingen, wat die informatie betekent en hoeveel vertrouwen u eraan kunt ontlenen. Niet alles hoeft eerst perfect te zijn.",
  },
  {
    nr: 4,
    werkwoord: "Ontwerpen",
    titel: "Procesontwerp en pilotselectie",
    pagina: 39,
    kernzin: "Optimaliseer niet het verleden. Ontwerp de toekomst.",
    vraagt: "Opnieuw naar het werk zelf kijken: welk probleem lost u op, waar blijft menselijk oordeel nodig, en waar maakt technologie ruimte. Daaruit kiest u een beheersbare proef waarvan u echt iets leert.",
  },
  {
    nr: 5,
    werkwoord: "Bewijzen",
    titel: "De waarde bewijzen",
    pagina: 49,
    kernzin: "Een succesvolle pilot geeft toestemming om opnieuw te beslissen. Niet automatisch om op te schalen.",
    vraagt: "Vooraf vastleggen wat succes is, een nulmeting doen en bewijs verzamelen. Daarna volgt een uitdrukkelijke keuze: stoppen, verbeteren of opschalen.",
  },
  {
    nr: 6,
    werkwoord: "Kiezen",
    titel: "Van inzicht naar strategie",
    pagina: 59,
    kernzin: "Houd de richting vast. Houd de route flexibel.",
    vraagt: "Met wat u in de praktijk heeft geleerd kiezen waar u voor gaat, wat bewust geen voorrang krijgt, en waar mensen, tijd en geld naartoe gaan.",
  },
  {
    nr: 7,
    werkwoord: "Organiseren",
    titel: "Architectuur & Governance",
    pagina: 68,
    kernzin: "Architectuur bepaalt hoe vrij je morgen bent. Governance bepaalt hoeveel vrijheid je vandaag verantwoord kunt geven.",
    vraagt: "Vrijheid en verantwoordelijkheid samen regelen: wie is eigenaar, wat mag wel en niet, hoe blijft techniek vervangbaar, en waar blijft een mens ingrijpen.",
  },
  {
    nr: 8,
    werkwoord: "Beschermen",
    titel: "Security & Weerbaarheid",
    pagina: 78,
    kernzin: "Security probeert te voorkomen dat je valt. Weerbaarheid bepaalt hoe snel je weer opstaat.",
    vraagt: "Bepalen welke processen echt kritisch zijn, welke afhankelijkheden daarachter zitten, welke alternatieven u nodig heeft, en toetsen of u bij een verstoring kunt doorgaan.",
  },
  {
    nr: 9,
    werkwoord: "Veranderen",
    titel: "Adoptie & Cultuurverandering",
    pagina: 88,
    kernzin: "Adoptie is niet dat mensen AI gebruiken. Adoptie is dat het werk verandert.",
    vraagt: "Leidinggevenden als schakel, leren in het werk, vooruitkijken naar de vaardigheden van straks, en zichtbaar maken wat er gebeurt met de tijd die AI vrijmaakt.",
  },
  {
    nr: 10,
    werkwoord: "Leren",
    titel: "Meten, leren & bijsturen",
    pagina: 97,
    kernzin: "Data laat zien wat er gebeurt. Mensen helpen begrijpen waarom het gebeurt. Leiderschap bepaalt wat er vervolgens verandert.",
    vraagt: "Signalen laten leiden tot besluiten: signaleren, begrijpen, besluiten, aanpassen en opnieuw meten, zodat leren een vermogen van de organisatie wordt en geen toeval.",
  },
  {
    nr: 11,
    werkwoord: "Verankeren",
    titel: "Verankeren & blijven bewegen",
    pagina: 108,
    kernzin: "Maak verandering niet permanent bijzonder. Maak het vermogen om te veranderen normaal.",
    vraagt: "Het eigenaarschap teruggeven aan de gewone organisatie: strategie, leren, investeren en veranderen worden deel van de vaste bestuurscyclus.",
  },
];

/** Bij welke stap van Next11 elk thema van de scan hoort. */
export const THEMA_STAP = {
  mensen_leiderschap: 1,
  strategie_richting: 2,
  data_beschikbaar: 3,
  data_kwaliteit: 3,
  werkprocessen_beproeven: 4,
  werkprocessen_herontwerp: 4,
  werkprocessen_effect: 5,
  strategie_portfolio: 6,
  risico_eigenaarschap: 7,
  risico_beleid: 7,
  risico_verantwoord: 7,
  bouwen_bouwen: 7,
  bouwen_toetsen: 7,
  technologie_infrastructuur: 7,
  beheer_beveiligen: 8,
  technologie_leveranciers: 8,
  strategie_verandering: 9,
  mensen_vaardigheden: 9,
  mensen_omgang: 9,
  beheer_bewaken: 10,
};

export const stapVan = (nr) => STAPPEN.find((s) => s.nr === nr) ?? null;
export const stapVanThema = (themaId) => stapVan(THEMA_STAP[themaId]);
export const stapLabel = (stap) => (stap ? `${String(stap.nr).padStart(2, "0")} ${stap.werkwoord}` : "");

/**
 * De route met de stand van de organisatie: per stap de thema's die erbij horen en hun gemiddelde
 * score. Een stap zonder gemeten thema heeft score null.
 * @param {object[]} themas  thema's met { id, naam, score, norm }
 */
export function routeMetStand(themas) {
  return STAPPEN.map((stap) => {
    const eigen = themas.filter((t) => THEMA_STAP[t.id] === stap.nr && t.score !== null && t.score !== undefined);
    const gem = (veld) => (eigen.length ? Math.round(eigen.reduce((s, t) => s + t[veld], 0) / eigen.length) : null);
    return { ...stap, themas: eigen.map((t) => ({ id: t.id, naam: t.naam, score: t.score, asId: t.asId })), score: gem("score"), norm: gem("norm") };
  });
}
