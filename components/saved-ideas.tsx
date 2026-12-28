"use client";

import { useRef, useState } from "react";
import { listIdeas, openIdea, removeIdeas } from "@/app/actions";
import { prepareHistory } from "@/lib/prepare-history";
import { format } from "@/lib/i18n";
import type { Reopened, SavedIdea } from "@/lib/saved-check";
import { settled } from "@/lib/settled";
import { Icon } from "./icon";
import { InfoDialog } from "./info-dialog";
import { useHome, useLanguage } from "./language";
import { longDate } from "./long-date";

/** The ideas checked in this browser. There are no accounts, so a code in browser storage finds them. */
export function SavedIdeas({ onOpen, pendingSave }: {
  onOpen: (idea: Reopened) => void;
  pendingSave: () => Promise<boolean> | null;
}) {
  const { lang } = useLanguage();
  const { saved: s } = useHome();
  const body = useRef<HTMLDivElement>(null);
  /** Goes up with each request and on closing, so late answers are ignored. */
  const latest = useRef(0);
  const [ideas, setIdeas] = useState<SavedIdea[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  /** One request at a time. Each gives null when it fails or is out of date. */
  async function send<T>(ask: () => Promise<T | null>): Promise<T | null> {
    const request = ++latest.current;
    setBusy(true);
    setFailed(false);
    const answer = await settled(ask());
    if (request !== latest.current) return null;
    setBusy(false);
    setFailed(!answer);
    return answer;
  }

  async function load() {
    setFailed(false);
    setIdeas(null);
    const list = await send(async () => {
      // A quick return from results must include the check that just finished.
      await pendingSave();
      return await prepareHistory(false) ? listIdeas() : null;
    });
    if (list) setIdeas(list);
  }

  async function open(id: string) {
    const idea = await send(() => openIdea(id));
    if (idea) onOpen(idea);
  }

  async function remove(id: string | null) {
    if (!confirm(id ? s.confirm : s.confirmAll)) return;
    if (!await send(() => removeIdeas(id))) return;
    setIdeas((current) => id && current ? current.filter((idea) => idea.id !== id) : []);
    // The button that was pressed is gone.
    body.current?.focus();
  }

  function close() {
    latest.current++;
    setBusy(false);
  }

  return (
    <InfoDialog title={s.title} className="size-11 rounded-full hover:bg-accent-wash hover:text-accent" onOpen={load} onClose={close}
      trigger={<>
        <span aria-hidden title={s.title} className="grid size-full place-items-center"><Icon name="clock" /></span>
        <span className="sr-only">{s.title}</span>
      </>}>
      <div ref={body} tabIndex={-1} aria-busy={busy} className="mt-4 text-soft outline-none">
        <div role="status">
          {busy && !ideas && <p>{s.loading}</p>}
          {failed && <p className="mb-3 rounded-xl bg-unclear-wash px-4 py-3 text-ink">{s.error}</p>}
          {ideas?.length === 0 && <p>{s.empty}</p>}
        </div>
        <p className="mt-2 text-sm">{s.note}</p>
        {!!ideas?.length && (
          <>
            <ul role="list" className="mt-3 divide-y divide-line border-y border-line">
              {ideas.map(({ id, start, checked, expires }) => (
                <li key={id} className="py-3">
                  <button type="button" disabled={busy} onClick={() => open(id)} className="link w-full text-start">
                    <bdi dir="auto" className="line-clamp-2">{start}</bdi>
                  </button>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
                    <span>{format(s.dates, { date: longDate(checked, lang), until: longDate(expires, lang) })}</span>
                    <button type="button" disabled={busy} onClick={() => remove(id)} className="btn-quiet">
                      {s.remove}<span className="sr-only">: <bdi>{start.slice(0, 60)}</bdi></span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" disabled={busy} onClick={() => remove(null)} className="btn-quiet mt-2 text-sm">
              {s.removeAll}
            </button>
          </>
        )}
      </div>
    </InfoDialog>
  );
}
