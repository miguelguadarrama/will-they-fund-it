"use client";

import { useHome, useLanguage } from "./language";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { checkFund } from "@/lib/check";
import { readSummary, type Reading } from "@/lib/read-summary";
import type { FundPack, Summary } from "@/lib/types";
import { Footer } from "./footer";
import { Header } from "./header";
import { Composer } from "./composer";
import { Results } from "./results";
import { SummaryForm } from "./summary-form";

type Step = "write" | "confirm" | "results";
type Source = { ai: boolean } & ({ kind: "typed"; text: string } | { kind: "document"; shortened: boolean });

const HASH: Record<Step, string> = { write: "", confirm: "#summary", results: "#results" };

const EMPTY: Summary = { themes: [], countries: [], org: null, beneficiaries: "" };

export function Checker({ funds, children }: { funds: FundPack[]; children: ReactNode }) {
  const { lang, t } = useLanguage();
  const home = useHome();
  const [step, setStep] = useState<Step>("write");
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  const [summary, setSummary] = useState<Summary>(EMPTY);
  const [selected, setSelected] = useState(() => funds.map((fund) => fund.id));
  const top = useRef<HTMLElement>(null);
  const moved = useRef(false);

  // Old history entries may point at a discarded draft or an empty selection.
  const canConfirm = source !== null;
  const canShowResults = canConfirm && selected.length > 0;

  // The browser's Back button moves between steps instead of losing the idea.
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      const target = (Object.keys(HASH) as Step[]).find((s) => HASH[s] === window.location.hash);
      moved.current = true;
      const next = target === "results" && !canShowResults ? "confirm" : target;
      if (!canConfirm || next !== target) {
        window.history.replaceState(null, "", window.location.pathname + (canConfirm ? HASH.confirm : ""));
      }
      setStep(canConfirm ? next ?? "write" : "write");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [canConfirm, canShowResults]);

  // Each step starts at its heading, for screen readers as well as the eye.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    window.scrollTo(0, 0);
    top.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true });
  }, [step]);

  function go(next: Step) {
    moved.current = true;
    window.history.pushState(null, "", window.location.pathname + HASH[next]);
    setStep(next);
  }

  async function submitIdea() {
    // Keep the user's corrections if they come back without changing the text.
    if (source?.kind !== "typed" || text !== source.text) {
      setReading(true);
      const { summary, ai } = await readSummary(text, lang, home.reader);
      setReading(false);
      setSummary(summary);
      setSource({ kind: "typed", text, ai });
    }
    go("confirm");
  }

  function checkDocument({ summary, ai }: Reading, shortened: boolean) {
    // Keep the draft independent. Only the summary is needed after the check.
    setSummary(summary);
    setSource({ kind: "document", shortened, ai });
    setSelected(funds.map((fund) => fund.id));
    go("results");
  }

  return (
    <>
      <Header
        dirty={!!text || !!source}
        onHome={() => step === "write" ? window.scrollTo(0, 0) : go("write")}
        showFunds={step === "write"}
      />
      <main id="main" tabIndex={-1} ref={top}>
        {step === "write" && (
          <>
            <Composer text={text} reading={reading} onChange={setText}
              onSubmit={submitIdea} onDocument={checkDocument} />
            {children}
          </>
        )}
        {step === "confirm" && (
          <SummaryForm
            text={source?.kind === "typed" ? source.text : undefined}
            ai={source?.ai ?? false}
            summary={summary}
            onSummary={setSummary}
            funds={funds}
            selected={selected}
            onSelected={setSelected}
            onEdit={() => go("write")}
            onSubmit={() => go("results")}
          />
        )}
        {step === "results" && (
          <Results
            summary={summary}
            shortened={source?.kind === "document" && source.shortened}
            // Typed ideas showed this on the summary step, where people could act on it.
            keyWordsOnly={source?.kind === "document" && !source.ai}
            results={funds.filter(f => selected.includes(f.id)).map(f =>
              checkFund(summary, f, { lang, checks: home.checks, themes: t.themes }),
            )}
            onEditSummary={() => go("confirm")}
            onRestart={() => {
              setText("");
              setSource(null);
              setSummary(EMPTY);
              setSelected(funds.map((fund) => fund.id));
              go("write");
            }}
          />
        )}
      </main>
      <Footer />
    </>
  );
}
