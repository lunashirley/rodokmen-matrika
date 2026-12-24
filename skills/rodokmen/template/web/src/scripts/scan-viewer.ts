// The scan of an entry (components/person/ScanViewer.astro): a camera {x, y, k} in scan pixels moves over the
// image; the pencil and the dimming are drawn in screen pixels on top, so the red line keeps its width at every zoom.
// Timing comes from the motion tokens, which are 0 under prefers-reduced-motion.
// An entry with marked fields steps through them; one without is a plain magnifier: click or +/− to zoom, drag to move,
// Detail (the entry's own red box, or the start of the text) | Celý zápis.
type Box = [number, number, number, number];
interface Cam { x: number; y: number; k: number }
interface Data { w: number; h: number; own: Box[]; unsure: string; hint: string; fields: { id: string; label: string; boxes: Box[]; words: string; unsure: boolean }[] }

const NS = 'http://www.w3.org/2000/svg';
const MAX_K = 1.9;   // CSS px per scan px: closer than this the scan only gets blurry
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const union = (bs: Box[]) => bs.reduce((u, b) => [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])]);
let count = 0;

/** root holds the viewer and the texts with its spots; ms reads a motion token. */
export function scanViewer(root: HTMLElement, ms: (token: string) => number) {
  const sv = root.querySelector<HTMLElement>('[data-scan]');
  if (!sv) return;
  const { w, h, own, unsure, hint, fields } = JSON.parse(sv.dataset.scan!) as Data;
  const plain = !fields.length;
  const stage = sv.querySelector<HTMLElement>('.sv-stage')!, img = stage.querySelector('img')!, svg = stage.querySelector('svg')!;
  const cap = sv.querySelector<HTMLElement>('.sv-cap')!, whole = sv.querySelector<HTMLElement>('[data-whole]')!, detailBtn = sv.querySelector<HTMLElement>('[data-detail]');
  const spots = [...root.querySelectorAll<HTMLElement>('.spot')];
  const dialog = root.closest('dialog');
  const inPx = (bs: Box[]) => bs.map(([a, b, c, d]): Box => [a * w, b * h, c * w, d * h]);
  const px = fields.map((f) => inPx(f.boxes)), ownPx = inPx(own);
  const boxesOf = (i: number) => (i < 0 ? ownPx : px[i]);
  const ALL: Box = [0, 0, w, h];
  let cam: Cam | null = null, holes: Box[] = [ALL], active = -1, hover = -1, run = 0;
  let drag: { x: number; y: number; cam: Cam; moved: boolean } | null = null;

  const size = () => [stage.clientWidth, stage.clientHeight];
  const home = (): Cam => { const [W, H] = size(); return { x: w / 2, y: h / 2, k: Math.min((W - 24) / w, (H - 24) / h) }; };
  function clamp(c: Cam): Cam {   // never pan past the paper's edge
    const [W, H] = size(), edge = 12 / c.k;
    const one = (v: number, half: number, len: number) => (len + 2 * edge <= 2 * half ? len / 2 : Math.min(len + edge - half, Math.max(half - edge, v)));
    return { x: one(c.x, W / 2 / c.k, w), y: one(c.y, H / 2 / c.k, h), k: c.k };
  }
  function target(i: number): Cam {
    if (i < 0) return home();
    const [W, H] = size(), b = union(px[i]);
    const k = Math.min(W * 0.7 / (b[2] - b[0]), H * 0.62 / (b[3] - b[1]), Math.max(MAX_K, home().k));
    return clamp({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, k });
  }

  const make = (tag: string, attrs: Record<string, string | number>, parent: Element) => {
    const e = document.createElementNS(NS, tag);
    for (const a in attrs) e.setAttribute(a, String(attrs[a]));
    parent.append(e);
    return e;
  };
  const id = `sv-${++count}`;
  const mask = make('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 4000, height: 4000 }, svg);
  const dim = make('rect', { class: 'dim', width: '100%', height: '100%', mask: `url(#${id})` }, svg) as SVGElement;
  const gHover = make('g', { class: 'thin' }, svg), gInk = make('g', {}, svg);
  function pencil(g: Element, boxes: Box[]) {
    g.replaceChildren();
    boxes.forEach(() => ['halo', 'ink'].forEach((c) => make('rect', { class: c, rx: 3, pathLength: 100 }, g)));
  }
  function render() {
    if (!cam) return;
    const c = cam, [W, H] = size();
    const put = (el: Element, b: Box) => {   // 5 px of air around the words
      const at = [(b[0] - c.x) * c.k + W / 2 - 5, (b[1] - c.y) * c.k + H / 2 - 5, (b[2] - b[0]) * c.k + 10, (b[3] - b[1]) * c.k + 10];
      ['x', 'y', 'width', 'height'].forEach((a, n) => el.setAttribute(a, String(at[n])));
    };
    img.style.transform = `translate(${W / 2 - c.x * c.k}px, ${H / 2 - c.y * c.k}px) scale(${c.k})`;
    [...mask.children].slice(1).forEach((r, n) => put(r, holes[n]));
    [...gHover.children].forEach((r, n) => put(r, px[hover][n >> 1]));
    [...gInk.children].forEach((r, n) => put(r, boxesOf(active)[n >> 1]));
  }

  /** Fly the camera; on a long hop it lifts off the page a little, so the eye can follow where it went. */
  function fly(to: Cam, holesTo: Box[], instant?: boolean) {
    const turn = ++run, from = cam, start = union(holes), time = instant ? 0 : ms('--dur-zoom');
    mask.replaceChildren();
    make('rect', { width: 4000, height: 4000, fill: '#fff' }, mask);
    holesTo.forEach(() => make('rect', { rx: 3, fill: '#000' }, mask));
    const end = () => { if (turn !== run) return; run++; cam = to; holes = holesTo; dim.style.display = active < 0 ? 'none' : ''; render(); };
    dim.style.display = active < 0 && holes[0] === ALL ? 'none' : '';
    if (!time || !from) { end(); return; }
    holes = holesTo.map(() => start as Box);   // as many as the mask has, in case something renders before the first frame
    const hop = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.k, to.k) / size()[0];
    const lift = Math.min(0.4, Math.max(0, hop - 0.5) * 0.3), t0 = performance.now();
    const tick = (now: number) => {
      if (turn !== run) return;
      const t = Math.min(1, Math.max(0, (now - t0) / time)), e = ease(t);
      if (t === 1) { end(); return; }
      cam = { x: mix(from.x, to.x, e), y: mix(from.y, to.y, e), k: from.k * (to.k / from.k) ** e * (1 - lift * Math.sin(Math.PI * e)) };
      holes = holesTo.map((b) => b.map((v, n) => mix(start[n], v, e)) as Box);
      render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(end, time + 120);   // a background tab gets no animation frames
  }

  function caption() {
    if (active < 0) { cap.textContent = hint; return; }
    const f = fields[active], name = document.createElement('b'), words = document.createElement('i');
    name.lang = 'cs';
    name.textContent = f.label;
    words.textContent = f.words;
    cap.replaceChildren(name, words);
    if (f.unsure) cap.append(` (${unsure})`);
  }
  function reveal(i: number) {   // stepping: keep the matching words in sight, below the pinned scan
    const s = spots.find((x) => x.dataset.f === fields[i].id && x.checkVisibility());
    if (!s) return;
    const r = s.getBoundingClientRect(), v = sv!.getBoundingClientRect();
    const under = v.right > r.left && v.left < r.right;
    const top = (under ? v.bottom : 0) + 16, bottom = (dialog ? dialog.getBoundingClientRect().bottom : innerHeight - 80) - 16;
    const by = r.top < top ? r.top - top : r.bottom > bottom ? Math.min(r.bottom - bottom, r.top - top) : 0;
    if (by) (dialog ?? window).scrollBy({ top: by, behavior: ms('--dur-zoom') ? 'smooth' : 'auto' });
  }
  function setHover(i: number) {
    if (i === active) i = -1;
    if (i === hover) return;
    hover = i;
    pencil(gHover, i < 0 ? [] : px[i]);
    spots.forEach((s) => s.classList.toggle('hot', i >= 0 && s.dataset.f === fields[i].id));
    stage.classList.toggle('on-spot', i >= 0);
    render();
  }
  function show(i: number, opt: { instant?: boolean; reveal?: boolean } = {}) {
    active = i;
    pencil(gInk, boxesOf(i));   // before any render(): it pairs the outlines with the places of the active field
    setHover(-1);
    spots.forEach((s) => s.setAttribute('aria-pressed', String(i >= 0 && s.dataset.f === fields[i].id)));
    whole.setAttribute('aria-pressed', String(i < 0));
    stage.classList.toggle('can-pan', i >= 0);
    gInk.classList.toggle('drawing', !opt.instant && ms('--dur-draw') > 0);
    caption();
    fly(target(i), i < 0 ? [ALL] : px[i], opt.instant);
    if (opt.reveal && i >= 0) reveal(i);
  }
  /* without marked fields */
  let aim: Cam = { x: 0, y: 0, k: 1 }, view: 'whole' | 'detail' | '' = 'whole';   // where the camera is heading
  function detail(): Cam {
    const [W, H] = size(), b = union(ownPx.length ? ownPx : [ALL]), least = home().k;
    const most = Math.min(MAX_K, Math.max(1, (H - 24) / h, least * 1.5));   // the scan's own size is readable and leaves the neighbouring columns in view
    const k = Math.max(least, Math.min(most, Math.max(H * 0.7 / (b[3] - b[1]), least * 1.5)));
    const start = (from: number, to: number, len: number) => ((to - from) * k > len * 0.92 ? from + (len / 2 - 12) / k : (from + to) / 2);
    return clamp({ x: start(b[0], b[2], W), y: start(b[1], b[3], H), k });
  }
  function go(to: Cam, next: typeof view, instant?: boolean) {
    aim = to; view = next;
    whole.setAttribute('aria-pressed', String(view === 'whole'));
    detailBtn?.setAttribute('aria-pressed', String(view === 'detail'));
    stage.classList.toggle('can-pan', view !== 'whole');
    stage.classList.toggle('can-zoom', view === 'whole');
    stage.style.touchAction = h * to.k > size()[1] ? 'pinch-zoom' : '';   // taller than the window: a finger moves the scan, not the page
    fly(to, [ALL], instant);
  }
  function zoom(by: number, x = aim.x, y = aim.y) {
    const least = home().k, k = Math.min(Math.max(MAX_K * 1.4, least), aim.k * by);
    if (k <= least * 1.02) go(home(), 'whole'); else go(clamp({ x, y, k }), '');
  }
  const back = () => (plain ? go(home(), 'whole') : show(-1));
  const zoomed = () => (plain ? view !== 'whole' : active >= 0);

  const toggle = (i: number, reveal = false) => show(i === active ? -1 : i, { reveal });
  const step = (d: number) => show(active < 0 ? (d > 0 ? 0 : fields.length - 1) : (active + d + fields.length) % fields.length, { reveal: true });
  const indexOf = (s: HTMLElement) => fields.findIndex((f) => f.id === s.dataset.f);

  function onScan(e: PointerEvent, c: Cam) {
    const r = stage.getBoundingClientRect(), [W, H] = size();
    return [(e.clientX - r.left - stage.clientLeft - W / 2) / c.k + c.x, (e.clientY - r.top - stage.clientTop - H / 2) / c.k + c.y];
  }
  function hit(e: PointerEvent) {   // the smallest marked place under the pointer
    if (!cam) return -1;
    const [x, y] = onScan(e, cam), pad = 8 / cam.k;
    let best = -1, least = Infinity;
    px.forEach((bs, i) => bs.forEach((b) => {
      const area = (b[2] - b[0]) * (b[3] - b[1]);
      if (x > b[0] - pad && x < b[2] + pad && y > b[1] - pad && y < b[3] + pad && area < least) { best = i; least = area; }
    }));
    return best;
  }

  spots.forEach((s) => {
    s.addEventListener('click', () => toggle(indexOf(s)));
    s.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); toggle(indexOf(s)); } });
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setHover(indexOf(s)); });
    s.addEventListener('pointerleave', () => setHover(-1));
  });
  whole.addEventListener('click', back);
  detailBtn?.addEventListener('click', () => go(detail(), 'detail'));
  sv.querySelectorAll<HTMLElement>('[data-zoom]').forEach((b) => b.addEventListener('click', () => zoom(Number(b.dataset.zoom))));
  sv.querySelectorAll<HTMLElement>('[data-step]').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
  root.querySelector('.drawer-in')?.addEventListener('keydown', (ev) => {
    const e = ev as KeyboardEvent;
    if (e.code === 'Escape' && zoomed()) { e.preventDefault(); back(); return; }   // the second Escape closes the drawer
    if (e.altKey || e.ctrlKey || e.metaKey) return;   // the browser's own, such as Alt+Left for Back
    const dx = Number(e.code === 'ArrowRight') - Number(e.code === 'ArrowLeft');
    // Up and down move the scan only from the scan itself; elsewhere they scroll the page.
    const dy = plain && e.target === stage ? Number(e.code === 'ArrowDown') - Number(e.code === 'ArrowUp') : 0;
    if ((!dx && !dy) || (plain && !zoomed())) return;
    e.preventDefault();
    if (plain) go(clamp({ ...aim, x: aim.x + dx * size()[0] * 0.4 / aim.k, y: aim.y + dy * size()[1] * 0.4 / aim.k }), view);
    else step(dx);
  });

  stage.addEventListener('pointerdown', (e) => { if (e.button === 0 && cam) drag = { x: e.clientX, y: e.clientY, cam, moved: false }; });
  stage.addEventListener('pointermove', (e) => {
    if (drag && !e.buttons) drop();   // released outside the window of the scan
    if (!drag) { if (e.pointerType === 'mouse') setHover(hit(e)); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) { drag.moved = true; if (zoomed()) { stage.setPointerCapture(e.pointerId); stage.classList.add('panning'); } }
    if (!zoomed()) return;
    run++; holes = plain ? [ALL] : px[active];
    aim = cam = clamp({ x: drag.cam.x - dx / drag.cam.k, y: drag.cam.y - dy / drag.cam.k, k: drag.cam.k });
    render();
  });
  const drop = () => { stage.classList.remove('panning'); drag = null; };
  stage.addEventListener('pointerup', (e) => {
    const tap = drag && !drag.moved;
    drop();
    if (!tap || !cam) return;
    if (plain) {
      const [x, y] = onScan(e, cam);
      if (zoomed()) back(); else go(clamp({ x, y, k: Math.max(detail().k, Math.min(MAX_K, home().k * 2)) }), '');
      return;
    }
    const i = hit(e);
    if (i >= 0) toggle(i, true); else if (active >= 0) show(-1);
  });
  stage.addEventListener('pointercancel', drop);
  stage.addEventListener('pointerleave', () => { if (!drag) setHover(-1); });

  let seen = '';
  // A new size (or the first): place the camera again, at once. Flying in from the whole scan when it opens read as
  // the picture shrinking and then growing.
  new ResizeObserver(() => {
    const now = String(size());
    if (!stage.clientWidth || seen === now) return;
    const first = !seen;
    seen = now;
    if (plain) {
      if (first) {
        pencil(gInk, ownPx);
        const small = ownPx.length > 0 || h * home().k < size()[1] / 3;
        go(small ? detail() : home(), small ? 'detail' : 'whole', true);
      } else go(view === 'whole' ? home() : view === 'detail' ? detail() : clamp(aim), view, true);
    } else show(first && h * home().k < 60 ? 0 : active, { instant: true });   // a long strip is no more than a ribbon: open on its first place
    if (first) gInk.classList.toggle('drawing', ms('--dur-draw') > 0);
    stage.classList.add('is-placed');
  }).observe(stage);
}
