import { format } from "@/lib/i18n";
import type { Progress as Steps } from "@/lib/run-check";
import type { FundPack } from "@/lib/types";
import { useHome, useLanguage } from "./language";
import { StatusIcon } from "./status-icon";

type State = "done" | "now" | "next";

function Marker({ state, className = "size-5" }: { state: State; className?: string }) {
  if (state === "done") return <StatusIcon status="met" className={className} />;
  return state === "now"
    ? <span aria-hidden className={`${className} shrink-0 rounded-full border-2 border-accent border-t-transparent motion-safe:animate-spin`} />
    : <span aria-hidden className={`${className} shrink-0 rounded-full border border-field`} />;
}

/** Follows the real steps of a check. Nothing here runs on a timer. */
export function Progress({ steps: { read, done }, funds, onCancel }: {
  steps: Steps;
  funds: FundPack[];
  onCancel: () => void;
}) {
  const { lang } = useLanguage();
  const { progress: p } = useHome();
  const number = (n: number) => n.toLocaleString(lang);
  const count = format(p.count, { n: number(done.length), total: number(funds.length) });
  // The reading counts as one step, so the bar moves before the first fund is done.
  const total = funds.length + 1;
  const value = read ? done.length + 1 : 0;

  return (
    <section className="step">
      <h1 data-step-heading tabIndex={-1} className="display">{p.title}</h1>
      <p role="status" className="sr-only">{read ? `${p.compare}. ${count}` : p.read}</p>

      <div className="panel progress-panel mt-6">
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${Math.max(6, (value / total) * 100)}%` }} />
        </div>
        <ol role="list" className="mt-7 space-y-7">
          <li className="grid grid-cols-[auto_1fr] items-start gap-3">
            <Marker state={read ? "done" : "now"} />
            <div>
              <p className="leading-5 font-semibold">{p.read}</p>
              <p className="mt-1 text-base text-soft">{p.readHelp}</p>
            </div>
          </li>
          <li className={`grid grid-cols-[auto_1fr] items-start gap-3 ${read ? "" : "text-soft"}`}>
            <Marker state={!read ? "next" : done.length === funds.length ? "done" : "now"} />
            <div>
              <p className="flex flex-wrap justify-between gap-x-4 leading-5 font-semibold">
                {p.compare} <span className="font-normal text-soft">{count}</span>
              </p>
              <p className="mt-1 text-base text-soft">{p.compareHelp}</p>
              <ul role="list" className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {funds.map((fund) => {
                  const state = done.includes(fund.id) ? "done" : read ? "now" : "next";
                  return (
                    <li key={fund.id} className={`flex items-start gap-2.5 text-base leading-snug ${state === "done" ? "text-ink" : "text-soft"}`}>
                      <Marker state={state} className="mt-0.5 size-4" />
                      <bdi lang="en">{fund.name}</bdi>
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        </ol>
      </div>
      <button type="button" className="btn-quiet mt-4" onClick={onCancel}>{p.cancel}</button>
    </section>
  );
}
