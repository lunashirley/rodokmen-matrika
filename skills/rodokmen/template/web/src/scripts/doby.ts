// Doby island over the build-time timeline (src/views/DobyView.astro). Desktop: pixels per year from the chart
// width, history lane packing, year cursor with ages (pointer, click to pin, arrow keys), line expansion with
// marriage ties and parent elbows, tooltips, the era drawer (a copy of the era's phone section). Phone: the
// sticky life strip follows the scroll, dragging it scrubs the page, a tap opens "V roce X žili".
// Lives and ages come from time-core.ts, the code the build used.
import { Y0, Y1, SPAN, ageAt, alive, makePlan, type Plan, type TPerson } from '../lib/time-core';

interface Data {
  people: TPerson[]; kin: [string | null, string | null, string | null, number | null][];
  eras: { id: string; a: number; b: number; y: number; name: string }[]; url: string; s: Record<string, string>;
  rel: { slugs: string[]; words: string[]; v: Record<string, number[]> };
}
const root = document.getElementById('doby');
const dataEl = document.getElementById('time-data');
if (root && dataEl) start(root, JSON.parse(dataEl.textContent || '{}') as Data);

function start(root: HTMLElement, D: Data) {
  const s = D.s;
  // Relationship chips: rebuild the per-viewer map that ftApplyViewer (Base.astro) reads, then apply the viewer.
  const relMap: Record<string, Record<string, string | [string, string]>> = {};
  for (const [id, xs] of Object.entries(D.rel.v)) {
    const row: Record<string, string | [string, string]> = {};
    D.rel.slugs.forEach((slug, i) => { const a = xs[2 * i], b = xs[2 * i + 1]; if (a >= 0) row[slug] = b >= 0 ? [D.rel.words[a], D.rel.words[b]] : D.rel.words[a]; });
    relMap[id] = row;
  }
  document.body.append(Object.assign(document.createElement('script'), { type: 'application/json', id: 'rel-map', textContent: JSON.stringify(relMap) }));
  (window as unknown as { ftApplyViewer?: (id?: string) => void }).ftApplyViewer?.(document.documentElement.dataset.viewer);
  const plans: Plan[] = D.people.map(makePlan);
  const ix = new Map(D.people.map((p, i) => [p.slug, i]));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = (name: string, dflt: number) => {
    if (reduced()) return 0;
    const m = getComputedStyle(document.documentElement).getPropertyValue(name).trim().match(/^([\d.]+)(ms|s)$/);
    return m ? (m[2] === 's' ? +m[1] * 1000 : +m[1]) : dflt;
  };
  const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ageText = (a: { age: number; approx: boolean }) => (a.approx ? s.about.replace('{n}', String(a.age)) : String(a.age));
  const dot = (p: TPerson) => `<i class="ldot" style="--c:${p.c === 9 ? 'var(--accent)' : `var(--line-${p.c})`}" aria-hidden="true"></i>`;
  function aliveHTML(year: number, from?: number, to?: number): string {
    const r = alive(plans, year, from, to);
    if (!r.aged.length && !r.seen.length) return `<p class="muted">${esc(s.no_one)}</p>`;
    let h = `<ul class="alive">${r.aged.map(({ i, age, approx, nod }) => `<li>${dot(D.people[i])}<a class="plink" href="${D.url}${D.people[i].slug}/">${esc(D.people[i].name)}</a><span class="v">${ageText({ age, approx })}${nod ? `<small>${esc(s.death_unknown)}</small>` : ''}</span></li>`).join('')}</ul>`;
    if (r.seen.length) h += `<h4 class="sub-h">${esc(s.attested)}</h4><ul class="alive seen">${r.seen.map((i) => `<li>${dot(D.people[i])}<a class="plink" href="${D.url}${D.people[i].slug}/">${esc(D.people[i].name)}</a></li>`).join('')}</ul>`;
    return h;
  }

  /* ================= desktop ================= */
  const chart = root.querySelector<HTMLElement>('[data-chart]')!;
  const main = root.querySelector<HTMLElement>('.tl-main')!, body = root.querySelector<HTMLElement>('.tl-body')!;
  const links = root.querySelector<SVGSVGElement>('.tl-links')!, cursor = root.querySelector<HTMLElement>('.tl-cursor')!;
  const tag = root.querySelector<HTMLElement>('.tl-ytag')!, drawer = root.querySelector<HTMLElement>('.tl-drawer')!, tip = root.querySelector<HTMLElement>('.tl-tip')!;
  let ppy = 4.4, lab = 232, year: number | null = null, pinned = false, track = 0;
  let rowEls: HTMLElement[] = [];
  const refresh = () => { rowEls = [...body.querySelectorAll<HTMLElement>('.tl-row')].filter((r) => !r.closest('.sub[hidden]')); };
  refresh();

  function layout() {
    const w = chart.clientWidth;
    if (!w) return;
    lab = w >= 1040 ? 232 : 150;
    ppy = Math.max(900 / SPAN, (w - lab) / SPAN);
    chart.classList.toggle('scrolls', lab + SPAN * ppy > w + 1);
    chart.style.setProperty('--lab', `${lab}px`);
    chart.style.setProperty('--ppy', `${ppy.toFixed(4)}px`);
    chart.querySelectorAll<HTMLElement>('.era').forEach((b, i) => b.classList.toggle('narrow', (D.eras[i].b - D.eras[i].a) * ppy < 70));
    const ends = [-99, -99, -99, -99];
    main.querySelectorAll<HTMLElement>('.lm').forEach((m) => {
      const x = parseFloat(m.style.left.match(/\*\s*([\d.]+)/)?.[1] ?? '0') * ppy;
      let l = ends.findIndex((v) => x - v >= 12);
      if (l < 0) l = ends.indexOf(Math.min(...ends));
      ends[l] = x; m.style.top = `${6 + l * 15}px`;
    });
    drawLinks();
    if (year != null) setYear(year, pinned);
  }
  new ResizeObserver(layout).observe(chart);

  function drawLinks() {
    const base = main.getBoundingClientRect().top;
    const rows = rowEls.filter((r) => r.isConnected && !r.closest('.sub.leaving, .sub.opening'));
    const Y = new Map(rows.map((r) => { const b = r.getBoundingClientRect(); return [r.dataset.slug!, b.top - base + b.height / 2]; }));
    const X = (y: number) => (y - Y0) * ppy;
    let h = '';
    const done = new Set<string>();
    for (const r of rows) {
      const slug = r.dataset.slug!, i = ix.get(slug)!, [f, m, sp, my] = D.kin[i], y = Y.get(slug)!;
      if (sp && Y.has(sp) && !done.has(sp)) {
        done.add(slug);
        const year = my ?? D.kin[ix.get(sp)!]?.[3];
        if (year && year >= Y0 && year <= Y1) h += `<path class="lk-tie" d="M${X(year)} ${y}V${Y.get(sp)}"/>`;
      }
      const start = plans[i].start;
      if (start != null) {
        const ps = [f, m].filter((q): q is string => !!q && Y.has(q));
        if (ps.length) {
          const far = ps.reduce((a, q) => (Math.abs(Y.get(q)! - y) > Math.abs(Y.get(a)! - y) ? q : a), ps[0]);
          h += `<path class="lk-el" d="M${X(start)} ${y}V${Y.get(far)}"/>` + ps.map((q) => `<circle class="lk-dot" cx="${X(start)}" cy="${Y.get(q)}" r="2.6"/>`).join('');
        }
      }
    }
    links.setAttribute('width', String(SPAN * ppy)); links.setAttribute('height', String(main.offsetHeight));
    links.innerHTML = h;
  }
  function trackLayout(done?: () => void) {
    cancelAnimationFrame(track);
    const end = performance.now() + css('--dur-chart', 650) + 120;
    const step = () => { drawLinks(); if (performance.now() < end) track = requestAnimationFrame(step); else done?.(); };
    track = requestAnimationFrame(step);
  }

  /* line expansion */
  const expanded = new Set<string>();
  function toggleLine(k: string, open: boolean) {
    const sub = body.querySelector<HTMLElement>(`.sub[data-line="${k}"]`), btn = body.querySelector<HTMLButtonElement>(`[data-more="${k}"]`);
    if (!sub || !btn || open === expanded.has(k)) return;
    const b = btn.querySelector('b')!;
    if (!btn.dataset.more_t) { btn.dataset.more_t = btn.title; btn.dataset.more_n = b.textContent!; }
    if (open) {
      expanded.add(k); sub.hidden = false; sub.classList.remove('leaving'); sub.classList.add('opening');
      void sub.offsetWidth; sub.classList.add('open');
      btn.setAttribute('aria-expanded', 'true'); b.textContent = '−'; btn.title = btn.dataset.less!; btn.setAttribute('aria-label', btn.dataset.less!);
      refresh(); if (year != null) setYear(year, pinned);
      trackLayout(() => { sub.classList.remove('opening'); drawLinks(); });
    } else {
      expanded.delete(k); sub.classList.add('leaving'); sub.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false'); b.textContent = btn.dataset.more_n!; btn.title = btn.dataset.more_t!; btn.setAttribute('aria-label', btn.dataset.more_t!);
      drawLinks();
      trackLayout(() => { if (!expanded.has(k)) { sub.hidden = true; sub.classList.remove('leaving'); } refresh(); drawLinks(); });
    }
  }

  /* year cursor */
  function setYear(y: number, pin: boolean) {
    year = Math.max(Y0, Math.min(Y1, Math.round(y)));
    pinned = pin;
    const x = (year - Y0) * ppy;
    cursor.hidden = false; cursor.style.left = `${lab + x}px`; cursor.classList.toggle('pin', pinned);
    tag.hidden = false;
    tag.textContent = s.tag.replace('{y}', String(year)).replace('{n}', String(alive(plans, year).aged.length));
    const hw = tag.offsetWidth / 2;
    tag.style.left = `${Math.max(hw - lab + 8, Math.min(x, SPAN * ppy - hw))}px`;
    for (const r of rowEls) {
      const chip = r.querySelector<HTMLElement>('.age')!;
      const a = ageAt(plans[ix.get(r.dataset.slug!)!], year);
      if (!a) { chip.hidden = true; r.classList.remove('hit'); continue; }
      chip.hidden = false; chip.textContent = ageText(a); chip.style.left = `${x}px`; chip.classList.toggle('fuzzy', a.approx); r.classList.add('hit');
    }
  }
  function clearYear() {
    if (pinned) return;
    cursor.hidden = true; tag.hidden = true; year = null;
    rowEls.forEach((r) => { r.querySelector<HTMLElement>('.age')!.hidden = true; r.classList.remove('hit'); });
  }
  const yearAt = (ev: PointerEvent | MouseEvent) => { const r = main.getBoundingClientRect(); const x = ev.clientX - r.left - lab; return x < -4 ? null : Y0 + x / ppy; };
  main.addEventListener('pointermove', (ev) => { if (pinned || (ev.pointerType === 'touch' && ev.buttons === 0)) return; const y = yearAt(ev); if (y != null) setYear(y, false); });
  main.addEventListener('pointerleave', clearYear);
  main.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('a, button')) return;
    const y = yearAt(ev);
    if (y == null) return;
    if (pinned) { pinned = false; cursor.classList.remove('pin'); setYear(y, false); } else setYear(y, true);
  });
  main.addEventListener('keydown', (ev) => {
    if (ev.target !== main) return;
    const step = ev.shiftKey ? 10 : 1;
    const k = ({ ArrowLeft: -step, ArrowRight: step } as Record<string, number>)[ev.key];
    if (k != null) { ev.preventDefault(); setYear((year ?? 1900) + k, true); }
    else if (ev.key === 'Home') { ev.preventDefault(); setYear(Y0, true); }
    else if (ev.key === 'End') { ev.preventDefault(); setYear(Y1, true); }
    else if (ev.key === 'Escape') { pinned = false; clearYear(); }
  });

  /* tooltip */
  function showTip(target: Element, ev?: PointerEvent) {
    const text = target.getAttribute('data-tip');
    if (!text) { tip.hidden = true; return; }
    tip.textContent = text; tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x: number, y: number;
    if (ev) { x = ev.clientX + 14; y = ev.clientY + 16; } else { const r = target.getBoundingClientRect(); x = r.left; y = r.bottom + 6; }
    tip.style.left = `${Math.max(8, Math.min(x, innerWidth - tw - 8))}px`;
    tip.style.top = `${y + th > innerHeight - 8 ? Math.max(8, y - th - 32) : y}px`;
  }
  const tl = root.querySelector<HTMLElement>('.tl')!;
  tl.addEventListener('pointermove', (ev) => { const t0 = (ev.target as Element).closest('[data-tip]'); t0 ? showTip(t0, ev) : (tip.hidden = true); });
  tl.addEventListener('pointerleave', () => (tip.hidden = true));
  tl.addEventListener('focusin', (ev) => { const t0 = (ev.target as Element).closest('[data-tip]'); t0 ? showTip(t0) : (tip.hidden = true); });
  tl.addEventListener('focusout', () => (tip.hidden = true));

  /* era drawer: a copy of the era's phone section, with the event opened */
  let openId: string | null = null, opener: HTMLElement | null = null, drawerTimer = 0;
  function openEra(id: string, evN: number | null, from?: HTMLElement) {
    clearTimeout(drawerTimer);
    if (!openId) opener = from ?? (document.activeElement as HTMLElement);
    openId = id;
    const i = D.eras.findIndex((e) => e.id === id), era = D.eras[i];
    const src = root.querySelector(`#era-${id}`)!.cloneNode(true) as HTMLElement;
    src.removeAttribute('id');
    src.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    src.querySelectorAll('[data-who]').forEach((n) => n.remove());
    drawer.setAttribute('aria-label', era.name);
    drawer.innerHTML = `<header class="dr-h"><button type="button" class="dr-x" aria-label="${esc(s.close)}">×</button></header><div class="dr-s"></div>`
      + `<footer class="dr-f"><button type="button" class="tl-btn" data-go="-1"${i === 0 ? ' disabled' : ''}>← ${esc(s.prev)}</button><button type="button" class="tl-btn" data-go="1"${i === D.eras.length - 1 ? ' disabled' : ''}>${esc(s.next)} →</button></footer>`;
    const body = drawer.querySelector<HTMLElement>('.dr-s')!;
    body.append(src);
    body.insertAdjacentHTML('beforeend', `<h3>${esc(s.who_lived)} <small>(${era.y})</small></h3>${aliveHTML(era.y, era.a - 3, era.b + 3)}<p class="muted note">${esc(s.age_note)}</p>`);
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('open'));
    chart.querySelectorAll<HTMLElement>('.era').forEach((b) => b.classList.toggle('on', b.dataset.era === id));
    main.querySelectorAll('.lm.on').forEach((b) => b.classList.remove('on'));
    if (evN != null) {
      main.querySelector(`.lm[data-ev="${evN}"]`)?.classList.add('on');
      const card = body.querySelector<HTMLElement>(`.evc[data-n="${evN}"]`);
      if (card) { card.querySelector('details')!.open = true; setTimeout(() => card.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }), 60); }
    } else body.scrollTop = 0;
    drawer.querySelector<HTMLElement>('.dr-x')!.focus({ preventScroll: true });
  }
  function closeEra() {
    if (!openId) return;
    openId = null; drawer.classList.remove('open');
    chart.querySelectorAll('.era.on').forEach((b) => b.classList.remove('on'));
    main.querySelectorAll('.lm.on').forEach((b) => b.classList.remove('on'));
    drawerTimer = window.setTimeout(() => { drawer.hidden = true; }, css('--dur-fade', 200) + 40);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }
  drawer.addEventListener('click', (ev) => {
    const t0 = ev.target as Element;
    if (t0.closest('.dr-x')) return closeEra();
    const go = t0.closest<HTMLElement>('[data-go]');
    if (go) { const e = D.eras[D.eras.findIndex((x) => x.id === openId) + +go.dataset.go!]; if (e) openEra(e.id, null); }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && openId) { ev.preventDefault(); closeEra(); } });

  tl.addEventListener('click', (ev) => {
    const t0 = ev.target as Element;
    const more = t0.closest<HTMLElement>('[data-more]');
    if (more) { const k = more.dataset.more!; toggleLine(k, !expanded.has(k)); return; }
    const act = t0.closest<HTMLElement>('[data-act]');
    if (act) {
      const all = [...body.querySelectorAll<HTMLElement>('[data-more]')].map((b) => b.dataset.more!);
      const open = !all.every((k) => expanded.has(k));
      all.forEach((k, i) => setTimeout(() => toggleLine(k, open), open && !reduced() ? i * 60 : 0));
      act.textContent = open ? s.collapse_all : s.expand_all;
      return;
    }
    const me = ev as MouseEvent;
    if (me.metaKey || me.ctrlKey || me.shiftKey || me.button) return;
    const era = t0.closest<HTMLElement>('.era[data-era]');
    if (era) { ev.preventDefault(); openEra(era.dataset.era!, null, era); return; }
    const evt = t0.closest<HTMLElement>('[data-ev]');
    if (evt) {
      ev.preventDefault();
      const n = +evt.dataset.ev!;
      const id = root.querySelector(`#u-${n}`)?.closest<HTMLElement>('.tm-era')?.dataset.era;
      if (id) openEra(id, n, evt);
    }
  });

  layout();

  /* ================= phone ================= */
  const stripEl = root.querySelector<HTMLElement>('.tm-strip')!, cur = root.querySelector<HTMLElement>('.tm-cur')!, yEl = root.querySelector<HTMLElement>('.tm-year')!;
  const sheet = root.querySelector<HTMLElement>('.tm-sheet')!, sbg = root.querySelector<HTMLElement>('.tm-sheet-bg')!;
  const bgs = [...root.querySelectorAll<HTMLElement>('.tm-bg i')];
  let anchors: { n: HTMLElement; a: number }[] = [], stripH = 80, pyear = D.eras[0].a, dragging = false;
  const visible = () => stripEl.offsetParent !== null;
  function measure() {
    stripH = stripEl.offsetHeight;
    let last = 0;
    anchors = [...root.querySelectorAll<HTMLElement>('.tm-era, .tm-evs .evc')].map((n) => { const a = Math.max(last, +n.dataset.a!); last = a; return { n, a }; });
  }
  const topOf = (n: HTMLElement) => n.getBoundingClientRect().top;
  function yearAtScroll() {
    const line = stripH + 28;
    let i = -1;
    for (let j = 0; j < anchors.length; j++) { if (topOf(anchors[j].n) <= line) i = j; else break; }
    if (i < 0) return anchors[0]?.a ?? Y0;
    const A = anchors[i], B = anchors[i + 1];
    if (!B) return Math.min(A.a + 1, Y1);
    const ta = topOf(A.n), tb = topOf(B.n);
    return A.a + (B.a - A.a) * Math.max(0, Math.min(1, (line - ta) / Math.max(1, tb - ta)));
  }
  function scrollToYear(y: number) {
    let i = 0;
    for (let j = 0; j < anchors.length; j++) if (anchors[j].a <= y) i = j;
    const A = anchors[i], B = anchors[i + 1] ?? A;
    const ta = topOf(A.n) + scrollY, tb = topOf(B.n) + scrollY;
    const f = B.a === A.a ? 0 : Math.max(0, Math.min(1, (y - A.a) / (B.a - A.a)));
    scrollTo({ top: ta + (tb - ta) * f - (stripH + 28), behavior: 'auto' });
  }
  function paint(y: number) {
    pyear = y;
    cur.style.left = `${(((Math.max(Y0, Math.min(Y1, y)) - Y0) / SPAN) * 100).toFixed(3)}%`;
    yEl.textContent = String(Math.floor(y));
    const e = D.eras.filter((x) => x.a <= y).pop();
    bgs.forEach((b, i) => b.classList.toggle('on', D.eras[i] === e));
  }
  let raf = 0;
  const onScroll = () => { if (raf || !visible()) return; raf = requestAnimationFrame(() => { raf = 0; if (anchors.length && !dragging) paint(yearAtScroll()); }); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); });
  root.querySelectorAll<HTMLImageElement>('.tm-img').forEach((im) => im.addEventListener('load', () => { measure(); onScroll(); }));

  let moved = 0, x0 = 0, sheetYear = 0, sOpener: HTMLElement | null = null;
  const yearFromX = (ev: PointerEvent) => { const r = root.querySelector('.tm-plot')!.getBoundingClientRect(); return Y0 + Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * SPAN; };
  stripEl.addEventListener('pointerdown', (ev) => { dragging = true; moved = 0; x0 = ev.clientX; stripEl.setPointerCapture(ev.pointerId); });
  stripEl.addEventListener('pointermove', (ev) => { if (!dragging) return; moved = Math.max(moved, Math.abs(ev.clientX - x0)); if (moved > 6) { const y = yearFromX(ev); paint(y); scrollToYear(y); } });
  stripEl.addEventListener('pointerup', (ev) => { if (!dragging) return; dragging = false; if (moved <= 6) openSheet(yearFromX(ev), stripEl); else onScroll(); });
  stripEl.addEventListener('pointercancel', () => { dragging = false; });
  stripEl.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openSheet(pyear, stripEl); } });

  function sheetBody(y: number) { return `${aliveHTML(y)}<p class="muted note">${esc(s.age_note)}</p>`; }
  function openSheet(y: number, from: HTMLElement) {
    y = Math.max(Y0, Math.min(Y1, Math.round(y)));
    if (sheet.hidden) sOpener = from;
    sheetYear = y;
    sheet.innerHTML = `<div class="sh-grab" aria-hidden="true"></div><header class="sh-h"><h2>${esc(s.who_year.replace('{y}', String(y)))}</h2><button type="button" class="dr-x" aria-label="${esc(s.close)}">×</button></header>`
      + `<div class="sh-nav"><button type="button" class="tl-btn" data-d="-1" aria-label="${esc(s.year_back)}">−</button><input type="range" min="${Y0}" max="${Y1}" value="${y}" aria-label="${esc(s.who_year.replace('{y}', ''))}"><button type="button" class="tl-btn" data-d="1" aria-label="${esc(s.year_fwd)}">+</button></div>`
      + `<div class="sh-b">${sheetBody(y)}</div>`;
    sheet.hidden = false; sbg.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('open'); sbg.classList.add('open'); });
    sheet.querySelector<HTMLElement>('.dr-x')!.focus({ preventScroll: true });
  }
  function setSheetYear(y: number) {
    sheetYear = Math.max(Y0, Math.min(Y1, y));
    sheet.querySelector('h2')!.textContent = s.who_year.replace('{y}', String(sheetYear));
    sheet.querySelector<HTMLInputElement>('input')!.value = String(sheetYear);
    sheet.querySelector('.sh-b')!.innerHTML = sheetBody(sheetYear);
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.classList.remove('open'); sbg.classList.remove('open');
    setTimeout(() => { sheet.hidden = true; sbg.hidden = true; }, css('--dur-overlay', 320));
    sOpener?.focus({ preventScroll: true });
  }
  sbg.addEventListener('click', closeSheet);
  sheet.addEventListener('click', (ev) => {
    const t0 = ev.target as Element;
    if (t0.closest('.dr-x')) return closeSheet();
    const d = t0.closest<HTMLElement>('[data-d]');
    if (d) setSheetYear(sheetYear + +d.dataset.d!);
  });
  sheet.addEventListener('input', (ev) => { const t0 = ev.target as HTMLInputElement; if (t0.type === 'range') setSheetYear(+t0.value); });
  root.addEventListener('click', (ev) => { const w = (ev.target as Element).closest<HTMLElement>('[data-who]'); if (w) openSheet(+w.dataset.who!, w); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeSheet(); });

  measure(); paint(yearAtScroll());

  /* ?rok=1866: pin the cursor there (desktop) or scroll to it (phone).
     #era-<id> or #u-<n> (person pages link here): open that era or event in the drawer (desktop) or scroll to its
     section or card below the sticky strip (phone). */
  const rok = +(new URLSearchParams(location.search).get('rok') ?? '');
  const hit = location.hash.match(/^#(?:era-([a-z0-9]+)|u-(\d+))$/);
  const target = hit ? root.querySelector<HTMLElement>(location.hash) : null;
  if (visible()) {
    if (target) {
      if (hit![2]) target.querySelector('details')?.setAttribute('open', '');
      const go = () => { measure(); scrollTo({ top: target.getBoundingClientRect().top + scrollY - (stripH + 16), behavior: 'auto' }); paint(yearAtScroll()); };
      setTimeout(go, 120); setTimeout(go, 700);
    } else if (rok >= Y0 && rok <= Y1) { const go = () => { measure(); scrollToYear(rok); paint(rok); }; setTimeout(go, 120); setTimeout(go, 700); }
  } else {
    if (rok >= Y0 && rok <= Y1) setYear(rok, true);
    const id = hit?.[1] ?? target?.closest<HTMLElement>('.tm-era')?.dataset.era;
    if (id && D.eras.some((e) => e.id === id)) openEra(id, hit?.[2] ? +hit[2] : null);
  }
}
