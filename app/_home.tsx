import { HomeMessages } from "@/components/language";
import { APP_NAME } from "@/lib/copy";
import { language, messages } from "@/lib/i18n/server";
import { AddFund } from "@/components/add-fund";
import { Checker } from "@/components/checker";
import { FundList } from "@/components/fund-list";
import { getFunds } from "@/lib/funds";

type Props = { params: Promise<{ lang?: string }> };

export async function generateMetadata({ params }: Props) {
  const t = await messages(await language(params));
  return {
    title: `${APP_NAME} ${t.home.title}`,
    description: t.home.description,
  };
}

/** A static page: visits never reach the database. lib/funds.ts sets how often it is rebuilt. */
export default async function Home({ params }: Props) {
  const lang = await language(params);
  const [t, funds] = await Promise.all([messages(lang), getFunds(lang)]);
  return (
    <HomeMessages value={t.home}>
      <Checker funds={funds}>
        <FundList funds={funds} t={t} />
        <AddFund lang={lang} t={t} />
      </Checker>
    </HomeMessages>
  );
}
