import { useLayoutEffect, useRef } from "react";
import type { GamePage } from "../../components/glass/molecules/GameMainMenu";

function readPosition(key: string) {
  try {
    const position = Number(sessionStorage.getItem(key));
    return Number.isFinite(position) ? Math.max(0, position) : 0;
  } catch {
    return 0;
  }
}

// A reload restores this tab's place; navigating to a different section still starts at the top.
export function usePrototypeScroll(page: GamePage, game?: string) {
  const hasMounted = useRef(false);
  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    const restore = !hasMounted.current;
    hasMounted.current = true;
    if (game) return;

    const key = `glass-prototype-scroll:${page}`;
    window.scrollTo(0, restore ? readPosition(key) : 0);
    let frame = 0;
    let position = window.scrollY;
    function save() {
      try { sessionStorage.setItem(key, String(position)); } catch { /* Storage can be disabled. */ }
    }
    function onScroll() {
      position = Math.max(0, window.scrollY);
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; save(); });
    }
    function onPageHide() {
      position = Math.max(0, window.scrollY);
      save();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onPageHide);
      window.cancelAnimationFrame(frame);
      save();
    };
  }, [page, game]);
}

