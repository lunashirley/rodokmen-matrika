// A page prerendered for a tap (lib/speculation.ts) runs before anyone sees it: whatever should happen in front of the
// reader (the first-visit hint, the fan opening) waits until the page is shown.
export function whenShown(fn: () => void) {
  if ((document as Document & { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', fn, { once: true });
  else fn();
}
