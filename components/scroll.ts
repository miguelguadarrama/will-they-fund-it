import { useEffect } from "react";

const reducedMotion = "(prefers-reduced-motion: reduce)";

// Section jumps and wheel input share one animation for the page viewport.
let frame = 0;
let wheelTarget: number | undefined;

function stop() {
  cancelAnimationFrame(frame);
  wheelTarget = undefined;
}

function glideToSection(target: number) {
  stop();
  const start = window.scrollY;
  const distance = target - start;
  const started = performance.now();
  const duration = Math.min(900, 450 + Math.abs(distance) * 0.4);

  function tick(now: number) {
    const t = Math.min(1, Math.max(0, now - started) / duration);
    const progress = (1 - Math.cos(Math.PI * t)) / 2;
    window.scrollTo(0, start + distance * progress);
    if (t < 1) frame = requestAnimationFrame(tick);
  }

  frame = requestAnimationFrame(tick);
}

function glideWheelTo(target: number) {
  // Keep the same animation running as more wheel events arrive.
  if (wheelTarget !== undefined) {
    wheelTarget = target;
    return;
  }
  stop();
  wheelTarget = target;
  let position = window.scrollY;
  let previous = performance.now();

  function tick(now: number) {
    if (wheelTarget === undefined) return;
    const elapsed = Math.max(0, now - previous);
    previous = now;
    // Time-based damping keeps the glide consistent across refresh rates.
    position += (wheelTarget - position) * (1 - Math.exp(-elapsed / 45));
    if (Math.abs(wheelTarget - position) < 0.5) {
      window.scrollTo(0, wheelTarget);
      wheelTarget = undefined;
      return;
    }
    window.scrollTo(0, position);
    frame = requestAnimationFrame(tick);
  }

  frame = requestAnimationFrame(tick);
}

export function useLandingScroll() {
  useEffect(() => {
    const motion = window.matchMedia(reducedMotion);

    function onWheel(event: WheelEvent) {
      const targetElement = event.target;
      if (
        motion.matches || event.defaultPrevented || !event.cancelable ||
        event.ctrlKey || event.metaKey || event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        (targetElement instanceof Element && targetElement.closest("dialog, select")) ||
        (targetElement instanceof HTMLTextAreaElement && targetElement.scrollHeight > targetElement.clientHeight)
      ) {
        stop();
        return;
      }

      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1;
      const delta = event.deltaY * unit;
      const y = window.scrollY;
      // Accumulate successive wheel ticks, dropping momentum on reversal.
      const base = wheelTarget !== undefined && (wheelTarget - y) * delta > 0 ? wheelTarget : y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const target = Math.max(0, Math.min(max, base + delta));
      if (target === y) return stop();
      event.preventDefault();
      glideWheelTo(target);
    }

    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("wheel", onWheel, { signal, passive: false });
    window.addEventListener("pointerdown", stop, { signal });
    window.addEventListener("keydown", stop, { signal });
    motion.addEventListener("change", () => {
      if (motion.matches) stop();
    }, { signal });
    return () => {
      controller.abort();
      stop();
    };
  }, []);
}

/** Move keyboard focus with the viewport without adding a step to browser history. */
export function scrollToSection(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  section.focus({ preventScroll: true });
  if (window.matchMedia(reducedMotion).matches) {
    section.scrollIntoView({ behavior: "instant" });
  } else if (id === "funds") {
    glideToSection(window.scrollY + section.getBoundingClientRect().top);
  } else {
    section.scrollIntoView({ behavior: "smooth" });
  }
}
