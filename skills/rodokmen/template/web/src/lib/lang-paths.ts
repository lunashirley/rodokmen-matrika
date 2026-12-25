import { SITE_LANGS } from '../i18n';

interface Path { params?: Record<string, string>; props?: Record<string, unknown> }

/** getStaticPaths of pages/[lang]/: every language of the site but Czech, whose pages are the unprefixed ones. */
export const langPaths = (paths: Path[] = [{}]) => SITE_LANGS.filter((l) => l !== 'cs')
  .flatMap((lang) => paths.map((p) => ({ params: { ...p.params, lang }, props: p.props ?? {} })));
