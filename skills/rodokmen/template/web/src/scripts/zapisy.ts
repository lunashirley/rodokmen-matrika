// Records index: brushing the year strip narrows the list to a span of years, and the
// strip dims the marks the other filters hide. Keyboard users get the same filters through the selects.
const fig = document.querySelector<HTMLElement>('.ystrip');
const form = document.querySelector<HTMLFormElement>('form[data-filter-for="rec-list"]');
if (fig && form) {
  const svg = fig.querySelector<HTMLElement>('.ys-plot')!;
  const brush = fig.querySelector<HTMLElement>('.ys-brush')!;
  const clear = fig.querySelector<HTMLButtonElement>('.ys-clear')!;
  const y0 = Number(fig.dataset.y0), y1 = Number(fig.dataset.y1), pad = Number(fig.dataset.pad);
  const frac = (e: PointerEvent) => { const b = svg.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); };
  const yearAt = (f: number) => Math.round(y0 + ((f - pad) / (1 - 2 * pad)) * (y1 - y0));
  let start: number | null = null;
  const draw = (a: number, b: number) => {
    const l = Math.min(a, b), r = Math.max(a, b);
    brush.hidden = false;
    brush.style.left = `${l * 100}%`;
    brush.style.width = `${Math.max(0.4, (r - l) * 100)}%`;
    brush.dataset.label = `${yearAt(l)}–${yearAt(r)}`;
  };
  svg.addEventListener('pointerdown', (e) => { start = frac(e); try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } draw(start, start); });
  svg.addEventListener('pointermove', (e) => { if (start !== null) draw(start, frac(e)); });
  svg.addEventListener('pointerup', (e) => {
    if (start === null) return;
    const end = frac(e);
    let a = yearAt(Math.min(start, end)), b = yearAt(Math.max(start, end));
    if (b - a < 4) { a -= 5; b += 5; draw((a - y0) / (y1 - y0) * (1 - 2 * pad) + pad, (b - y0) / (y1 - y0) * (1 - 2 * pad) + pad); }   // a tap = ten years around it
    start = null;
    clear.hidden = false;
    form.dispatchEvent(new CustomEvent('filter:range', { detail: { from: a, to: b } }));
  });
  const reset = () => { brush.hidden = true; clear.hidden = true; form.dispatchEvent(new CustomEvent('filter:range', { detail: null })); };
  clear.addEventListener('click', reset);
  form.addEventListener('reset', () => { brush.hidden = true; clear.hidden = true; });
  form.addEventListener('filter:applied', ((e: CustomEvent<{ shown: HTMLElement[] }>) => {
    const keys = new Set(e.detail.shown.map((li) => li.dataset.key));
    svg.querySelectorAll<HTMLElement>('.m[data-key]').forEach((g) => g.classList.toggle('off', !keys.has(g.dataset.key)));
  }) as EventListener);
  // The filter script may have run first: dim once now too.
  const shown = new Set([...document.querySelectorAll<HTMLElement>('#rec-list [data-filter-item]:not([hidden])')].map((li) => li.dataset.key));
  svg.querySelectorAll<HTMLElement>('.m[data-key]').forEach((g) => g.classList.toggle('off', !shown.has(g.dataset.key)));
}
