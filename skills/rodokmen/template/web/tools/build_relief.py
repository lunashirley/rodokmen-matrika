"""Build the relief base map for the Místa page of the new site (novy-web/, Phase 3).

Adapted from pracovni/web_redesign/tools/build_relief.py (the mockup's version): day colours only (HANDOFF
decision 5, no night mode), output into novy-web/. src/lib/map-core.ts reads relief.json for the bounds, so the
SVG marks and the picture always share one projection; change LAT0..LON1 here and both follow.

Fetches public AWS Terrain Tiles (Terrarium PNG, no key) at z10, mosaics them, reprojects to an equirectangular
grid scaled by cos(49.4 deg), renders a paper-toned hillshade (light from NW) with a faint hypsometric tint, and
writes novy-web/public/mista/relief.webp and novy-web/src/lib/relief.json (exact bounds and pixel size).

The bounds you set are the minimum: coverage() widens them until the picture fills every whole-region view the site
draws, so no page shows the relief as a square in blank paper.

Run from the project root, through the project brake (network):
  python -I -X utf8 tools/slusne.py novy-web/tools/build_relief.py
Tiles are cached in %TEMP%/rodokmen_relief_tiles, so a second run does not touch the network.
Data: Mapzen/AWS Terrain Tiles (Copernicus, SRTM, ... see https://registry.opendata.aws/terrain-tiles/).
"""
import io, json, math, os, sys, tempfile, urllib.request
import numpy as np
from PIL import Image

Z = 10
LAT0, LAT1 = 48.55, 51.06     # south, north: the whole Czech Republic; narrow to your villages for a sharper picture
LON0, LON1 = 12.09, 18.86     # west, east
LAT_C = 49.8
SCALE = 1.5                   # output pixels per source pixel (smooth upsampling of the shaded result)
MAX_PIXELS = 5.5e6            # keeps the file a few hundred kB however far coverage() widens
# The site's widest and tallest map panes, px: (shown w, h, fitted w, h, padX, padY, max px per km);
# paddings and caps are FIT in src/lib/map-core.ts, sizes follow mista.css, MistoView.astro, PribehyView.astro and home.css.
PANES = [
    (1200, 533, 1200, 533, 108, 44, 26),   # desktop map
    (1200, 400, 1200, 400, 108, 44, 26),   # desktop map in a short window
    (343, 480, 343, 480, 62, 40, 26),      # upright phone map
    (400, 120, 400, 120, 14, 12, 9),       # phone overview strip
    (560, 300, 560, 300, 40, 30, 20),      # village page locator
    (420, 120, 300, 120, 14, 12, 9),       # home page card on a tablet
    (560, 245, 560, 245, 70, 40, 14),      # story card (PribehyView.astro)
]
FADE = .05                    # map-core.ts dissolves this share of each side
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_IMG = os.path.join(HERE, "..", "public", "mista")
OUT_JSON = os.path.join(HERE, "..", "src", "lib", "relief.json")
CACHE = os.path.join(tempfile.gettempdir(), "rodokmen_relief_tiles")
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

PAPER = np.array([246, 242, 233], float)    # tokens.css --paper


def villages():
    try:
        with open(os.path.join(HERE, "..", "..", "data", "mista.json"), encoding="utf8") as f:
            return [(v["lon"], v["lat"]) for v in json.load(f).values() if isinstance(v, dict) and "lat" in v and "lon" in v]
    except (OSError, ValueError):
        return []


def coverage(user, places):
    """(west, east, south, north) that fills every pane in PANES, never smaller than the user's bounds."""
    w0, e0, s0, n0 = user
    kx, ky = math.cos(math.radians(LAT_C)) * 111.195, 111.195
    out = user
    for _ in range(3):   # a village just outside the user's bounds joins the views once the picture reaches it
        pts = [p for p in places if out[0] <= p[0] <= out[1] and out[2] <= p[1] <= out[3]]
        xs, ys = [p[0] for p in pts] or [w0, e0], [p[1] for p in pts] or [s0, n0]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        w, h = max((max(xs) - min(xs)) * kx, .5), max((max(ys) - min(ys)) * ky, .5)
        need_w = need_h = 0
        for sw, sh, fw, fh, px, py, cap in PANES:
            s = max(min((fw - 2 * px) / w, (fh - 2 * py) / h, cap), 1)
            need_w, need_h = max(need_w, sw / s), max(need_h, sh / s)
        dx, dy = need_w / (1 - 2 * FADE) / 2 / kx, need_h / (1 - 2 * FADE) / 2 / ky
        out = (min(w0, cx - dx), max(e0, cx + dx), min(s0, cy - dy), max(n0, cy + dy))
    return out


def tile_xy(lon, lat):
    n = 2 ** Z
    x = (lon + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def fetch(x, y):
    os.makedirs(CACHE, exist_ok=True)
    f = os.path.join(CACHE, f"{Z}_{x}_{y}.png")
    if not os.path.exists(f):
        req = urllib.request.Request(URL.format(z=Z, x=x, y=y), headers={"User-Agent": "Mozilla/5.0 (rodokmen)"})
        with urllib.request.urlopen(req, timeout=60) as r:
            open(f, "wb").write(r.read())
    return Image.open(f).convert("RGB")


def main():
    global Z, LON0, LON1, LAT0, LAT1
    user = (LON0, LON1, LAT0, LAT1)
    LON0, LON1, LAT0, LAT1 = (round(v, 4) for v in coverage(user, villages()))
    k = math.cos(math.radians(LAT_C))
    deg_lat_m = 111194.9
    while True:
        # ground metres per source pixel at LAT_C, and the scale that keeps the output within MAX_PIXELS
        m_per_px = 40075016.686 * k / (256 * 2 ** Z)
        area = (LON1 - LON0) * k * (LAT1 - LAT0) * (deg_lat_m / m_per_px) ** 2
        scale = min(SCALE, math.sqrt(MAX_PIXELS / area))
        if scale >= .75:
            break
        Z -= 1
    if (LON0, LON1, LAT0, LAT1) != tuple(round(v, 4) for v in user):
        print(f"widened to fill the map panes: west {LON0}, east {LON1}, south {LAT0}, north {LAT1} "
              f"(set: {user[0]}, {user[1]}, {user[2]}, {user[3]}); zoom {Z}")
    x0, y1 = tile_xy(LON0, LAT0)   # y grows southwards
    x1, y0 = tile_xy(LON1, LAT1)
    tx0, tx1, ty0, ty1 = int(x0), int(x1), int(y0), int(y1)
    print(f"tiles x {tx0}..{tx1}, y {ty0}..{ty1}: {(tx1 - tx0 + 1) * (ty1 - ty0 + 1)}")
    W, H = (tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256
    elev = np.zeros((H, W), np.float32)
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            a = np.asarray(fetch(tx, ty), np.float32)
            elev[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    # Reproject: target grid is equirectangular (x = lon * cos(LAT_C), y = lat), sampled bilinearly from the mercator mosaic.
    out_h = int(round((LAT1 - LAT0) * deg_lat_m / m_per_px * scale))
    out_w = int(round((LON1 - LON0) * k * deg_lat_m / m_per_px * scale))
    lons = LON0 + (np.arange(out_w) + .5) / out_w * (LON1 - LON0)
    lats = LAT1 - (np.arange(out_h) + .5) / out_h * (LAT1 - LAT0)
    sx = ((lons + 180) / 360 * 2 ** Z - tx0) * 256 - .5
    sy = ((1 - np.arcsinh(np.tan(np.radians(lats))) / math.pi) / 2 * 2 ** Z - ty0) * 256 - .5
    ix, iy = np.floor(sx).astype(int), np.floor(sy).astype(int)
    fx, fy = (sx - ix)[None, :], (sy - iy)[:, None]
    ix1, iy1 = np.clip(ix + 1, 0, W - 1), np.clip(iy + 1, 0, H - 1)
    ix, iy = np.clip(ix, 0, W - 1), np.clip(iy, 0, H - 1)
    z = (elev[iy][:, ix] * (1 - fx) * (1 - fy) + elev[iy][:, ix1] * fx * (1 - fy)
         + elev[iy1][:, ix] * (1 - fx) * fy + elev[iy1][:, ix1] * fx * fy)
    # smooth a touch so upsampled hillshade has no stair-steps
    r = np.arange(-4, 5)
    kern = np.exp(-r ** 2 / (2 * 1.6 ** 2)); kern /= kern.sum()
    for ax in (0, 1):
        pad = np.pad(z, [(4, 4) if a == ax else (0, 0) for a in (0, 1)], mode="edge")
        z = sum(w * np.take(pad, np.arange(i, i + z.shape[ax]), axis=ax) for i, w in enumerate(kern)).astype(np.float32)
    cell = m_per_px / scale
    ex = 1.8   # gentle vertical exaggeration
    gy, gx = np.gradient(z * ex, cell)           # gy is d/d(row) = southwards
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)                 # direction the surface faces, clockwise from north (rows go south)
    az, alt = math.radians(315), math.radians(42)
    hs = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
    hs = np.clip(hs, 0, 1)
    hs = (hs - np.sin(alt)) / .55 + .5           # centre flat ground on .5 (flat ground reflects sin(alt))
    hs = np.clip(hs, 0, 1)
    # Hypsometric tint: lowlands none, ridges a faint cool-sage (day)
    t = np.clip((z - 250) / 850, 0, 1) ** 1.2
    # --- day
    tint_day = np.array([201, 205, 184], float)
    base = PAPER[None, None, :] * (1 - t[..., None] * .8) + tint_day[None, None, :] * (t[..., None] * .8)
    shade = (.60 + .66 * hs)[..., None]                       # multiply, 0.7 shadow .. 1.25 light
    day = np.clip(base * shade, 0, 255)
    os.makedirs(OUT_IMG, exist_ok=True)
    p = os.path.join(OUT_IMG, "relief.webp")
    Image.fromarray(day.astype(np.uint8), "RGB").save(p, "WEBP", quality=74, method=6)
    meta = {
        "bounds": {"west": LON0, "east": LON1, "south": LAT0, "north": LAT1},
        "width": out_w, "height": out_h, "projection": f"equirectangular, x = lon * cos({LAT_C} deg), y = lat",
        "latC": LAT_C, "kmPerPxX": (LON1 - LON0) * k * 111.195 / out_w, "kmPerPxY": (LAT1 - LAT0) * 111.195 / out_h,
        "covers": True, "file": "/mista/relief.webp", "bytes": os.path.getsize(p),
        "source": f"AWS Terrain Tiles (Terrarium), z{Z}; hillshade az 315, alt 42, exaggeration 1.8",
    }
    with open(OUT_JSON, "w", encoding="utf8") as f:
        json.dump(meta, f, indent=1)
    print(meta)


if __name__ == "__main__":
    main()
