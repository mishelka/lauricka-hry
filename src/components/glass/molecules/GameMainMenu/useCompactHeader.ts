import { useEffect, useRef, useState } from "react";

function nearestScrollRoot(element: HTMLElement) {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (/^(auto|scroll|overlay|hidden)$/.test(getComputedStyle(parent).overflowY)) return parent;
  }
  return null;
}

export function useCompactHeader(sticky: boolean) {
  const marker = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const target = marker.current;
    if (!sticky || !target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.rootBounds) return;
      setCompact(!entry.isIntersecting && entry.boundingClientRect.bottom <= entry.rootBounds.top);
    }, { root: nearestScrollRoot(target) });
    observer.observe(target);
    return () => observer.disconnect();
  }, [sticky]);

  return { marker, compact: sticky && compact };
}
