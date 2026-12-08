import { getLocale, getDictionary } from "@/lib/i18n";
import SiteKop from "@/components/SiteKop";
import SiteVoet from "@/components/SiteVoet";
import ContactForm from "./ContactForm";

export async function generateMetadata() {
  const { meta } = getDictionary(await getLocale());
  return { title: meta.contactTitle, description: meta.contactDescription, alternates: { canonical: "/contact" } };
}

export default async function ContactPage() {
  const locale = await getLocale();
  const { nav, contact: t } = getDictionary(locale);

  return (
    <div className="flex-1 bg-page text-slate-900">
      <SiteKop locale={locale} path="/contact" nav={nav} />

      <main>
        <ContactForm t={t} />
      </main>

      <SiteVoet />
    </div>
  );
}
