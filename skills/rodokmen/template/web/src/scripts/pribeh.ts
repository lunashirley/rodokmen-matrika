// Story page behaviour: the chapter rail follows the reader, chapter links scroll smoothly, and ?osoba=<slug>
// scrolls to where the story first names that person and underlines it in red pencil.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-chap-link]')];

document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-chap-link]');
  if (!a) return;
  e.preventDefault();
  document.getElementById(`kap-${a.dataset.chapLink}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#kap-${a.dataset.chapLink}`);
});

const io = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    const i = (en.target as HTMLElement).dataset.chap;
    links.forEach((l) => l.setAttribute('aria-current', String(l.dataset.chapLink === i)));
    const chip = document.querySelector<HTMLElement>(`.st-chips [data-chap-link="${i}"]`);
    chip?.parentElement?.scrollTo({ left: chip.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
  }
}, { rootMargin: '-20% 0px -70% 0px' });
document.querySelectorAll('.chap[data-chap]').forEach((c) => io.observe(c));

const osoba = new URLSearchParams(location.search).get('osoba');
if (osoba) {
  const hit = document.querySelector<HTMLElement>(`.st-body a.plink[data-slug="${CSS.escape(osoba)}"]`);
  if (hit) setTimeout(() => { hit.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); hit.classList.add('st-hit'); }, 350);
}
