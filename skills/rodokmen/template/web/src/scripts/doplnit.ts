// The Doplnit page (src/views/DoplnitView.astro): fills in whom it is about from ?o=, the sender from "Kdo jsi?",
// checks the chosen files before a long upload on a phone (the gate checks again, by content), stops a second tap on
// "Odeslat", and lists the titles still waiting to be sorted (/doplnit/cekaji.json from the gate).
const NAME_OK = /\.(jpe?g|png|hei[cf]|pdf)$/i;
const TYPE_OK = /^(image\/(jpeg|png|hei[cf])|application\/pdf)$/;
const LOCALES = { cs: 'cs-CZ', sk: 'sk-SK', en: 'en-GB' };
const LANG_PREFIX = /^\/(sk|en)(?=\/)/;
const PAGE_PATH = /^\/(osoba|misto)\/[a-z0-9-]+\/$/;
const MB = 1024 * 1024;

interface Sender { id: string; name: string; sex: string; initial: string }
function viewer(id?: string | null): Sender | null {
  if (!id || !/^[a-z0-9-]+$/.test(id)) return null;
  const b = document.querySelector<HTMLElement>(`#picker [data-viewer="${id}"]`);
  return b?.dataset.name ? { id, name: b.dataset.name, sex: b.dataset.sex ?? 'F', initial: b.dataset.initial ?? b.dataset.name.charAt(0) } : null;
}

for (const form of document.querySelectorAll<HTMLFormElement>('form.dop-f')) {
  const input = form.querySelector<HTMLInputElement>('input[type="file"]');
  const err = form.querySelector<HTMLElement>('.dop-err');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const label = button?.textContent ?? '';
  const d = form.dataset;
  const prefix = d.prefix ?? '';

  // Whom it is about: ?o=/osoba/x/ from the (+) in the header; the typed name picks the page when it matches one.
  const about = form.querySelector<HTMLInputElement>('input[name="tyka_se"]');
  const page = form.querySelector<HTMLInputElement>('input[name="stranka"]');
  const options = [...document.querySelectorAll<HTMLOptionElement>('#dop-kdo option')];
  const nameOf = new Map(options.map((o) => [o.dataset.path ?? '', o.value]));
  const pathOf = new Map(options.map((o) => [o.value, o.dataset.path ?? '']));
  const from = new URLSearchParams(location.search).get('o');
  const fromOk = !!from && PAGE_PATH.test(from);
  if (about && fromOk && nameOf.has(from!) && !about.value) about.value = nameOf.get(from!)!;
  const syncPage = () => {
    const p = pathOf.get(about?.value.trim() ?? '') || (fromOk ? from! : '/');
    if (page) page.value = prefix + p;
  };
  about?.addEventListener('input', syncPage);
  syncPage();

  // Who sends it: the viewer picked on this device, or nobody.
  const od = form.querySelector<HTMLInputElement>('input[name="od"]');
  const line = form.querySelector<HTMLElement>('.dop-from');
  const text = line?.querySelector<HTMLElement>('.dop-from-t');
  const none = text?.textContent ?? '';
  const avatar = line?.querySelector<HTMLElement>('.dop-av');
  const pick = line?.querySelector<HTMLButtonElement>('[data-pick]');
  const ask = pick?.textContent ?? '';
  const showSender = () => {
    const me = viewer(document.documentElement.dataset.viewer);
    if (od) od.value = me?.id ?? '';
    if (text) text.textContent = me ? (line!.dataset.me ?? '').replace('{name}', me.name) : none;
    line?.classList.toggle('has-me', !!me);
    if (avatar) avatar.textContent = me?.initial ?? '?';
    if (pick) pick.textContent = me ? pick.dataset.change ?? ask : ask;
  };
  document.addEventListener('rodokmen:viewer', showSender);
  pick?.addEventListener('click', () => document.getElementById('viewer-btn')?.click());
  showSender();

  const say = (msg: string, name = '') => {
    if (!err) return;
    err.textContent = msg.replace('{name}', name);
    err.hidden = !msg;
  };
  const filesOk = () => {
    const files = [...(input?.files ?? [])];
    say('');
    if (files.length > Number(d.files)) return say(d.errMany ?? ''), false;
    for (const f of files) {
      if (!TYPE_OK.test(f.type) && !NAME_OK.test(f.name)) return say(d.errType ?? '', f.name), false;
      if (f.size > Number(d.fileMb) * MB) return say(d.errBig ?? '', f.name), false;
    }
    if (files.reduce((n, f) => n + f.size, 0) > Number(d.totalMb) * MB) return say(d.errTotal ?? ''), false;
    return true;
  };

  // The chosen files by name and size, so a phone user sees what will go.
  const chosen = form.querySelector<HTMLUListElement>('.dop-chosen');
  const size = (n: number) => (n < MB ? `${Math.max(1, Math.round(n / 1024))} kB` : `${(n / MB).toFixed(1)} MB`);
  const showFiles = () => {
    const files = [...(input?.files ?? [])];
    chosen?.replaceChildren(...files.map((f) => {
      const li = document.createElement('li');
      const a = document.createElement('span'); a.textContent = f.name;
      const b = document.createElement('span'); b.textContent = size(f.size);
      li.append(a, b);
      return li;
    }));
    if (chosen) chosen.hidden = !files.length;
  };
  input?.addEventListener('change', () => { showFiles(); filesOk(); });
  form.addEventListener('submit', (e) => {
    showSender();
    if (!filesOk() || form.dataset.sending) { e.preventDefault(); return; }
    form.dataset.sending = '1';
    if (button) { button.disabled = true; button.textContent = button.dataset.sending ?? label; }
  });
  // Back from the thank-you page (or an error page) restores this page from memory: make the button usable again.
  window.addEventListener('pageshow', () => {
    delete form.dataset.sending;
    if (button) { button.disabled = false; button.textContent = label; }
  });
}

/* ---------------------------------------------------------------- waiting to be sorted (titles only) */
interface Waiting { id: string; prislo: string; od: string; tyka_se: string; stranka: string; soubory: number }
const list = document.querySelector<HTMLUListElement>('.dop-list');
if (list) {
  const d = list.dataset;
  const lang = d.lang === 'sk' || d.lang === 'en' ? d.lang : 'cs';
  const forms = JSON.parse(d.files ?? '{}') as Record<string, string>;
  const rules = new Intl.PluralRules(lang);
  const day = new Intl.DateTimeFormat(LOCALES[lang], { day: 'numeric', month: 'long', timeZone: 'Europe/Prague' });
  const row = (cls: string, msg: string) => { const li = document.createElement('li'); li.className = cls; li.textContent = msg; return li; };

  const item = (w: Waiting) => {
    const li = document.createElement('li');
    const me = viewer(w.od);
    const av = document.createElement('span');
    av.className = me ? 'dl-av me' : 'dl-av';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = me?.initial ?? '?';
    const head = document.createElement(PAGE_PATH.test(w.stranka.replace(LANG_PREFIX, '')) ? 'a' : 'span');
    head.className = 'dl-about';
    head.textContent = w.tyka_se || d.aboutNone || '';
    if (head instanceof HTMLAnchorElement) head.href = (d.prefix ?? '') + w.stranka.replace(LANG_PREFIX, '');
    const parts = [me ? (me.sex === 'M' ? d.sentM : d.sentF)!.replace('{name}', me.name) : d.sentNone ?? ''];
    if (w.soubory > 0) parts.push((forms[rules.select(w.soubory)] ?? forms.other ?? '{n}').replace('{n}', String(w.soubory)));
    const meta = document.createElement('span');
    meta.className = 'dl-meta';
    meta.textContent = parts.join(', ');
    if (w.prislo) {
      const t = document.createElement('time');
      t.dateTime = w.prislo;
      t.textContent = day.format(new Date(w.prislo));
      meta.append(' · ', t);
    }
    li.append(av, head, meta);
    return li;
  };

  fetch('/doplnit/cekaji.json', { credentials: 'same-origin', headers: { accept: 'application/json' } })
    .then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : Promise.reject(r.status)))
    .then((all: Waiting[]) => {
      list.replaceChildren(...(all.length ? all.map(item) : [row('muted', d.empty ?? '')]));
      const count = document.querySelector<HTMLElement>('.dop-count');
      if (count) { count.textContent = String(all.length); count.hidden = !all.length; }
    })
    .catch(() => list.replaceChildren(row('muted', d.error ?? '')));
}
