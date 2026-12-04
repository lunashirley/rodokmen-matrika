"""Build the relief base map for the Místa page of the new site (novy-web/, Phase 3).

Adapted from pracovni/web_redesign/tools/build_relief.py (the mockup's version): day colours only (HANDOFF
decision 5, no night mode), output into novy-web/. src/lib/map-core.ts reads relief.json for the bounds, so the
SVG marks and the picture always share one projection; change LAT0..LON1 here and both follow.

Fetches public AWS Terrain Tiles (Terrarium PNG, no key) at z10, mosaics them, reprojects to an equirectangular
grid scaled by cos(49.4 deg), renders a paper-toned hillshade (light from NW) with a faint hypsometric tint, and
writes novy-web/public/mista/relief.webp and novy-web/src/lib/relief.json (exact bounds and pixel size).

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
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_IMG = os.path.join(HERE, "..", "public", "mista")
OUT_JSON = os.path.join(HERE, "..", "src", "lib", "relief.json")
CACHE = os.path.join(tempfile.gettempdir(), "rodokmen_relief_tiles")
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

PAPER = np.array([246, 242, 233], float)    # tokens.css --paper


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
    k = math.cos(math.radians(LAT_C))
    # ground metres per source pixel at LAT_C, and output grid at SCALE x that resolution
    m_per_px = 40075016.686 * k / (256 * 2 ** Z)
    deg_lat_m = 111194.9
    out_h = int(round((LAT1 - LAT0) * deg_lat_m / m_per_px * SCALE))
    out_w = int(round((LON1 - LON0) * k * deg_lat_m / m_per_px * SCALE))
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
    cell = m_per_px / SCALE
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
        "width": out_w, "height": out_h, "projection": "equirectangular, x = lon * cos(49.4 deg), y = lat",
        "latC": LAT_C, "kmPerPxX": (LON1 - LON0) * k * 111.195 / out_w, "kmPerPxY": (LAT1 - LAT0) * 111.195 / out_h,
        "file": "/mista/relief.webp", "bytes": os.path.getsize(p),
        "source": "AWS Terrain Tiles (Terrarium), z10; hillshade az 315, alt 42, exaggeration 1.8",
    }
    with open(OUT_JSON, "w", encoding="utf8") as f:
        json.dump(meta, f, indent=1)
    print(meta)


main()
