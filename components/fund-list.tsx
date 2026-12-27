import type { Messages } from "@/lib/i18n";
import type { FundPack } from "@/lib/types";
import { Icon } from "./icon";

export function FundList({ funds, t }: { funds: FundPack[]; t: Messages }) {
  const d = t.directory;
  const routes = { ...t.home.route, direct: d.direct, no: d.no, unclear: d.unclear };
  return (
    <section id="funds" tabIndex={-1} aria-labelledby="funds-heading" className="directory">
      <div className="mx-auto w-full max-w-6xl">
        <h2 id="funds-heading" className="display text-center">{d.title}</h2>
        <p className="mt-3 text-center text-soft">
          {d.description}
        </p>
        <div className="fund-row fund-head" aria-hidden>
          <span>{d.fund}</span><span>{t.home.checks.theme}</span><span>{d.route}</span><span>{d.calls}</span>
        </div>
        <ul role="list" className="divide-y divide-line border-y border-line">
          {funds.map((fund) => {
            const rule = fund.applicants.ngo ?? fund.applicants.default;
            return (
              <li key={fund.id} className="fund-row">
                <a href={fund.url} className="flex min-h-6 items-center justify-between gap-3 font-semibold underline underline-offset-4 hover:text-accent">
                  <span lang="en" dir="ltr" className="wrap-anywhere">{fund.name}</span>
                  <Icon name="external" className="size-4 text-accent" />
                </a>
                <div className="flex flex-wrap gap-1">
                  <span className="sr-only">{t.home.checks.theme}: </span>
                  {fund.themes.main.map(theme => (
                    <span key={theme} className={`theme theme-${theme}`}>
                      <Icon name={theme} className="size-4" /> {t.common.themes[theme]}
                    </span>
                  ))}
                </div>
                <p><span className="text-soft lg:sr-only">{d.route}: </span>{routes[rule.route]}</p>
                <p className="text-soft"><span className="sr-only">{d.calls}: </span>{fund.call.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
