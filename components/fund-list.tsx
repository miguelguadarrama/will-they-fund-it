import type { FundPack } from "@/lib/types";
import { Icon } from "./icon";

const NGO_ROUTE = {
  direct: "Apply directly",
  partner: "Through a partner",
  delivery: "As a delivery partner",
  no: "Not named as eligible",
  unclear: "Depends on the call",
} as const;

export function FundList({ funds }: { funds: FundPack[] }) {
  return (
    <section id="funds" tabIndex={-1} aria-labelledby="funds-heading" className="directory">
      <div className="mx-auto w-full max-w-6xl">
        <h2 id="funds-heading" className="display text-center">The funds we check</h2>
        <p className="mt-3 text-center text-soft">
          Compare funding routes for small NGOs and follow each link to the published guidance.
        </p>
        <div className="fund-row fund-head" aria-hidden>
          <span>Fund</span><span>Theme</span><span>Route for small NGOs</span><span>Calls for proposals</span>
        </div>
        <ul role="list" className="divide-y divide-line border-y border-line">
          {funds.map((fund) => {
            const rule = fund.applicants.ngo ?? fund.applicants.default;
            return (
              <li key={fund.id} className="fund-row">
                <a href={fund.url} className="flex min-h-6 items-center justify-between gap-3 font-semibold underline underline-offset-4 hover:text-accent">
                  <span className="wrap-anywhere">{fund.name}</span>
                  <Icon name="external" className="size-4 text-accent" />
                </a>
                <div className="flex flex-wrap gap-1">
                  <span className="sr-only">Themes: </span>
                  {fund.themes.main.map(theme => (
                    <span key={theme} className={`theme theme-${theme}`}>
                      <Icon name={theme} className="size-4" /> {theme}
                    </span>
                  ))}
                </div>
                <p><span className="text-soft lg:sr-only">Small NGOs: </span>{NGO_ROUTE[rule.route]}</p>
                <p className="text-soft"><span className="sr-only">Calls for proposals: </span>{fund.call.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
