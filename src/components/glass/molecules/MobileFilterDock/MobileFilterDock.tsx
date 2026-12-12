import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { nearestScrollRoot } from "../scrollRoot";
import s from "./MobileFilterDock.module.scss";

const unitInterval = (value: number) => Math.min(1, Math.max(0, value));

export function MobileFilterDock({ scene, children, mobileOnly = false }: { scene: RefObject<HTMLDivElement>; children: ReactNode; mobileOnly?: boolean }) {
  const marker = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const origin = marker.current;
    const element = dock.current;
    const currentScene = scene.current;
    if (!origin || !element || !currentScene) return;
    const root = nearestScrollRoot(origin);
    const target = root ?? window;
    let scheduled = 0;

    function sync() {
      if (!origin || !element || !currentScene) return;
      scheduled = 0;
      const rootTop = root ? root.getBoundingClientRect().top + root.clientTop : 0;
      const end = Number.parseFloat(getComputedStyle(element).top) || 0;
      // The marker stays in document flow; unlike the sticky toolbar its position never freezes.
      const distance = origin.getBoundingClientRect().top - rootTop - end;
      const travel = origin.offsetTop - end;
      const progress = unitInterval(1 - distance / Math.max(1, travel));
      element.style.setProperty("--dock-progress", String(progress));
      element.dataset.docked = String(distance <= 1);
      currentScene.style.setProperty("--mobile-title-opacity", String(1 - unitInterval((progress - .72) / .28)));
    }
    function schedule() {
      if (!scheduled) scheduled = window.requestAnimationFrame(sync);
    }

    sync();
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.cancelAnimationFrame(scheduled);
      currentScene.style.removeProperty("--mobile-title-opacity");
    };
  }, [scene]);

  return <>
    <div ref={marker} className={s.marker} aria-hidden="true" />
    <div ref={dock} className={s.dock} data-mobile-filter-dock data-mobile-only={mobileOnly || undefined}>{children}</div>
  </>;
}
