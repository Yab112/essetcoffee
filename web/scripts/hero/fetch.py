"""Download the public satellite imagery for the "From space to our farm" intro
and resample every source into one orthographic plane centred on the farm.

    python3 scripts/hero/fetch.py [cache_dir]      (default: .cache/hero)

Sources (see docs/hero-imagery.md for licences and attribution):
  - NASA Blue Marble: Next Generation (public domain), via NASA GIBS WMS
  - NASA Harmonized Landsat Sentinel-2 (HLS S30, 30 m), via NASA GIBS WMS
  - Copernicus Sentinel-2 L2A true colour (TCI, 10 m), Element 84 earth-search COG on AWS

Output: <cache>/ortho_<name>.npz with `rgb` (uint8) and `mask` (uint8), plus
the metres-per-pixel `s` of each raster. All rasters share centre and axes.
"""

from __future__ import annotations

import io
import os
import sys
import time
import urllib.request

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from cog import COG  # noqa: E402
from geo import bilinear, ortho_inverse, utm_forward  # noqa: E402

LAT0, LON0 = 6.4, 38.8  # Bensa farm, Sidama (approximate, from the owner)
GIBS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
S2_ITEM = "S2B_T37NDH_20260107T075705_L2A"
S2_TCI = "https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/37/N/DH/2026/1/S2B_T37NDH_20260107T075705_L2A/TCI.tif"
S2_X0, S2_Y0, S2_ZONE = 399960.0, 800040.0, 37  # UTM 37N origin of tile 37NDH, 10 m pixels
HLS_DATE = "2026-01-07"  # same Sentinel-2B pass as the 10 m scene, cloud-free over Sidama

CACHE = sys.argv[1] if len(sys.argv) > 1 else ".cache/hero"
os.makedirs(CACHE, exist_ok=True)


def wms(layer: str, lon0, lat0, lon1, lat1, w, h, date=None) -> np.ndarray:
    q = f"SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS={layer}&SRS=EPSG:4326&BBOX={lon0},{lat0},{lon1},{lat1}&WIDTH={w}&HEIGHT={h}&FORMAT=image/png"
    if date:
        q += f"&TIME={date}"
    for attempt in range(4):
        try:
            with urllib.request.urlopen(f"{GIBS}?{q}", timeout=180) as r:
                return np.asarray(Image.open(io.BytesIO(r.read())).convert("RGB"))
        except Exception as e:  # noqa: BLE001
            print("  retry", e)
            time.sleep(3 * (attempt + 1))
    raise RuntimeError("GIBS request failed")


def equirect(name, layer, lon0, lat0, lon1, lat1, res, date=None, tile=2048):
    """Plate carrée mosaic at `res` degrees per pixel, cached as PNG."""
    path = f"{CACHE}/eq_{name}.png"
    if os.path.exists(path):
        return np.asarray(Image.open(path).convert("RGB")), (lon0, lat1, res)
    W, H = round((lon1 - lon0) / res), round((lat1 - lat0) / res)
    out = np.zeros((H, W, 3), np.uint8)
    for ty in range(0, H, tile):
        for tx in range(0, W, tile):
            w, h = min(tile, W - tx), min(tile, H - ty)
            a, b = lon0 + tx * res, lat1 - (ty + h) * res
            print(f"  {name}: tile {tx},{ty} {w}x{h}")
            out[ty : ty + h, tx : tx + w] = wms(layer, a, b, a + w * res, b + h * res, w, h, date)
    Image.fromarray(out).save(path)
    return out, (lon0, lat1, res)


def plane(n: int, s: float):
    """Plane coordinates (metres) of an n x n raster with s metres per pixel, centred on the farm."""
    c = (np.arange(n) - (n - 1) / 2) * s
    return np.meshgrid(c, -c)


def save(name, rgb, mask, s):
    np.savez_compressed(f"{CACHE}/ortho_{name}.npz", rgb=rgb.astype(np.uint8), mask=mask.astype(np.uint8), s=s)
    Image.fromarray(rgb.astype(np.uint8)).resize((1024, 1024)).save(f"{CACHE}/preview_{name}.jpg")
    print("saved", name, rgb.shape, "s =", s)


def from_equirect(name, src, geo, n, s, nodata_black=False):
    if os.path.exists(f"{CACHE}/ortho_{name}.npz"):
        return
    lonL, latT, res = geo
    img = src.astype(np.float32)
    out = np.zeros((n, n, 3), np.float32)
    mask = np.zeros((n, n), np.float32)
    step = 512  # rows per chunk, to bound memory
    c = (np.arange(n) - (n - 1) / 2) * s
    for r in range(0, n, step):
        x, y = np.meshgrid(c, -c[r : r + step])
        lat, lon, vis = ortho_inverse(x, y, LAT0, LON0)
        px, py = (lon - lonL) / res - 0.5, (latT - lat) / res - 0.5
        v, inside = bilinear(img, px, py)
        m = inside & vis
        if nodata_black:
            m &= v.max(axis=-1) > 6
        out[r : r + step] = v
        mask[r : r + step] = m
    if nodata_black:  # pull the edge of a swath in a little, past JPEG/resampling fringes
        mk = Image.fromarray((mask * 255).astype(np.uint8)).filter(__import__("PIL.ImageFilter").ImageFilter.MinFilter(9))
        mask = np.asarray(mk) / 255.0
    save(name, out, mask * 255, s)


def main():
    t = time.time()
    # 1. The globe: Blue Marble NG, 0.0225 deg (~2.5 km), the hemisphere facing the farm.
    src, g = equirect("bm_globe", "BlueMarble_NextGeneration", -52.0, -90.0, 130.0, 90.0, 0.0225)
    from_equirect("globe", src, g, 5200, 2500.0)
    del src
    # 2. East Africa: Blue Marble NG at its full 500 m.
    src, g = equirect("bm_region", "BlueMarble_NextGeneration", 26.0, -6.4, 51.6, 19.2, 0.0045)
    from_equirect("region", src, g, 5400, 500.0)
    del src
    # 3. Southern Ethiopia: HLS S30 (Sentinel-2 based, 30 m) at 90 m.
    src, g = equirect("hls_wide", "HLS_S30_Nadir_BRDF_Adjusted_Reflectance", 36.2, 3.9, 41.4, 8.9, 0.0008, HLS_DATE)
    from_equirect("hls_wide", src, g, 6000, 90.0, nodata_black=True)
    del src
    # 4. Sidama: HLS at its native 30 m.
    src, g = equirect("hls_near", "HLS_S30_Nadir_BRDF_Adjusted_Reflectance", 38.35, 5.95, 39.25, 6.85, 0.00027, HLS_DATE)
    from_equirect("hls_near", src, g, 3200, 30.0, nodata_black=True)
    del src
    # 5. Bensa: Sentinel-2 L2A true colour at 10 m, read straight from the COG.
    if not os.path.exists(f"{CACHE}/ortho_s2.npz"):
        n, s = 2600, 10.0
        x, y = plane(n, s)
        lat, lon, _ = ortho_inverse(x, y, LAT0, LON0)
        e, nn = utm_forward(lat, lon, S2_ZONE)
        col, row = (e - S2_X0) / 10 - 0.5, (S2_Y0 - nn) / 10 - 0.5
        c0, r0 = int(col.min()) - 2, int(row.min()) - 2
        c1, r1 = int(col.max()) + 3, int(row.max()) + 3
        print("  s2 window", c0, r0, c1 - c0, r1 - r0)
        win = COG(S2_TCI).read(0, c0, r0, c1 - c0, r1 - r0).astype(np.float32)
        v, inside = bilinear(win, col - c0, row - r0)
        save("s2", v, inside * 255, s)
    print("done in", round(time.time() - t), "s")


if __name__ == "__main__":
    main()
