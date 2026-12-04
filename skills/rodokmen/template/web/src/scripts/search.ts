// Search over the local Pagefind index (integrations/pagefind.mjs). The header button opens
// the search dialog (also "/" or Ctrl+K); without JS it is a link to /hledat/. Matching ignores diacritics
// ("novak" finds "Novák"). Results are grouped by the page type each page declares (data-pagefind-meta="typ").
interface PFResult { url: string; excerpt: string; meta: Record<string, string>; sub_results?: { url: string }[] }
interface PF { search: (q: string) => Promise<{ results: { data: () => Promise<PFResult> }[] }>; init?: () => Promise<void> }

let pf: Promise<PF | null> | null = null;
const load = () => (pf ??= import(/* @vite-ignore */ '/pagefind/pagefind.js').then(async (m: PF) => { await m.init?.(); return m; }).catch(() => null));

const ORDER = ['person', 'story', 'place', 'record', 'question'];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function wire(form: HTMLFormElement) {
  const input = form.querySelector<HTMLInputElement>('input[type="search"]')!;
  const out = form.querySelector<HTMLElement>('.sx-res')!;
  const hint = form.querySelector<HTMLElement>('.sx-hint');
  let seq = 0, timer = 0;
  const run = async () => {
    const q = input.value.trim();
    const my = ++seq;
    if (hint) hint.hidden = !!q;
    if (q.length < 2) { out.replaceChildren(); return; }
    const api = await load();
    if (my !== seq) return;
    if (!api) { out.innerHTML = `<p class="sx-none">${esc(form.dataset.dev ?? '')}</p>`; return; }
    const res = await api.search(q);
    const data = await Promise.all(res.results.slice(0, 40).map((r) => r.data()));
    if (my !== seq) return;
    if (!data.length) { out.innerHTML = `<p class="sx-none">${esc((form.dataset.none ?? '').replace('{q}', q))}</p>`; return; }
    const groups = new Map<string, PFResult[]>();
    for (const d of data) {
      const k = ORDER.includes(d.meta.typ) ? d.meta.typ : 'story';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(d);
    }
    out.innerHTML = ORDER.filter((k) => groups.has(k)).map((k) => {
      const list = groups.get(k)!;
      const label = form.dataset[`g${k[0].toUpperCase()}${k.slice(1)}`] ?? k;
      return `<section class="sx-g"><h3>${esc(label)} <span class="num">${list.length}</span></h3><ul>${list.slice(0, 8).map((d) => {
        const title = (d.meta.title ?? d.url).replace(/\s*·.*$/, '');
        const yrs = d.meta.yrs ? ` <span class="sx-y">${esc(d.meta.yrs)}</span>` : '';
        // A list page (Zajímavosti, Jména, Co hledáme, Vzpomínky): land on the card the excerpt came from.
        const to = k === 'person' ? d.url : (d.sub_results?.[0]?.url ?? d.url);
        return `<li><a href="${esc(to)}"><span class="sx-t">${esc(title)}${yrs}</span><span class="sx-x">${d.excerpt}</span></a></li>`;
      }).join('')}</ul></section>`;
    }).join('');
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(run, 140); });
  input.addEventListener('focus', () => { load(); }, { once: true });
  form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); run(); });
  // Arrow down from the field moves into the results; Enter on a result follows it (native link).
  input.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { out.querySelector<HTMLElement>('a')?.focus(); e.preventDefault(); } });
  out.addEventListener('keydown', (e) => {
    const links = [...out.querySelectorAll<HTMLElement>('a')], i = links.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' && i >= 0) { links[i + 1]?.focus(); e.preventDefault(); }
    if (e.key === 'ArrowUp' && i >= 0) { (i ? links[i - 1] : input).focus(); e.preventDefault(); }
  });
  return { input, run };
}

const forms = [...document.querySelectorAll<HTMLFormElement>('form[data-search]')].map((f) => ({ f, ...wire(f) }));

// The /hledat/ page: ?q= from the URL (a no-JS submit lands here too).
const page = forms.find((x) => !x.f.closest('dialog'));
const q0 = new URLSearchParams(location.search).get('q');
if (page && q0) { page.input.value = q0; page.run(); }

// The header dialog.
const dlg = document.getElementById('search') as HTMLDialogElement | null;
const btn = document.getElementById('search-btn');
const inDialog = forms.find((x) => x.f.closest('dialog'));
const open = () => {
  if (!dlg || dlg.open) return;
  dlg.showModal();
  inDialog?.input.focus();
  inDialog?.input.select();
};
btn?.addEventListener('click', (e) => {
  if (page) { e.preventDefault(); page.input.focus(); return; }   // already on /hledat/
  if (!dlg) return;
  e.preventDefault();
  open();
});
dlg?.addEventListener('click', (e) => { if (e.target === dlg || (e.target as HTMLElement).closest('[data-close]')) dlg.close(); });
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement).isContentEditable;
  if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
    e.preventDefault();
    if (page) page.input.focus(); else open();
  }
});
