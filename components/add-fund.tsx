import { pathFor, type Locale, type Messages } from "@/lib/i18n";
import { Emphasis } from "./emphasis";
import Link from "next/link";
import { Icon } from "./icon";

export function AddFund({ lang, t }: { lang: Locale; t: Messages }) {
  return (
    <section aria-labelledby="add-fund-heading" className="px-[5%] py-16 sm:py-20">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 md:flex-row md:items-center md:justify-between md:gap-12">
        <div className="max-w-2xl">
          <h2 id="add-fund-heading" className="display text-[clamp(2.1rem,3.2vw,2.8rem)]">
            <Emphasis text={t.directory.run} />
          </h2>
          <p className="mt-3 text-soft">
            {t.directory.help}
          </p>
        </div>
        <Link href={pathFor(lang, "add-fund")} prefetch={false} className="btn max-w-full">
          {t.common.add} <Icon name="right" />
        </Link>
      </div>
    </section>
  );
}
