// Village map, then and now (MapaView.astro): the 1830s sketch crops on the 2nd military survey (one stored picture per
// village, tools/stara_mapa.py), over today's ČÚZK tiles, a divider to drag,
// one pin per house with a link-style family label, and a card with the house's years, today's address and a link
// to its card on the village page. Leaflet 1.9 with no plugins: the crops and the old map are placed by an affine CSS
// transform from three corners (Leaflet's ImageOverlay only does north-up boxes); the divider clips the two "then" panes.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

type House = { cp: number; family: string | null; doba: string; dnes: string; approx: number | null; img: string; w: number; h: number;
  tl: [number, number]; tr: [number, number]; bl: [number, number]; dum: [number, number]; href: string };
type Pic = { img: string; w: number; h: number; tl: [number, number]; tr: [number, number]; bl: [number, number] };
type Data = { houses: House[]; old: Pic | null; s: Record<string, string> };

const CUZK = 'https://ags.cuzk.gov.cz/arcgis1/rest/services/';
const BASES = {
  foto: { url: CUZK + 'ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}', maxNativeZoom: 20 },
  mapa: { url: CUZK + 'ZTM_WM/MapServer/tile/{z}/{y}/{x}', maxNativeZoom: 19 },
} as const;
const SPOTS: [string, number, number][] = [['', 10, -12], ['left', -10, -12], ['below', 10, 6], ['left below', -10, 6], ['above', 10, -30], ['left above', -10, -30]];

const el = document.getElementById('mapa');
const dataEl = document.getElementById('mapa-data');
if (el && dataEl) start(el, JSON.parse(dataEl.textContent || '{}') as Data);

function start(box: HTMLElement, d: Data) {
  const s = d.s;
  const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const ll = (p: [number, number]) => L.latLng(p[0], p[1]);
  const corners = (h: House): [number, number][] => [h.tl, h.tr, [h.tr[0] + h.bl[0] - h.tl[0], h.tr[1] + h.bl[1] - h.tl[1]], h.bl];
  const cropBounds = (h: House) => L.latLngBounds(corners(h).map(ll));
  const houses = d.houses.slice().sort((a, b) => b.dum[0] - a.dum[0]);          // north to south
  const all = houses.reduce((b, h) => b.extend(cropBounds(h)), L.latLngBounds([]));

  const map = L.map(box, { minZoom: 11, maxZoom: 19, fadeAnimation: false, maxBounds: all.pad(0.8), maxBoundsViscosity: 0.8 });
  map.attributionControl.setPrefix(false);                                      // Leaflet's licence notice stays in its source
  map.fitBounds(all, { padding: [24, 24], maxZoom: 17 });

  // "then" panes: a plain paper ground with the 2nd military survey on it (nothing modern shows through where it ends),
  // then the crops; both clipped left of the divider
  const thenPanes = ['staryT', 'staryI'].map((name, i) => { const p = map.createPane(name); p.style.zIndex = String(250 + i * 10); return p; });

  let today: L.TileLayer | null = null;
  const seg = document.querySelectorAll<HTMLButtonElement>('.mapa-seg button');
  function setBase(key: keyof typeof BASES) {
    if (today) map.removeLayer(today);
    const b = BASES[key];
    today = L.tileLayer(b.url, { maxNativeZoom: b.maxNativeZoom, maxZoom: 19, attribution: s.attr }).addTo(map);
    seg.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.base === key)));
  }
  seg.forEach((x) => x.addEventListener('click', () => setBase(x.dataset.base as keyof typeof BASES)));
  setBase('foto');

  const Crop = L.Layer.extend({
    initialize(this: any, h: Pic, pane: string) { this.h = h; this.pane = pane; },
    onAdd(this: any, m: L.Map) {
      const img = this.img = L.DomUtil.create('img', 'mapa-crop leaflet-zoom-animated') as HTMLImageElement;
      img.src = this.h.img; img.alt = ''; img.width = this.h.w; img.height = this.h.h;
      m.getPane(this.pane)!.appendChild(img);
      this.reset();
      return this;
    },
    onRemove(this: any) { L.DomUtil.remove(this.img); return this; },
    getEvents(this: any) { return { zoom: this.reset, viewreset: this.reset, zoomanim: this.anim }; },
    place(this: any, f: (x: L.LatLng) => L.Point) {
      const h: Pic = this.h, p0 = f(ll(h.tl)), p1 = f(ll(h.tr)), p2 = f(ll(h.bl));
      this.img.style.transform = `matrix(${(p1.x - p0.x) / h.w},${(p1.y - p0.y) / h.w},${(p2.x - p0.x) / h.h},${(p2.y - p0.y) / h.h},${p0.x},${p0.y})`;
    },
    reset(this: any) { this.place((x: L.LatLng) => this._map.latLngToLayerPoint(x)); },
    anim(this: any, e: L.ZoomAnimEvent) { this.place((x: L.LatLng) => this._map._latLngToNewLayerPoint(x, e.zoom, e.center)); },
  }) as unknown as new (h: Pic, pane: string) => L.Layer;
  if (d.old) new Crop(d.old, 'staryT').addTo(map);

  const label = (h: House) => `${esc(h.family ?? '')}<small>${esc(s.no.replace('{cp}', String(h.cp)))}</small>`;
  const pins = new Map<number, L.Marker>();
  for (const h of houses) {
    new Crop(h, 'staryI').addTo(map);
    L.polygon(corners(h).map(ll), { className: 'mapa-edge', interactive: false }).addTo(map);
    const icon = L.divIcon({ className: 'mapa-pin', iconSize: [0, 0], html: `<span class="dot"></span><span class="lab">${label(h)}</span>` });
    pins.set(h.cp, L.marker(ll(h.dum), { icon, title: `${h.family ?? ''} ${s.no.replace('{cp}', String(h.cp))}` }).on('click', () => select(h.cp)).addTo(map));
  }

  // divider
  let frac = 0.5, current: number | null = null;
  const split = L.DomUtil.create('div', 'mapa-split', box);
  split.innerHTML = `<span class="mapa-tag l">${esc(s.then)}</span><span class="mapa-tag r">${esc(s.now)}</span>`
    + `<button type="button" class="mapa-handle" role="slider" aria-label="${esc(s.handle)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">&#x2039;&#x203A;</button>`;
  const handle = split.querySelector<HTMLButtonElement>('.mapa-handle')!;
  L.DomEvent.disableClickPropagation(split);
  L.DomEvent.disableScrollPropagation(split);
  function clip() {
    const size = map.getSize(), x = Math.round(size.x * frac);
    split.style.left = `${x}px`;
    const nw = map.containerPointToLayerPoint([0, 0]), se = map.containerPointToLayerPoint(size);
    const cx = map.containerPointToLayerPoint([x, 0]).x;
    for (const p of thenPanes) p.style.clip = `rect(${nw.y}px, ${cx}px, ${se.y}px, ${nw.x}px)`;
    handle.setAttribute('aria-valuenow', String(Math.round(frac * 100)));
  }
  const setFrac = (f: number) => { frac = Math.min(1, Math.max(0, f)); clip(); };
  const fromEvent = (e: PointerEvent) => setFrac((e.clientX - box.getBoundingClientRect().left) / box.clientWidth);
  let dragging = false;
  split.addEventListener('pointerdown', (e) => { dragging = true; split.setPointerCapture(e.pointerId); e.stopPropagation(); e.preventDefault(); fromEvent(e); });
  split.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
  for (const type of ['pointerup', 'pointercancel']) split.addEventListener(type, () => { dragging = false; layout(); });
  handle.addEventListener('keydown', (e) => {
    const step = ({ ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 } as Record<string, number>)[e.key];
    if (step !== undefined) { setFrac(frac + step); layout(); e.preventDefault(); }
  });

  // labels: right of the dot if there is room, else left, below or above; hidden when all collide.
  // The handle first moves up or down the divider so it does not sit on a house.
  function layout() {
    const { x: W, y: H } = map.getSize();
    const dots = houses.map((h) => [h, map.latLngToContainerPoint(ll(h.dum))] as const);
    const sx = W * frac;
    const hy = [0.72, 0.6, 0.84, 0.48, 0.36].find((f) => dots.every(([, p]) => Math.hypot(p.x - sx, p.y - H * f) > 40)) ?? 0.72;
    handle.style.top = `${hy * 100}%`;
    const taken = dots.map(([, p]) => ({ x: p.x - 7, y: p.y - 7, w: 14, h: 14 }));
    const hb = handle.getBoundingClientRect(), mb = box.getBoundingClientRect();
    taken.push({ x: hb.left - mb.left - 4, y: hb.top - mb.top - 4, w: hb.width + 8, h: hb.height + 8 });
    const hit = (a: typeof taken[number], b: typeof taken[number]) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const order = dots.slice().sort((a, b) => Number(b[0].cp === current) - Number(a[0].cp === current));
    for (const [h, p] of order) {
      const pin = pins.get(h.cp)!.getElement()!, lab = pin.querySelector<HTMLElement>('.lab')!;
      lab.hidden = false;
      const w = lab.offsetWidth, hh = lab.offsetHeight;
      const spot = SPOTS.find(([cls, dx, dy]) => {
        const r = { x: cls.includes('left') ? p.x + dx - w : p.x + dx, y: p.y + dy, w, h: hh };
        if (r.x < 4 || r.x + w > W - 4 || r.y < 4 || r.y + hh > H - 4 || taken.some((t) => hit(t, r))) return false;
        taken.push(r);
        return true;
      });
      for (const c of ['left', 'below', 'above']) pin.classList.toggle(c, !!spot && spot[0].includes(c));
      lab.hidden = !spot;
    }
  }
  map.on('move zoomend resize viewreset', clip);
  map.on('moveend resize', layout);
  clip();
  layout();

  // house list, card, selection
  const card = document.getElementById('mapa-card')!;
  const list = document.getElementById('mapa-houses')!;
  list.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (b) (b.dataset.cp ? select(Number(b.dataset.cp)) : overview());
  });
  function mark(cp: number | null) {
    current = cp;
    pins.forEach((m, k) => m.getElement()?.classList.toggle('on', k === cp));
    list.querySelectorAll<HTMLButtonElement>('button[data-cp]').forEach((b) => b.dataset.cp && b.setAttribute('aria-pressed', String(Number(b.dataset.cp) === cp)));
  }
  function select(cp: number, instant = false) {
    const h = houses.find((x) => x.cp === cp);
    if (!h) return;
    mark(cp);
    const phone = box.clientWidth < 600;
    const fit = map.getBoundsZoom(cropBounds(h), false, L.point(32, phone ? 200 : 120));
    const z = Number.isFinite(fit) ? Math.min(18, Math.max(15, fit)) : 17;
    if (instant) map.setView(ll(h.dum), z); else map.flyTo(ll(h.dum), z, { duration: 0.8 });
    card.innerHTML = `<h2>${esc(h.family ?? '')} <span>${esc(s.no.replace('{cp}', String(h.cp)))}</span></h2>`
      + `<p>${esc(h.doba)}${h.doba && h.dnes ? ' · ' : ''}${h.dnes ? esc(s.today.replace('{addr}', h.dnes)) : ''}</p>`
      + (h.approx ? `<p>${esc(s.approx.replace('{m}', String(h.approx)))}</p>` : '')
      + `<a href="${esc(h.href)}">${esc(s.toHouse)} ›</a>`
      + `<button type="button" class="x" aria-label="${esc(s.close)}">×</button>`;
    card.hidden = false;
    card.querySelector('.x')!.addEventListener('click', overview);
    history.replaceState(null, '', `#${cp}`);
  }
  function overview() {
    card.hidden = true;
    mark(null);
    map.flyToBounds(all, { padding: [24, 24], maxZoom: 17, duration: 0.8 });
    history.replaceState(null, '', location.pathname + location.search);
  }

  // deep link: …/mapa/#57 opens on that house; a single-house village opens on it straight away
  const cp = Number(location.hash.slice(1));
  if (cp) select(cp, true);
  else if (houses.length === 1) select(houses[0].cp, true);
}
