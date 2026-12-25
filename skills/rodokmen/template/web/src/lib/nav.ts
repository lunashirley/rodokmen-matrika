// The five destinations. Paths are Czech and shared by all languages (/sk/ or /en/ in
// front). A sixth tab is never added: new content gets a slot inside one of these.
import type { Key } from '../i18n';

export type NavId = 'home' | 'tree' | 'stories' | 'places' | 'archive';

export const NAV: { id: NavId; path: string; label: Key }[] = [
  { id: 'home', path: '/', label: 'nav.home' },
  { id: 'tree', path: '/strom/', label: 'nav.tree' },
  { id: 'stories', path: '/pribehy/', label: 'nav.stories' },
  { id: 'places', path: '/mista/', label: 'nav.places' },
  { id: 'archive', path: '/archiv/', label: 'nav.archive' },
];
