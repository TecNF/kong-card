import { useEffect, useRef } from "react";

/**
 * Offer to save a visitor's progress when they are about to go. Browsers only
 * allow their own generic warning while a page closes, so `ask` runs when:
 * the visitor cancels that warning, moves the mouse out towards the tab bar,
 * or comes back after leaving on a phone. Declining stops it for the session.
 */
export function useLeavePrompt(active: boolean, ask: () => void) {
  const run = useRef(ask);
  run.current = ask;

  useEffect(() => {
    if (!active) return;
    let away = false;
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
      window.setTimeout(() => run.current(), 400);
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY <= 0) run.current();
    };
    const onVisible = () => {
      if (document.visibilityState === "hidden") away = true;
      else if (away) run.current();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("mouseout", onOut);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active]);
}
