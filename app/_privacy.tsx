import { AI_PRIVACY_URL, APP_NAME, CONTACT_EMAIL, RETENTION_DAYS } from "@/lib/copy";
import { format } from "@/lib/i18n";
import { language, messages } from "@/lib/i18n/server";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

type Props = { params: Promise<{ lang?: string }> };

export async function generateMetadata({ params }: Props) {
  const { common, privacy } = await messages(await language(params));
  return {
    title: `${common.terms} | ${APP_NAME}`,
    description: privacy.description,
  };
}

/** The full policy. The dialog in components/privacy-notice.tsx shows only the essentials. */
export default async function Privacy({ params }: Props) {
  const { common: t, privacy: p } = await messages(await language(params));
  const days = String(RETENTION_DAYS);
  const sections = [
    { title: p.idea, text: [t.privacy + " " + t.document, format(p.saved, { days }), t.sensitive] },
    { title: p.aws, text: [p.ai, p.bedrock], link: { href: AI_PRIVACY_URL, label: p.source } },
    { title: p.adding, text: [p.store] },
    { title: p.statistics, text: [p.usage, p.analytics] },
    { title: p.cookies, text: [format(p.cookie, { days }), p.logs] },
    { title: t.use, text: [t.termsBody] },
  ];
  return (
    <>
      <Header page="privacy" />
      <main id="main" tabIndex={-1} className="step">
        <h1 className="display">{t.terms}</h1>
        <div className="mt-8 max-w-2xl space-y-8 text-soft">
          {sections.map(({ title, text, link }) => (
            <section key={title}>
              <h2 className="text-xl font-semibold tracking-tight text-ink">{title}</h2>
              {text.map((paragraph) => <p key={paragraph} className="mt-2">{paragraph}</p>)}
              {link && <p className="mt-2"><a href={link.href} className="link">{link.label}</a></p>}
            </section>
          ))}
          <section>
            <h2 className="text-xl font-semibold tracking-tight text-ink">{p.contact}</h2>
            <p className="mt-2">
              {p.questions} <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="link">{CONTACT_EMAIL}</a>
            </p>
          </section>
        </div>
      </main>
      <Footer page="privacy" />
    </>
  );
}
