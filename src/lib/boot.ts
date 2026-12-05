/**
 * The boot screen (#boot in index.html) is painted with the first bytes of
 * the page, before any script or font arrives, so a slow connection shows
 * the brand and a moving bar instead of a blank screen. The first screen
 * that renders calls this to fade it out.
 */
export function hideBoot() {
  const el = typeof document !== 'undefined' ? document.getElementById('boot') : null;
  if (!el || el.classList.contains('gone')) return;
  el.classList.add('gone');
  window.setTimeout(() => el.remove(), 500);
}
