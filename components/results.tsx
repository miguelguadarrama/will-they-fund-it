"use client";

import { useState } from "react";
import { NO_AI_NOTICE, RESULT_LABEL } from "@/lib/copy";
import { ORGS, type FundResult, type Outcome, type Route, type Status, type Summary } from "@/lib/types";
import { Icon } from "./icon";
import { scrollToSection } from "./scroll";
import { StatusIcon } from "./status-icon";

const OUTCOME: Record<Outcome, { order: number; label: string; short?: string; style: string }> = {
  "could-fit": { order: 0, label: "Could fit directly", short: "Could fit", style: "bg-met-wash text-met" },
  "with-partner": { order: 1, label: "Could fit with a partner", short: "With a partner", style: "bg-water-wash text-water" },
  unclear: { order: 2, label: "Not clear yet", style: "bg-unclear-wash text-unclear" },
  closed: { order: 3, label: "Call closed", style: "bg-page text-soft" },
  "no-fit": { order: 4, label: "Doesn’t fit", style: "bg-missing-wash text-missing" },
};

const ROUTE: Record<Route, string> = {
  direct: "Direct application route",
  partner: "Through a partner",
  delivery: "As a delivery partner",
  no: "Your kind of organisation isn’t listed",
  unclear: "Who can apply varies",
};

const STATUS: Record<Status, string> = { met: "Met", unclear: "Unclear", missing: "Missing" };

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const LIST = new Intl.ListFormat("en-GB", { type: "conjunction" });

function headline(results: FundResult[], fitCount: number) {
  if (fitCount) {
    return <>{results.length === 1 ? "This fund" : `${fitCount} of ${results.length} funds`} <em className="text-accent">could fit</em></>;
  }
  if (results.some((r) => r.outcome === "unclear")) return "No clear fit yet";
  if (results.some((r) => r.outcome === "closed")) {
    return results.length === 1 ? "This call is closed" : "No current fit among these funds";
  }
  return results.length === 1 ? "This fund doesn’t fit" : "None of these funds fit";
}

function OutcomeBadge({ outcome, compact }: { outcome: Outcome; compact?: boolean }) {
  const { label, short, style } = OUTCOME[outcome];
  return (
    <span className={`outcome ${style}`}>
      {outcome === "closed" ? <Icon name="clock" className="size-4" />
        : outcome === "with-partner" ? <Icon name="partner" className="size-4" />
        : <StatusIcon status={outcome === "could-fit" ? "met" : outcome === "no-fit" ? "missing" : "unclear"} />}
      {compact && short ? (
        <>
          <span className="max-[38rem]:hidden">{label}</span>
          <span className="min-[38rem]:hidden">{short}</span>
        </>
      ) : label}
    </span>
  );
}

function preview({ fund, checks, outcome }: FundResult) {
  if (outcome !== "no-fit" && outcome !== "unclear") return fund.call.text;
  const status = outcome === "no-fit" ? "missing" : "unclear";
  const reasons = checks.flatMap((check) => check.status === status && check.hint ? [check.hint] : []);
  if (fund.call.status === "closed") reasons.push("Call closed");
  return reasons.slice(0, 2).join(" · ");
}

export function Results({
  summary,
  shortened,
  keyWordsOnly,
  results,
  onEditSummary,
  onRestart,
}: {
  summary: Summary;
  shortened: boolean;
  keyWordsOnly: boolean;
  results: FundResult[];
  onEditSummary: () => void;
  onRestart: () => void;
}) {
  // Preserve the directory's alphabetical order within each outcome.
  const ordered = [...results].sort((a, b) => OUTCOME[a.outcome].order - OUTCOME[b.outcome].order);
  const fits = ordered.filter((r) => r.outcome === "could-fit" || r.outcome === "with-partner");
  const [expanded, setExpanded] = useState<Map<string, "open" | "jump">>(() => new Map(fits.map((r) => [r.fund.id, "open"])));
  const details = [
    summary.themes.length ? summary.themes.join(", ") : "no climate, food or water theme",
    summary.countries.join(", ") || "no country given",
    summary.org ? ORGS[summary.org] : "organisation not given",
    summary.beneficiaries,
  ].filter(Boolean);

  function setOpen(id: string, action: "open" | "jump" | "close") {
    setExpanded((current) => {
      const next = new Map(current);
      if (action === "close") next.delete(id);
      else next.set(id, action);
      return next;
    });
  }

  return (
    <section id="overview" tabIndex={-1} className="step max-w-[64rem] scroll-mt-24">
      <h1 data-step-heading tabIndex={-1} className="display">
        {headline(ordered, fits.length)}
      </h1>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-soft first-letter:uppercase">{details.join(" · ")}</p>
        <div className="flex flex-wrap gap-x-5 text-sm">
          <button type="button" className="btn-quiet" onClick={onEditSummary}>Change details</button>
          <button type="button" className="btn-quiet" onClick={onRestart}>Start again</button>
        </div>
      </div>
      {shortened && (
        <p className="mt-4 rounded-xl bg-unclear-wash px-5 py-3">
          We checked only the first part of your document. Use “Change details” to add anything we missed.
        </p>
      )}
      {keyWordsOnly && (
        <p className="mt-4 rounded-xl bg-unclear-wash px-5 py-3">
          {NO_AI_NOTICE} Use “Change details” to correct anything it got wrong.
        </p>
      )}

      <ol role="list" aria-label="Funds by fit" className="fund-overview">
        {ordered.map((result, index) => (
          <li key={result.fund.id} style={{ animationDelay: `${Math.min(index, 7) * 45}ms` }}>
            <button type="button" className="fund-jump group" aria-controls={`details-${result.fund.id}`}
              onClick={() => {
                // Expand immediately so scrolling can reach even the last fund.
                setOpen(result.fund.id, "jump");
                requestAnimationFrame(() => scrollToSection(`fund-${result.fund.id}`));
              }}>
              <span className="flex w-full items-center justify-between gap-1 sm:gap-2">
                <OutcomeBadge outcome={result.outcome} compact />
                <Icon name="down" className="size-4 text-accent motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5" />
              </span>
              <span className="mt-3 text-lg leading-snug font-semibold tracking-tight max-[38rem]:mt-2 max-[38rem]:text-[0.95rem]">{result.fund.name}</span>
              <span className="mt-1 text-sm text-soft max-[38rem]:hidden">{preview(result)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-soft">{RESULT_LABEL}</p>

      <h2 className="display mt-10 text-[2rem]">Fund details</h2>
      <ol role="list" className="mt-5 space-y-4">
        {ordered.map((result) => (
          <FundCard key={result.fund.id} result={result} fits={fits} state={expanded.get(result.fund.id)}
            onToggle={() => setOpen(result.fund.id, expanded.has(result.fund.id) ? "close" : "open")} />
        ))}
      </ol>
    </section>
  );
}

function FundCard({ result, fits, state, onToggle }: {
  result: FundResult;
  fits: FundResult[];
  state?: "open" | "jump";
  onToggle: () => void;
}) {
  const { fund, outcome } = result;
  const open = !!state;
  return (
    <li className="rounded-2xl border border-line bg-card shadow-panel">
      <h3>
        <button type="button" id={`fund-${fund.id}`} aria-expanded={open} aria-controls={`details-${fund.id}`}
          onClick={onToggle} className="group flex w-full scroll-mt-6 items-center gap-3 rounded-2xl p-5 text-left sm:gap-5 sm:px-7 sm:py-6">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
              <span className="text-xl leading-snug font-semibold tracking-tight">{fund.name}</span>
              <OutcomeBadge outcome={outcome} />
            </span>
            <span className="fund-preview" aria-hidden={open}>
              <span className="overflow-hidden text-sm text-soft"><span className="block pt-2">{preview(result)}</span></span>
            </span>
          </span>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-accent group-hover:bg-accent-wash">
            <Icon name="chevron" className="size-5 group-aria-expanded:rotate-180 motion-safe:transition-transform" />
          </span>
        </button>
      </h3>
      <div id={`details-${fund.id}`} className="fund-body" data-state={state} inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <FundDetails result={result} fits={fits} />
        </div>
      </div>
    </li>
  );
}

function FundDetails({ result, fits }: { result: FundResult; fits: FundResult[] }) {
  const { fund, checks } = result;
  return (
    <div className="px-5 pb-4 sm:px-7">
      <div className="rounded-xl bg-page px-4 py-3">
        <p className="font-medium">{ROUTE[result.route]}</p>
        <p className="mt-1 text-soft">
          <span className={fund.call.status === "closed" ? "font-semibold text-ink" : undefined}>
            {fund.call.text}
          </span>
          {" "}<Source href={fund.call.source} label={`Call details for ${fund.name}`} />
          {fund.size && (
            <> · {fund.size.text} <Source href={fund.size.source} label={`Funding amount for ${fund.name}`} /></>
          )}
        </p>
      </div>
      {fund.reviewNote && (
        <p className="mt-3 rounded-md bg-unclear-wash px-3 py-2 text-base">{fund.reviewNote}</p>
      )}
      <dl className="divide-y divide-line">
        {checks.map((check) => (
          <div key={check.label} className="grid gap-x-5 py-5 sm:grid-cols-[min(40%,9.5rem)_1fr]">
            <dt className="flex items-start gap-2 font-semibold">
              <StatusIcon status={check.status} className="mt-1.5 size-4" />
              <span>
                {check.label}
                <span className="block text-base font-normal text-soft">{STATUS[check.status]}</span>
              </span>
            </dt>
            <dd className="pl-6 sm:pl-0">
              {check.text}{" "}
              <Source href={check.source} label={`${check.label}, ${fund.name}`} />
              {check.needs && (
                <p className="mt-1">
                  <span className="font-semibold">What would need to be true: </span>
                  {check.needs}
                </p>
              )}
            </dd>
          </div>
        ))}
      </dl>

      {result.outcome === "no-fit" || result.outcome === "closed" ? (
        fits.length > 0 && (
          <p className="border-t border-line pt-4">
            <span className="font-semibold">Look at instead: </span>
            {LIST.format(fits.map((fit) => fit.fund.name))}
          </p>
        )
      ) : (
        <details className="border-t border-line pt-3">
          <summary className="min-h-11 py-2 font-semibold text-accent">
            {fund.criteria.length === 1 ? "1 more thing" : `${fund.criteria.length} more things`} to check yourself
            <span className="sr-only"> for {fund.name}</span>
          </summary>
          <p className="text-base text-soft">This check can’t judge these from your description.</p>
          <ul role="list" className="mt-2 space-y-2">
            {fund.criteria.map((criterion) => (
              <li key={criterion.text} className="flex items-start gap-2">
                <StatusIcon status="unclear" className="mt-1.5 size-4" />
                <span>
                  {criterion.text}. <Source href={criterion.source} label={`${criterion.text}, ${fund.name}`} />
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 border-t border-line pt-2 text-sm">
        <a href={fund.url} target="_blank" rel="noreferrer" className="btn-quiet gap-1">
          Fund website <Icon name="external" className="size-4" />
          <span className="sr-only"> for {fund.name} (opens in a new tab)</span>
        </a>
        <span className="text-soft">Sources checked {DATE.format(new Date(fund.lastChecked))}</span>
        <button type="button" className="btn-quiet gap-1 sm:ml-auto" onClick={() => scrollToSection("overview")}>
          Back to overview <Icon name="up" className="size-4" />
        </button>
      </div>
    </div>
  );
}

function Source({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="link text-sm">
      Source<span className="sr-only">: {label} (opens in a new tab)</span>
    </a>
  );
}
