"use client";

import { createContext, Suspense, use, useContext, useState } from "react";
import { format, type Locale } from "@/lib/i18n";
import { useHome, useLanguage } from "./language";
import type { Assessment, FundPack, FundResult, Outcome, Summary } from "@/lib/types";
import { countryNames } from "@/lib/countries";
import { Emphasis } from "./emphasis";
import { Icon } from "./icon";
import { longDate } from "./long-date";
import { scrollToSection } from "./scroll";
import { StatusIcon } from "./status-icon";

const OUTCOME: Record<Outcome, { order: number; style: string }> = {
  "could-fit": { order: 0, style: "bg-met-wash text-met" },
  "with-partner": { order: 1, style: "bg-water-wash text-water" },
  unclear: { order: 2, style: "bg-unclear-wash text-unclear" },
  closed: { order: 3, style: "bg-page text-soft" },
  "no-fit": { order: 4, style: "bg-missing-wash text-missing" },
};

/** Set when a saved check is shown again, because it may be in another language than the page. */
const AnswerLanguage = createContext<Locale | undefined>(undefined);

/** Text written by the AI model. */
function Answer({ children }: { children: string }) {
  const lang = useContext(AnswerLanguage);
  return lang ? <bdi lang={lang} dir="auto">{children}</bdi> : children;
}

function Headline({ results, count }: { results: FundResult[]; count: number }) {
  const { lang } = useLanguage();
  const { result: r } = useHome();
  if (count) {
    const title = results.length === 1 ? r.single : format(r.multiple, {
      n: count.toLocaleString(lang), total: results.length.toLocaleString(lang),
    });
    return <Emphasis text={title} />;
  }
  if (results.some(result => result.outcome === "unclear")) return r.unclear;
  if (results.some(result => result.outcome === "closed")) return results.length === 1 ? r.closed : r.now;
  return results.length === 1 ? r.no : r.none;
}

function OutcomeBadge({ outcome, compact }: { outcome: Outcome; compact?: boolean }) {
  const home = useHome();
  const label = home.outcome[outcome];
  const short = outcome === "could-fit" ? home.direct : outcome === "with-partner" ? home.partner : null;
  const { style } = OUTCOME[outcome];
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

function Preview({ result: { fund, checks, outcome } }: { result: FundResult }) {
  const home = useHome();
  if (outcome !== "no-fit" && outcome !== "unclear") return fund.call.text;
  const status = outcome === "no-fit" ? "missing" : "unclear";
  const reasons = checks.flatMap((check) => check.status === status && check.hint ? [check.hint] : []);
  if (fund.call.status === "closed") reasons.push(home.outcome.closed);
  return reasons.slice(0, 2).join(" · ");
}

function SaveStatus({ saved }: { saved: Promise<boolean> }) {
  const { saved: s } = useHome();
  return use(saved) ? s.success : s.unsaved;
}

export function Results({
  summary,
  shortened,
  saved,
  earlier,
  results,
  onEdit,
  onRestart,
}: {
  summary: Summary;
  shortened: boolean;
  saved?: Promise<boolean>;
  /** Set when a saved check is shown again. */
  earlier?: { checked: string; changed: boolean; lang: Locale };
  results: FundResult[];
  onEdit: () => void;
  onRestart: () => void;
}) {
  // Preserve the directory's alphabetical order within each outcome.
  const ai = results.some((result) => result.assessment);
  const ordered = [...results].sort((a, b) => OUTCOME[a.outcome].order - OUTCOME[b.outcome].order);
  const fits = ordered.filter((r) => r.outcome === "could-fit" || r.outcome === "with-partner");
  const [expanded, setExpanded] = useState<Map<string, "open" | "jump">>(() => new Map(fits.map((r) => [r.fund.id, "open"])));
  const { lang, t } = useLanguage();
  const { result: r, fallback, saved: messages } = useHome();
  const names = countryNames(lang);
  const list = new Intl.ListFormat(lang);
  const details = [
    summary.themes.length ? list.format(summary.themes.map(theme => t.themes[theme])) : r.noTheme,
    list.format(summary.countries.map(c => names[c])) || r.noCountry,
    summary.org ? t.orgs[summary.org] : r.noOrg,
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
    <AnswerLanguage value={earlier?.lang}>
    <section id="overview" tabIndex={-1} className="step max-w-[64rem] scroll-mt-24">
      <h1 data-step-heading tabIndex={-1} className="display">
        <Headline results={ordered} count={fits.length} />
      </h1>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-soft first-letter:uppercase">{details.join(" · ")}</p>
        <div className="flex flex-wrap gap-x-5 text-sm">
          <button type="button" className="btn-quiet" onClick={onEdit}>{r.edit}</button>
          <button type="button" className="btn-quiet" onClick={onRestart}>{r.restart}</button>
        </div>
      </div>
      {saved && (
        <p role="status" className="mt-2 text-sm text-soft">
          <Suspense fallback={messages.saving}><SaveStatus saved={saved} /></Suspense>
        </p>
      )}
      {shortened && (
        <p className="mt-4 rounded-xl bg-unclear-wash px-5 py-3">
          {r.short}
        </p>
      )}
      {earlier && (
        <p className="mt-4 rounded-xl bg-accent-wash px-5 py-3">
          {format(r.earlier, { date: longDate(earlier.checked, lang) })}{earlier.changed && " " + r.changed}
        </p>
      )}
      {!ai && !earlier?.changed && <p className="mt-4 rounded-xl bg-unclear-wash px-5 py-3">{fallback}</p>}

      <ol role="list" aria-label={r.ranking} className="fund-overview">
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
              <span className="mt-3 text-lg leading-snug font-semibold tracking-tight max-[38rem]:mt-2 max-[38rem]:text-[0.95rem]"><bdi lang="en">{result.fund.name}</bdi></span>
              {ai && !result.assessment && <span className="mt-1 text-sm font-medium text-unclear">{r.basicLabel}</span>}
              <span className="mt-1 text-sm text-soft max-[38rem]:hidden"><Preview result={result} /></span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-soft">{ai ? r.label : r.basicDisclaimer}</p>

      <h2 className="display mt-10 text-[2rem]">{r.details}</h2>
      <ol role="list" className="mt-5 space-y-4">
        {ordered.map((result) => (
          <FundCard key={result.fund.id} result={result} fits={fits} flag={ai && !result.assessment} state={expanded.get(result.fund.id)}
            onToggle={() => setOpen(result.fund.id, expanded.has(result.fund.id) ? "close" : "open")} />
        ))}
      </ol>
    </section>
    </AnswerLanguage>
  );
}

function FundCard({ result, fits, flag, state, onToggle }: {
  result: FundResult;
  fits: FundResult[];
  /** The other funds were assessed, but this one wasn't. */
  flag: boolean;
  state?: "open" | "jump";
  onToggle: () => void;
}) {
  const { fund, outcome } = result;
  const { result: r } = useHome();
  const open = !!state;
  return (
    <li className="rounded-2xl border border-line bg-card shadow-panel">
      <h3>
        <button type="button" id={`fund-${fund.id}`} aria-expanded={open} aria-controls={`details-${fund.id}`}
          onClick={onToggle} className="group flex w-full scroll-mt-6 items-center gap-3 rounded-2xl p-5 text-start sm:gap-5 sm:px-7 sm:py-6">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
              <span className="text-xl leading-snug font-semibold tracking-tight"><bdi lang="en">{fund.name}</bdi></span>
              <OutcomeBadge outcome={outcome} />
              {flag && <span className="text-sm font-medium text-unclear">{r.basicLabel}</span>}
            </span>
            <span className="fund-preview" aria-hidden={open}>
              <span className="overflow-hidden text-sm text-soft"><span className="block pt-2"><Preview result={result} /></span></span>
            </span>
          </span>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-page text-accent group-hover:bg-accent-wash">
            <Icon name="chevron" className="size-5 group-aria-expanded:rotate-180 motion-safe:transition-transform" />
          </span>
        </button>
      </h3>
      <div id={`details-${fund.id}`} className="fund-body" data-state={state} inert={!open}>
        <div className="relative min-h-0 overflow-hidden">
          <FundDetails result={result} fits={fits} flag={flag} />
        </div>
      </div>
    </li>
  );
}

function FundDetails({ result, fits, flag }: { result: FundResult; fits: FundResult[]; flag: boolean }) {
  const { lang, t } = useLanguage();
  const { route, result: r, status } = useHome();
  const { fund, checks, assessment } = result;
  const date = longDate(fund.lastChecked, lang, "UTC");
  return (
    <div className="wrap-anywhere px-5 pb-4 sm:px-7">
      {flag && <p className="mb-3 rounded-md bg-unclear-wash px-3 py-2 text-base">{r.basic}</p>}
      {assessment && <p className="mb-4"><Answer>{assessment.summary}</Answer></p>}
      <div className="rounded-xl bg-page px-4 py-3">
        <p className="font-medium">{route[result.route]}</p>
        <p className="mt-1 text-soft">
          <span className={fund.call.status === "closed" ? "font-semibold text-ink" : undefined}>
            {fund.call.text}
          </span>
          {" "}<Source href={fund.call.source} label={format(r.call, { name: fund.name })} />
          {fund.size && (
            <> · {fund.size.text} <Source href={fund.size.source} label={format(r.amount, { name: fund.name })} /></>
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
                <span className="block text-base font-normal text-soft">{status[check.status]}</span>
              </span>
            </dt>
            <dd className="ps-6 sm:ps-0">
              {check.reason && <p className="mb-1">{check.unverified ? r.unverified : <Answer>{check.reason}</Answer>}</p>}
              <Quote text={check.quote} />
              <span className={check.reason ? "text-base text-soft" : undefined}>{check.text}</span>{" "}
              <Source href={check.source} guidance={check.guidanceSource} label={`${check.label}, ${fund.name}`} />
              {check.needs && (
                <p className="mt-1">
                  <span className="font-semibold">{r.needs} </span>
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
            <span className="font-semibold">{r.instead} </span>
            {new Intl.ListFormat(lang).format(fits.map((fit) => fit.fund.name))}
          </p>
        )
      ) : assessment ? null : (
        <details className="border-t border-line pt-3">
          <summary className="min-h-11 py-2 font-semibold text-accent">
            {format(r.criteria, { n: fund.criteria.length.toLocaleString(lang) })}
            <span className="sr-only"> · <bdi lang="en">{fund.name}</bdi></span>
          </summary>
          <p className="text-base text-soft">{r.cannot}</p>
          <ul role="list" className="mt-2 space-y-2">
            {fund.criteria.map((criterion) => (
              <li key={criterion.text} className="flex items-start gap-2">
                <StatusIcon status="unclear" className="mt-1.5 size-4" />
                <span>
                  {criterion.text} <Source href={criterion.source} guidance={criterion.guidance?.source} label={`${criterion.text}, ${fund.name}`} />
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {assessment && result.outcome !== "no-fit" && <Evidence assessment={assessment} fund={fund} />}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 border-t border-line pt-2 text-sm">
        <a href={fund.url} target="_blank" rel="noreferrer" className="btn-quiet gap-1">
          {r.site} <Icon name="external" className="size-4" />
          <span className="sr-only"> · <bdi lang="en">{fund.name}</bdi> {t.tab}</span>
        </a>
        <span className="text-soft">{format(r.date, { date })}</span>
        <button type="button" className="btn-quiet gap-1 sm:ms-auto" onClick={() => scrollToSection("overview")}>
          {r.back} <Icon name="up" className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** How the text measures up to each of the fund's further criteria, and what to think about next. */
function Evidence({ assessment: { criteria, questions }, fund }: { assessment: Assessment; fund: FundPack }) {
  const { result: r, status } = useHome();
  return (
    <>
      <h4 className="border-t border-line pt-5 font-semibold">{r.evidence}</h4>
      <ul role="list" className="mt-3 space-y-5">
        {fund.criteria.map((criterion, i) => (
          <li key={criterion.text} className="grid grid-cols-[auto_1fr] gap-x-2">
            <StatusIcon status={criteria[i].status} className="mt-1.5 size-4" />
            <div>
              <p>
                <span className="font-medium">{criterion.text}</span>{" "}
                <span className="text-base text-soft">({status[criteria[i].status]})</span>{" "}
                <Source href={criterion.source} guidance={criterion.guidance?.source} label={`${criterion.text}, ${fund.name}`} />
              </p>
              <p className="mt-1">{criteria[i].unverified ? r.unverified : <Answer>{criteria[i].reason}</Answer>}</p>
              <Quote text={criteria[i].quote} />
            </div>
          </li>
        ))}
      </ul>
      {questions.length > 0 && (
        <>
          <h4 className="mt-5 border-t border-line pt-5 font-semibold">{r.questions}</h4>
          <ul className="mt-2 list-disc space-y-1.5 ps-5 marker:text-accent">
            {questions.map((question) => <li key={question}><Answer>{question}</Answer></li>)}
          </ul>
        </>
      )}
    </>
  );
}

/** The applicant's own words, so they can see what a finding rests on. */
function Quote({ text }: { text?: string }) {
  const { result: r } = useHome();
  if (!text) return null;
  return (
    <blockquote className="my-2 border-s-3 border-line ps-3 text-base text-soft">
      <span className="sr-only">{r.wrote} </span>
      <q dir="auto">{text}</q>
    </blockquote>
  );
}

function Source({ href, label, guidance }: { href: string; label: string; guidance?: string }) {
  const { t } = useLanguage();
  const { result: r } = useHome();
  const link = (url: string, text: string) => (
    <a href={url} target="_blank" rel="noreferrer" className="link text-sm">
      {text}<span className="sr-only">: {label} {t.tab}</span>
    </a>
  );
  return (
    <>
      {link(href, r.source)}
      {guidance && guidance !== href && <> · {link(guidance, r.guidance)}</>}
    </>
  );
}
