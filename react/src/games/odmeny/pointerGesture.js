export function captureBoardPointer(element, pointerId) {
  try {
    element?.setPointerCapture?.(pointerId);
  } catch {
    // Embedded browsers can reject capture; window listeners still finish the drag.
  }
}

export function releaseBoardPointer(element, pointerId) {
  try {
    if (element?.hasPointerCapture?.(pointerId)) element.releasePointerCapture(pointerId);
  } catch {
    // The browser may have already ended capture.
  }
}

export function isDragReleaseClick(event, release, now) {
  if (!release || event.detail === 0 || now - release.at > 350) return false;
  if (typeof event.pointerId === 'number' && event.pointerId >= 0) return event.pointerId === release.pointerId;
  return Math.hypot(event.clientX - release.clientX, event.clientY - release.clientY) <= 8;
}
