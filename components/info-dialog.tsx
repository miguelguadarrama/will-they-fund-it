"use client";

import { useLanguage } from "./language";
import { useId, useRef, type ReactNode } from "react";
import { Icon } from "./icon";

export function InfoDialog({ title, trigger, className, children, onOpen, onClose, disabled }: {
  title: string;
  trigger: ReactNode;
  className: string;
  children: ReactNode;
  onOpen?: () => void;
  onClose?: () => void;
  disabled?: boolean;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  // Clear the upload before focus returns to the trigger. A queued native
  // close event could otherwise clear a file chosen after a quick reopen.
  function dismiss() {
    onClose?.();
    dialog.current?.close();
  }

  return (
    <>
      <button type="button" className={className} disabled={disabled} aria-haspopup="dialog"
        onClick={() => {
          onOpen?.();
          dialog.current?.showModal();
        }}>
        {trigger}
      </button>
      <dialog ref={dialog} aria-labelledby={heading} onCancel={onClose}
        className="m-auto w-[min(92%,30rem)] rounded-3xl bg-card p-[min(6vw,1.5rem)] text-start text-base font-normal text-pretty text-ink backdrop:bg-backdrop sm:p-9">
        <div className="flex items-start justify-between gap-2">
          <h2 id={heading} className="display text-3xl sm:text-4xl">{title}</h2>
          <button type="button" aria-label={t.close} onClick={dismiss}
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-page">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
