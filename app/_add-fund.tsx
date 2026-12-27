import { APP_NAME } from "@/lib/copy";
import { language, messages } from "@/lib/i18n/server";
import { Footer } from "@/components/footer";
import { FundForm } from "@/components/fund-form";
import { Header } from "@/components/header";

type Props = { params: Promise<{ lang?: string }> };

export async function generateMetadata({ params }: Props) {
  const t = await messages(await language(params));
  return {
    title: `${t.common.add} | ${APP_NAME}`,
    description: t.form.description,
  };
}

export default async function AddFund({ params }: Props) {
  const { form } = await messages(await language(params));
  return (
    <>
      <Header page="add-fund" />
      <main id="main" tabIndex={-1} className="step">
        <FundForm t={form} />
      </main>
      <Footer />
    </>
  );
}
