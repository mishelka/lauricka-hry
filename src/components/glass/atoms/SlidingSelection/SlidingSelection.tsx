import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import s from "./SlidingSelection.module.scss";

type Frame = { x: number; y: number; width: number; height: number };

function sameFrame(a: Frame | null, b: Frame) {
  return a !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function useSlidingSelection(activeSelector: string, layout: unknown, current?: string, enabled = true) {
  const track = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<Frame | null>(null);

  useLayoutEffect(() => {
    const group = track.current;
    if (!group || !enabled) {
      setFrame(null);
      return;
    }
    const selected = group.querySelector<HTMLElement>(activeSelector);
    if (!selected) {
      setFrame(null);
      return;
    }

    function measure(group: HTMLDivElement, option: HTMLElement) {
      const area = group.getBoundingClientRect();
      const bounds = option.getBoundingClientRect();
      const next = { x: bounds.left - area.left, y: bounds.top - area.top, width: bounds.width, height: bounds.height };
      setFrame(previous => sameFrame(previous, next) ? previous : next);
    }

    measure(group, selected);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure(group, selected));
    observer.observe(group);
    for (const item of group.querySelectorAll("label, li")) observer.observe(item);
    return () => observer.disconnect();
  }, [activeSelector, current, enabled, layout]);

  return { track, frame };
}

export function SlidingSelection({ frame, segment, tone = "soft" }: {
  frame: Frame | null;
  segment?: { index: number; count: number };
  tone?: "soft" | "accent";
}) {
  // In an equal-width strip, geometry can follow the track directly instead of lagging a resize.
  if (segment) return <span className={`${s.pill} ${s.segment}`} data-selector-indicator data-selector-geometry="segment" data-tone={tone} aria-hidden="true"
    style={{ "--selection-index": segment.index, "--selection-count": segment.count } as CSSProperties} />;
  if (!frame) return null;
  return <span className={s.pill} data-selector-indicator data-selector-geometry="measured" data-tone={tone} aria-hidden="true" style={{
    transform: `translate(${frame.x}px, ${frame.y}px)`, width: frame.width, height: frame.height,
  }} />;
}
