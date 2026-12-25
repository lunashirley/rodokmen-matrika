// AI-animated photos (src/data/animace.json, files in public/animace/). The one place every view asks about clips:
// which photo has one, what its print shows, and what the lightbox needs for the "Původní fotka | Oživená (AI)"
// switch (person.ts clipPlayer). Person pages, living relatives' pages, the Strom card, Archiv and Home all read
// these, so a clip added to animace.json shows everywhere at once.
import animace from '../data/animace.json';
import { img } from './links';
import { thumb, thumbSet } from './thumbs';
import { useT, type Lang } from '../i18n';

export interface Clip { img: string; video: string; cover?: string; people: string[]; tool: string; year: number; added?: string; note?: { cs: string; sk?: string; en: string } }

export const CLIPS = animace as Clip[];

/** The clip of a photo; with `slug`, only if that person is in it (a couple's photo can carry one clip per person). */
export const clipOf = (key: string, slug?: string) => CLIPS.find((c) => c.img === key && (!slug || c.people.includes(slug)));

/** Whether anyone's clip shows this person. */
export const hasClip = (slug: string) => CLIPS.some((c) => c.people.includes(slug));

/** What a print, thumbnail or portrait of a photo shows: the clip's cover frame when it has one (a frame of the clip,
 *  better than the photo), else the photo's small copy. The lightbox always opens on the photo itself. */
export const printSrc = (key: string, clip?: Clip) => (clip?.cover ? `/animace/${clip.cover}` : thumb(key) ?? img(key));
/** The srcset for a print shown large (pair with sizes); none for a clip's cover. */
export const printSet = (key: string, clip?: Clip) => (clip?.cover ? undefined : thumbSet(key));

export function clipData(c: Clip, lang: Lang) {
  const t = useT(lang);
  return {
    src: `/animace/${c.video}`,
    group: t('clip.group'), orig: t('clip.orig'), anim: t('clip.anim'),
    label: [t('clip.label', { tool: c.tool, year: c.year }), c.note?.[lang] ?? c.note?.cs].filter(Boolean).join(' '),
  };
}
