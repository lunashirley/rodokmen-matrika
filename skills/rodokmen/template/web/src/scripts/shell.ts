// Shell behaviour on every page: "Kdo jsi?" picker and nudge, link direction for page transitions.
// Plain module script, no framework. State lives per device in localStorage under "ft-*" keys:
//   ft-viewer viewer id from site.viewers, absent = "Jen se dívám"
//   ft-nudge  "seen" once the first-visit hint was shown
// The head script in Base.astro applies the viewer before the first paint; this file handles changes.
// Language needs no storage: it is in the URL (/sk/…, /en/…), and every link keeps it. One theme only (day, no toggle).

import { whenShown } from './shown';

const PREFIX = 'ft-';
const store = {
  get(key: string): string | null {
    try { return localStorage.getItem(PREFIX + key); } catch { return null; }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(PREFIX + key);
      else localStorage.setItem(PREFIX + key, value);
    } catch { /* private mode or storage off: the choice lasts for this page only */ }
  },
};
const root = document.documentElement;

/* ---------------------------------------------------------------- language menu (only with three languages) */
const langMenu = document.querySelector<HTMLDetailsElement>('.lang-menu');
if (langMenu) {
  document.addEventListener('click', (e) => { if (!langMenu.contains(e.target as Node)) langMenu.open = false; });
  document.addEventListener('keydown', ({ key: pressed }) => {
    if (pressed !== 'Escape' || !langMenu.open) return;
    langMenu.open = false;
    langMenu.querySelector('summary')?.focus();
  });
}

/* ---------------------------------------------------------------- viewer ("Kdo jsi?") */
const picker = document.getElementById('picker') as HTMLDialogElement | null;
const chip = document.getElementById('viewer-btn');
const nudge = document.getElementById('picker-nudge');
const pickButton = (id: string) => picker?.querySelector<HTMLButtonElement>(`button[data-viewer="${CSS.escape(id)}"]`) ?? null;

function currentViewer(): string | null {
  const id = store.get('viewer');
  return id && id !== 'nobody' && pickButton(id) ? id : null;
}

function renderChip(id: string | null) {
  if (!chip) return;
  const btn = id ? pickButton(id) : null;
  const dot = chip.querySelector('.vc-dot');
  const label = chip.querySelector('.vc-label');
  if (dot) dot.textContent = btn?.dataset.initial ?? '?';
  if (label) label.textContent = btn ? (chip.dataset.me ?? '').replace('{name}', btn.dataset.name ?? '') : chip.dataset.none ?? '';
}

function applyViewer(id: string | null) {
  if (id) root.dataset.viewer = id;
  else delete root.dataset.viewer;
  renderChip(id);
  (window as Window & { ftApplyViewer?: (id: string | null) => void }).ftApplyViewer?.(id);
  document.dispatchEvent(new CustomEvent('rodokmen:viewer', { detail: { id } }));
}

/** The pick itself crossfades what it changes (art review item 10), so the site visibly recognises who is reading. */
function applyViewerSoftly(id: string | null) {
  const can = !!document.startViewTransition && typeof ViewTransition !== 'undefined' && 'types' in ViewTransition.prototype
    && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!can) { applyViewer(id); return; }
  document.startViewTransition({ update: () => applyViewer(id), types: ['viewer'] }).finished.catch(() => { /* skipped */ });
}

function openPicker() {
  if (!picker || picker.open) return;
  const current = currentViewer() ?? 'nobody';
  picker.querySelectorAll<HTMLButtonElement>('button[data-viewer]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.viewer === current));
  });
  picker.returnValue = '';
  picker.showModal();
  pickButton(current)?.focus();
  hideNudge();
}

chip?.addEventListener('click', openPicker);
picker?.addEventListener('close', () => {
  const choice = picker.returnValue;
  if (!choice) return;   // closed with ×, Esc or a click outside: nothing changes
  const id = choice === 'nobody' ? null : choice;
  store.set('viewer', id);
  applyViewerSoftly(id);
});
// A click on the backdrop (the dialog element itself, outside the form) closes it.
picker?.addEventListener('click', (e) => { if (e.target === picker) picker.close(); });

/* ---------------------------------------------------------------- first-visit nudge */
function hideNudge() { if (nudge) nudge.hidden = true; }
nudge?.addEventListener('click', (e) => {
  const action = (e.target as HTMLElement).closest<HTMLElement>('[data-nudge]')?.dataset.nudge;
  if (action === 'open') openPicker();
  if (action === 'later') hideNudge();
});
// First visit on this device: shortly after the page settles, or at the first scroll if that comes sooner, so a
// relative arriving through the family link sees it without scrolling (2026-11-29).
if (nudge && !currentViewer() && !store.get('nudge')) whenShown(() => {
  const show = () => {
    window.removeEventListener('scroll', onScroll);
    clearTimeout(timer);
    if (currentViewer() || picker?.open) return;
    store.set('nudge', 'seen');
    nudge.hidden = false;
  };
  const onScroll = () => { if (window.scrollY >= 120) show(); };
  const timer = setTimeout(show, 1500);
  window.addEventListener('scroll', onScroll, { passive: true });
});

/* ---------------------------------------------------------------- other tabs, back button */
// A choice made in another tab of the same site applies here too.
window.addEventListener('storage', (e) => {
  if (e.key === PREFIX + 'viewer') applyViewer(currentViewer());
});
// Back/forward can restore this page from the browser's memory as it was; catch up with a choice made since.
window.addEventListener('pageshow', (e) => {
  if (e.persisted && (root.dataset.viewer ?? null) !== currentViewer()) applyViewer(currentViewer());
});

/* ---------------------------------------------------------------- page transitions: direction */
// Links towards ancestors carry data-dir="past", towards today data-dir="present". The new
// page reads it in its head script (pagereveal) and adds the view-transition type of the same name.
// Shared-element morph: inside the clicked link, each element marked
// data-vt ("person-name", "person-photo") gets that view-transition name when the page is swapped; the new page
// names its data-vt-target of the same name (the H1, the portrait) in the head script, so they glide into place.
// A preview (data-preview="<its page>": tree card, village sheet) lends its title and portrait to any link to that page.
let morphSources: HTMLElement[] = [];
window.addEventListener('pageswap', (e) => {
  const vt = (e as Event & { viewTransition?: ViewTransition | null }).viewTransition;
  if (!vt) return;
  vt.finished.catch(() => { /* skipped: plain navigation, nothing to report */ });
  morphSources.forEach((el) => { el.style.viewTransitionName = el.dataset.vt!; });
});
document.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!link || link.origin !== location.origin) return;
  const seen = new Set<string>();
  const preview = link.closest<HTMLElement>('[data-preview]');
  const lent = preview && new URL(preview.dataset.preview!, location.href).pathname === link.pathname
    ? [...preview.querySelectorAll<HTMLElement>('[data-vt]')].filter((el) => { const a = el.closest('a'); return !a || a.pathname === link.pathname; }) : [];
  morphSources = [link, ...link.querySelectorAll<HTMLElement>('[data-vt]'), ...lent].filter((el) => {
    const name = el.dataset.vt;
    if (!name || seen.has(name)) return false;
    seen.add(name);
    return true;
  });
  try {
    if (link.dataset.dir) sessionStorage.setItem(PREFIX + 'dir', link.dataset.dir);
    else sessionStorage.removeItem(PREFIX + 'dir');
    if (seen.size) sessionStorage.setItem(PREFIX + 'morph', [...seen].join(' '));
    else sessionStorage.removeItem(PREFIX + 'morph');
  } catch { /* no storage: plain crossfade */ }
}, true);
// Coming back to this page from the browser's memory: drop the names given for the last transition.
window.addEventListener('pageshow', () => { morphSources.forEach((el) => { el.style.viewTransitionName = ''; }); morphSources = []; });
// iPhone Safari shows :active (the press on cards, components.css) only when the page listens to touches.
document.addEventListener('touchstart', () => {}, { passive: true });
