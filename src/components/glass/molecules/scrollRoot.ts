export function nearestScrollRoot(element: HTMLElement) {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (/^(auto|scroll|overlay|hidden)$/.test(getComputedStyle(parent).overflowY)) return parent;
  }
  return null;
}
