// Villages that get a "then and now" map page (/misto/<slug>/mapa/): at least one house with a map crop and control
// points (data/domy.json mapa.obrazek + mapa.georef).
import { site } from './site';

type H = { place?: string; mapa?: { obrazek?: string; georef?: unknown } | null };

export const hasMap = (h: H) => !!(h.place && h.mapa?.obrazek && h.mapa.georef);
export const mapSlugs = () => [...new Set((site.houses.domy as H[]).filter(hasMap).map((h) => h.place!))];
