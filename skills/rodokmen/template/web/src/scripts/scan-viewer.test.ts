// `npm test`: the scan viewer survives a move between fields with a different number of places (issue #9).
// The page is a stand-in with just the parts scan-viewer.ts touches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanViewer } from './scan-viewer.ts';

class El {
  children: El[] = []; dataset: Record<string, string> = {}; style: Record<string, string> = {}; attrs: Record<string, string> = {};
  on: Record<string, (e: object) => void> = {}; found: Record<string, El> = {}; spots: El[] = [];
  classList = { toggle() {}, add() {}, remove() {} };
  clientWidth = 600; clientHeight = 300; clientLeft = 0; clientTop = 0; textContent = '';
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  append(...c: El[]) { this.children.push(...c); }
  replaceChildren(...c: El[]) { this.children = c; }
  querySelector(q: string) { return this.found[q] ?? null; }
  querySelectorAll(q: string) { return q === '.spot' ? this.spots : []; }
  addEventListener(type: string, fn: (e: object) => void) { this.on[type] = fn; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 600, bottom: 300 }; }
  closest() { return null; }
}

function viewer(places: number[], zoomMs = 0) {
  const root = new El(), sv = new El(), stage = new El(), svg = new El(), box = (n: number) => [n / 10, 0.1, n / 10 + 0.05, 0.2];
  const fields = places.map((n, i) => ({ id: `f${i}`, label: 'x', words: '', unsure: false, boxes: Array.from({ length: n }, (_, k) => box(i * 2 + k)) }));
  sv.dataset.scan = JSON.stringify({ w: 1000, h: 500, own: [], unsure: '', hint: '', fields });
  stage.found = { img: new El(), svg };
  sv.found = { '.sv-stage': stage, '.sv-cap': new El(), '[data-whole]': new El() };
  root.found = { '[data-scan]': sv };
  root.spots = fields.map((f) => { const s = new El(); s.dataset.f = f.id; return s; });
  const frames: ((now: number) => void)[] = [];
  Object.assign(globalThis, {
    document: { createElementNS: () => new El(), createElement: () => new El() },
    ResizeObserver: class { fn: () => void; constructor(fn: () => void) { this.fn = fn; } observe() { this.fn(); } },
    requestAnimationFrame: (fn: (now: number) => void) => frames.push(fn),
  });
  scanViewer(root as unknown as HTMLElement, (token) => (token === '--dur-zoom' ? zoomMs : 0));
  const [mask, , , ink] = svg.children;
  return {
    enter: (i: number) => root.spots[i].on.pointerenter({ pointerType: 'mouse' }),
    leave: (i: number) => root.spots[i].on.pointerleave({}),
    click: (i: number) => root.spots[i].on.click({}),
    pressed: () => root.spots.findIndex((s) => s.attrs['aria-pressed'] === 'true'),
    outlines: () => ink.children.length / 2,
    holes: () => mask.children.length - 1,
  };
}

for (const [from, to] of [[2, 1], [1, 2], [3, 1]]) {
  test(`a mouse click moves from a field with ${from} places to one with ${to}`, () => {
    const v = viewer([from, to]);
    v.enter(0); v.click(0);
    v.enter(1); v.click(1);
    assert.equal(v.pressed(), 1);
    assert.equal(v.outlines(), to);
    assert.equal(v.holes(), to);
  });
}

test('pointing at another field before the first frame of the flight', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const v = viewer([1, 3, 1], 400);
  v.click(1);
  v.enter(2); v.leave(2);
  assert.equal(v.pressed(), 1);
  assert.equal(v.holes(), 3);
});
