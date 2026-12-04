// Home page behaviour: pick "Dnes před N lety" for the visitor's date (the build prerenders every candidate card,
// hidden, and shows the one for the build day; this swaps in today's), draw the red pencil on the postcard, point the
// tree door at the picked viewer, show the day's animated photo and memory, and open the picker from the cold
// visitor's "Kdo jsi?".

document.querySelector('[data-pick]')?.addEventListener('click', () => document.getElementById('viewer-btn')?.click());

const treeDoor = document.querySelector<HTMLAnchorElement>('[data-viewer-href]');
if (treeDoor) {
  const base = treeDoor.getAttribute('href') ?? '';
  const hrefs = JSON.parse(treeDoor.dataset.viewerHref || '{}') as Record<string, string>;
  const setDoor = () => treeDoor.setAttribute('href', hrefs[document.documentElement.dataset.viewer ?? ''] ?? base);
  setDoor();
  document.addEventListener('rodokmen:viewer', setDoor);
}

const wrap = document.querySelector<HTMLElement>('[data-anniv]');
if (wrap) {
  const now = new Date();
  const today = Date.UTC(2001, now.getMonth(), now.getDate());
  const score = (m: number, d: number) => {
    let diff = Math.round((Date.UTC(2001, m - 1, d) - today) / 864e5);
    if (diff < -182) diff += 365;
    if (diff > 182) diff -= 365;
    return { diff, s: diff >= 0 ? diff : 10 - diff * 2 };
  };
  const list = JSON.parse(wrap.dataset.anniv || '[]') as [string, number, number, number][];
  let best: { key: string; diff: number; s: number; y: number } | null = null;
  for (const [key, m, d, y] of list) {
    const r = score(m, d);
    if (!best || r.s < best.s) best = { key, y, ...r };
  }
  if (best) {
    const card = wrap.querySelector<HTMLElement>(`[data-key="${CSS.escape(best.key)}"]`);
    if (card) {
      wrap.querySelectorAll<HTMLElement>('.h-anniv').forEach((c) => { c.hidden = c !== card; });
      const when = card.querySelector<HTMLElement>('.h-when');
      const words = wrap.dataset.words?.split('|');           // "Dnes|Zítra|Včera"
      if (when && words && Math.abs(best.diff) <= 1) when.textContent = words[best.diff === 0 ? 0 : best.diff === 1 ? 1 : 2];
      const ago = card.querySelector<HTMLElement>('.h-ago');
      if (ago) ago.textContent = (wrap.dataset.ago || '{n}').replace('{n}', String(now.getFullYear() - best.y));
    }
  }
}

// The animated photo and the memory of the day: the build shows its own day's pick; this shows the visitor's, with
// the same day number as home-data.ts dayIndex.
const cal = new Date();
const dayNo = Math.floor(Date.UTC(cal.getFullYear(), cal.getMonth(), cal.getDate()) / 864e5);
document.querySelectorAll<HTMLElement>('[data-daily]').forEach((box) => {
  const items = [...box.querySelectorAll<HTMLElement>('[data-daily-item]')];
  items.forEach((el, i) => { el.hidden = i !== dayNo % items.length; });
});

const pen = document.querySelector<SVGElement>('.h-pen');
if (pen) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) pen.classList.remove('pending');
  else {
    pen.style.setProperty('--draw-delay', '450ms');
    pen.classList.remove('pending');
    pen.classList.add('drawing');
  }
}
