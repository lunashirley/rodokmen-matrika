// One way to open a page from a preview (art review item 6): the card under the fan, the phone ladder's focus card
// and the village sheet all end with this button. Markup as a string so build-time Astro and the client scripts
// share it. The preview container carries data-preview="<href>", so shell.ts morphs its title into the page.
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export interface OpenPage { href: string; label: string; name: string; dir?: 'past' | 'present' }

export function openPageHtml({ href, label, name, dir }: OpenPage): string {
  return `<p class="open-row"><a class="btn open-page" href="${esc(href)}"${dir ? ` data-dir="${dir}"` : ''}>`
    + `${esc(label)}<span class="sr">: ${esc(name)}</span><span class="arrow" aria-hidden="true"></span></a></p>`;
}
