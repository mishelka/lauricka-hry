import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { nearestScrollRoot } from "../scrollRoot";
import s from "./MobileFilterDock.module.scss";

const unitInterval = (value: number) => Math.min(1, Math.max(0, value));

export function MobileFilterDock({ scene, children, mobileOnly = false, appearance, accessory }: { scene: RefObject<HTMLDivElement>; children: ReactNode; mobileOnly?: boolean; appearance?: "catalog" | "progress"; accessory?: ReactNode }) {
  const marker = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const [accessoryDocked, setAccessoryDocked] = useState(false);

  useEffect(() => {
    const origin = marker.current;
    const element = dock.current;
    const currentScene = scene.current;
    if (!origin || !element || !currentScene) return;
    const root = nearestScrollRoot(origin);
    const target = root ?? window;
    const toolbar = appearance
      ? origin.parentElement?.querySelector("[data-menu-scroll-marker]")?.nextElementSibling
      : undefined;
    let scheduled = 0;

    function sync() {
      if (!origin || !element || !currentScene) return;
      scheduled = 0;
      const rootTop = root ? root.getBoundingClientRect().top + root.clientTop : 0;
      const dockStyle = getComputedStyle(element);
      if (toolbar && dockStyle.getPropertyValue("--catalog-sticky-enabled").trim() === "1") {
        const toolbarTop = Number.parseFloat(getComputedStyle(toolbar).top) || 0;
        element.style.setProperty("--catalog-header-end", `${toolbarTop + toolbar.getBoundingClientRect().height}px`);
        const stickyTop = Number.parseFloat(getComputedStyle(element).top) || 0;
        const margin = Number.parseFloat(dockStyle.marginBlockStart) || 0;
        const distance = origin.getBoundingClientRect().top + margin - rootTop - stickyTop;
        const scroll = root ? root.scrollTop : window.scrollY;
        const travel = Math.max(1, distance + scroll);
        element.dataset.docked = String(distance <= 1);
        setAccessoryDocked(distance <= 1);
        currentScene.style.setProperty("--catalog-compact", String(unitInterval(1 - distance / travel)));
        return;
      }
      const end = Number.parseFloat(dockStyle.top) || 0;
      // The marker stays in document flow; unlike the sticky toolbar its position never freezes.
      const distance = origin.getBoundingClientRect().top - rootTop - end;
      const travel = origin.offsetTop - end;
      const progress = unitInterval(1 - distance / Math.max(1, travel));
      element.style.setProperty("--dock-progress", String(progress));
      element.dataset.docked = String(distance <= 1);
      setAccessoryDocked(distance <= 1);
      currentScene.style.setProperty("--mobile-title-opacity", String(1 - unitInterval((progress - .72) / .28)));
    }
    function schedule() {
      if (!scheduled) scheduled = window.requestAnimationFrame(sync);
    }

    const observer = toolbar && typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (toolbar) observer?.observe(toolbar);
    sync();
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.cancelAnimationFrame(scheduled);
      observer?.disconnect();
      currentScene.style.removeProperty("--mobile-title-opacity");
      currentScene.style.removeProperty("--catalog-compact");
    };
  }, [appearance, scene]);

  return <>
    <div ref={marker} className={s.marker} aria-hidden="true" />
    <div ref={dock} className={s.dock} data-mobile-filter-dock data-appearance={appearance} data-mobile-only={mobileOnly || undefined} data-accessory-docked={(accessory && accessoryDocked) || undefined}>
      {children}
      {accessory && accessoryDocked && <div className={s.accessory}>{accessory}</div>}
    </div>
  </>;
}
