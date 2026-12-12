import { useEffect, useRef, useState } from "react";

import { nearestScrollRoot } from "../scrollRoot";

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
