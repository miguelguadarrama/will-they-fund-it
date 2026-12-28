"use client";

import { useHome, useLanguage } from "./language";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { checkIdea } from "@/app/actions";
import { prepareHistory } from "@/lib/prepare-history";
import { assessedFund, checkFund } from "@/lib/check";
import { runCheck, type Checked, type Progress as Steps } from "@/lib/run-check";
import { settled } from "@/lib/settled";
import type { Reopened } from "@/lib/saved-check";
import type { Locale } from "@/lib/i18n";
import type { FundPack } from "@/lib/types";
import { Footer } from "./footer";
import { Header } from "./header";
import { Composer } from "./composer";
import { Progress } from "./progress";
import { Results } from "./results";
import { useIdeaRemoval } from "./idea-removal";
import { SavedIdeas } from "./saved-ideas";

type Step = "write" | "checking" | "results";
type Source = { text: string; document: boolean; shortened: boolean };
/** For a check opened from "Your ideas": when it was made, and whether a fund has changed since. */
type Earlier = { checked: string; changed: boolean; lang: Locale };

const RESULTS_HASH = "#results";
const START: Steps = { read: false, done: [] };

export function Checker({ funds, children, checkAction }: {
  funds: FundPack[];
  children: ReactNode;
  checkAction: typeof checkIdea;
}) {
  const { lang, t } = useLanguage();
  const home = useHome();
  const [step, setStep] = useState<Step>("write");
  const [text, setText] = useState("");
  const [progress, setProgress] = useState(START);
  const [result, setResult] = useState<(Checked & {
    source: Source; ideaId?: string; saved?: Promise<boolean>; earlier?: Earlier;
  }) | null>(null);
  const draftId = useRef<string | undefined>(undefined);
  const top = useRef<HTMLElement>(null);
  const moved = useRef(false);
  /** Goes up with each check, so the answers to a cancelled one are ignored. */
  const run = useRef(0);
  const pendingSave = useRef<Promise<boolean> | null>(null);

  useIdeaRemoval((ids) => {
    if (draftId.current && ids.includes(draftId.current)) {
      draftId.current = undefined;
      setText("");
    }
    if (!result?.ideaId || !ids.includes(result.ideaId)) return;
    setResult(null);
    if (step === "results") {
      moved.current = true;
      window.history.replaceState(null, "", window.location.pathname);
      setStep("write");
    }
  });

  // The browser's Back button moves between steps instead of losing the idea.
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      run.current++;
      moved.current = true;
      // Old history entries may point at results that are gone.
      const back = window.location.hash === RESULTS_HASH && result;
      if (window.location.hash && !back) window.history.replaceState(null, "", window.location.pathname);
      setStep(back ? "results" : "write");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [result]);

  // Each step starts at its heading, for screen readers as well as the eye.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    window.scrollTo(0, 0);
    top.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true });
  }, [step]);

  function go(next: Step) {
    moved.current = true;
    // The progress step isn't somewhere to go back to, so it stays out of the history.
    if (next !== "checking") {
      window.history.pushState(null, "", window.location.pathname + (next === "results" ? RESULTS_HASH : ""));
    }
    setStep(next);
  }

  async function check(source: Source) {
    // Nothing to do again when the text hasn't changed and every fund was assessed.
    if (result?.source.text === source.text &&
        funds.every(({ id, revision }) => result.assessments[id]?.revision === revision)) {
      setResult({ ...result, source });
      return go("results");
    }
    const id = ++run.current;
    setProgress(START);
    go("checking");
    await prepareHistory(true);
    if (id !== run.current) return;
    const request = settled(checkAction(source.text, lang, source.shortened));
    const checked = await runCheck(request, source.text, funds, lang, home.reader, (steps) => {
      if (id === run.current) setProgress(steps);
    });
    if (id !== run.current) return;
    // Start saving only after the cancellation window closes. Never hold up results.
    const response = await request;
    const saved = settled(response?.save).then(async (save) =>
      save !== null && await settled(save()) === true);
    pendingSave.current = saved;
    if (!source.document) draftId.current = response?.id;
    setResult({ ...checked, source, ideaId: response?.id, saved });
    go("results");
  }

  function reopen(ideaId: string, { text, shortened, lang, checked, revisions, ...saved }: Reopened) {
    setResult({
      ...saved, ideaId,
      source: { text, document: false, shortened },
      earlier: {
        checked, lang,
        // The same funds, with the same rules. Added and removed funds count as changes too.
        changed: Object.keys(revisions).length !== funds.length ||
          funds.some(({ id, revision }) => revisions[id] !== revision),
      },
    });
    go("results");
  }

  function cancel() {
    run.current++;
    moved.current = true;
    setStep("write");
  }

  function edit() {
    // Here the text comes from a saved idea, so the draft may be a different one.
    if (result?.earlier && text !== result.source.text) {
      if (text && !confirm(home.saved.replace)) return;
      draftId.current = result.ideaId;
      setText(result.source.text);
    }
    // A document's text can be edited too, unless that would replace a draft.
    if (result?.source.document && !text) {
      draftId.current = result.ideaId;
      setText(result.source.text);
    }
    go("write");
  }

  const copy = { lang, checks: home.checks, themes: t.themes };

  return (
    <>
      <Header
        dirty={!!text || !!result || step === "checking"}
        onHome={() => step === "write" ? window.scrollTo(0, 0) : step === "checking" ? cancel() : go("write")}
        showFunds={step === "write"}
      >
        {step === "write" && <SavedIdeas onOpen={reopen} pendingSave={() => pendingSave.current} />}
      </Header>
      <main id="main" tabIndex={-1} ref={top}>
        {step === "write" && (
          <>
            <Composer text={text} onChange={(value) => { draftId.current = undefined; setText(value); }}
              onSubmit={() => check({ text, document: false, shortened: false })}
              onDocument={(document, shortened) => check({ text: document, document: true, shortened })} />
            {children}
          </>
        )}
        {step === "checking" && <Progress steps={progress} funds={funds} onCancel={cancel} />}
        {step === "results" && result && (
          <Results
            summary={result.summary}
            shortened={result.source.shortened}
            saved={result.saved}
            earlier={result.earlier}
            results={funds.map((fund) => {
              const assessment = result.assessments[fund.id];
              return assessment?.revision === fund.revision
                ? assessedFund(result.summary, assessment, fund, copy)
                : checkFund(result.basic ?? result.summary, fund, copy);
            })}
            onEdit={edit}
            onRestart={() => {
              draftId.current = undefined;
              setText("");
              setResult(null);
              go("write");
            }}
          />
        )}
      </main>
      <Footer />
    </>
  );
}
