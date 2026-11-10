"""Render the "From space to our farm" intro: one continuous camera move from the
whole Earth down to the Bensa farm, ending on the farm's aerial photo.

    python3 scripts/hero/render.py landscape|portrait [cache_dir] [--frames 0,60,120] [--fps 30]

Writes <cache>/intro_<orientation>.mkv (near-lossless master; encode.sh makes
the web files) or, with --frames, stills <cache>/still_<orientation>_<n>.jpg.

How it works
  - Every source is in one orthographic plane centred on the farm (fetch.py),
    so all zoom levels line up on the same point by construction.
  - The camera's ground size D (metres across the frame's short side) falls
    exponentially, so the perceived speed is constant, with a gentle ease at
    both ends. During the globe phase the globe also turns from the Gulf of
    Guinea to the farm.
  - Sources cross-fade by the screen resolution they can carry (Blue Marble
    globe -> Blue Marble 500 m -> HLS 90 m -> HLS 30 m -> Sentinel-2 10 m), each
    with a feathered coverage mask, after their colours are matched to the
    HLS 30 m reference.
  - The last 1.5 s cross-fade into the farm's aerial photo, framed exactly as
    the website shows it (object-fit: cover, centred, scale 1.15), so the page
    can hand over to the slideshow without a jump.
  - One colour grade over every frame: the site's warm forest palette.
"""

from __future__ import annotations

import math
import os
import subprocess
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(__file__))
from geo import R, bilinear, ortho_inverse  # noqa: E402

LAT0, LON0 = 6.4, 38.8
PHOTO_URL = "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365041/farm_5_juyakn.jpg"  # PHOTOS.dryingBedsAerial
PHOTO_END_SCALE = 1.15  # hero-stage.tsx continues the slide from this transform

args = [a for a in sys.argv[1:] if not a.startswith("--")]
ORIENT = args[0] if args else "landscape"
CACHE = args[1] if len(args) > 1 else ".cache/hero"
FPS = 30
for i, a in enumerate(sys.argv):
    if a == "--fps":
        FPS = int(sys.argv[i + 1])
STILLS = None
if "--frames" in sys.argv:
    STILLS = [int(x) for x in sys.argv[sys.argv.index("--frames") + 1].split(",")]

W, H = (1920, 1080) if ORIENT == "landscape" else (1080, 1920)
SHORT = min(W, H)

DURATION = 12.0
N = round(DURATION * FPS)

D0 = 2 * R * 1.16  # globe fills ~86 % of the short side
D_END = 700.0  # metres across the short side on the last frame
# The farm photo is placed in the scene as a patch centred on the farm and the
# camera flies into it: its scale (1 = cover-fit) grows with the zoom and ends
# at PHOTO_END_SCALE. It fades in from PHOTO_IN[0] to PHOTO_IN[1] of that scale.
PHOTO_IN = (0.33, 0.52)


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def _speed(t):
    """Zoom speed on the log scale: eases in, constant, then settles (never stops) for the photo."""
    return smooth(0.0, 1.8, t) * (1 - 0.72 * smooth(8.2, DURATION, t))


# Integrate once: progress(t) in [0, 1] of the log-scale distance D0 -> D_END.
_DT = 0.002
_ACC = [0.0]
for _k in range(1, int(DURATION / _DT) + 2):
    _ACC.append(_ACC[-1] + _speed(_k * _DT) * _DT)


def progress(t):
    k = min(len(_ACC) - 1, max(0, t / _DT))
    i = int(k)
    j = min(i + 1, len(_ACC) - 1)
    return (_ACC[i] + (_ACC[j] - _ACC[i]) * (k - i)) / _ACC[int(DURATION / _DT)]


def camera(t):
    """Ground size D (m across the short side) and the globe's centre at time t."""
    D = D0 * math.exp(-math.log(D0 / D_END) * progress(t))
    # The globe turns from (2°N, 12°E) to the farm while it is still a globe.
    k = smooth(0.0, 3.4, t)
    lat_c = 2.0 + (LAT0 - 2.0) * k
    lon_c = 12.0 + (LON0 - 12.0) * k
    return D, lat_c, lon_c


# ---------------------------------------------------------------- sources
def load_npz(name):
    z = np.load(f"{CACHE}/ortho_{name}.npz")
    return z["rgb"], z["mask"], float(z["s"])


def stats(rgb, mask, half_px):
    n = rgb.shape[0]
    c = n // 2
    sl = slice(max(0, c - half_px), c + half_px)
    a = rgb[sl, sl].reshape(-1, 3).astype(np.float32)
    m = mask[sl, sl].reshape(-1) > 200
    a = a[m]
    return a.mean(0), a.std(0)


def transfer(ref, src):
    """Per-channel gain/offset that maps src stats onto ref stats."""
    (mr, sr), (ms, ss) = ref, src
    g = sr / np.maximum(ss, 1e-3)
    return g, mr - g * ms


def apply(rgb, go):
    g, o = go
    return np.clip(rgb.astype(np.float32) * g + o, 0, 255).astype(np.uint8)


print("loading sources…")
near_rgb, near_m, near_s = load_npz("hls_near")
wide_rgb, wide_m, wide_s = load_npz("hls_wide")
s2_rgb, s2_m, s2_s = load_npz("s2")
reg_rgb, reg_m, reg_s = load_npz("region")

# Reference: HLS 30 m around the farm. Overlaps measured on the same ground.
ref_near = stats(near_rgb, near_m, int(40000 / near_s))
# HLS wide vs HLS near: same product, same pass; match on the near footprint.
wide_ref_area = stats(wide_rgb, wide_m, int(40000 / wide_s))
wide_rgb = apply(wide_rgb, transfer(ref_near, wide_ref_area))
# Sentinel-2 TCI vs HLS 30 m over the S2 footprint (+-12 km).
s2_go = transfer(stats(near_rgb, near_m, int(12000 / near_s)), stats(s2_rgb, s2_m, int(12000 / s2_s)))
s2_rgb = apply(s2_rgb, s2_go)
# Blue Marble vs HLS over the HLS wide footprint (+-250 km): brightness and
# contrast only (one gain/offset for all channels), so oceans keep their hue.
bm_ref = stats(wide_rgb, wide_m, int(250000 / wide_s))
bm_src = stats(reg_rgb, reg_m, int(250000 / reg_s))
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
g = float((bm_ref[1] @ LUMA) / max(1e-3, bm_src[1] @ LUMA))
o = float(bm_ref[0] @ LUMA - g * (bm_src[0] @ LUMA))
BM_LUT = np.stack([np.clip(np.arange(256) * g + o, 0, 255)] * 3, 1).astype(np.uint8)
print(f"Blue Marble luma match: gain {g:.3f} offset {o:.1f}")


def chroma(rgb, mask, half_px):
    n = rgb.shape[0] // 2
    sl = slice(max(0, n - half_px), n + half_px)
    a = rgb[sl, sl].reshape(-1, 3).astype(np.float32)[mask[sl, sl].reshape(-1) > 200]
    return float(np.mean(np.abs(a - a.mean(1, keepdims=True))))


# HLS and Sentinel-2 are paler than Blue Marble: give them its saturation.
SAT = min(1.6, g * chroma(reg_rgb, reg_m, int(250000 / reg_s)) / max(1e-3, chroma(wide_rgb, wide_m, int(250000 / wide_s))))
print(f"HLS/S2 saturation x{SAT:.2f}")


def saturate(rgb, k):
    f = rgb.astype(np.float32)
    lum = (f @ LUMA)[..., None]
    return np.clip(lum + (f - lum) * k, 0, 255).astype(np.uint8)


wide_rgb, near_rgb, s2_rgb = saturate(wide_rgb, SAT), saturate(near_rgb, SAT), saturate(s2_rgb, SAT)
del reg_rgb, reg_m


def feather(mask, px):
    """Shrink a coverage mask by ~px and soften its edge over ~px."""
    m = Image.fromarray(mask)
    n = m.size[0]
    k = 8  # erode at 1/8 resolution (fast), then bring back up and soften
    small = m.resize((n // k, n // k), Image.Resampling.BOX).point(lambda v: 255 if v > 250 else 0)
    r = max(1, round(px / k))
    small = small.filter(ImageFilter.MinFilter(2 * r + 1))
    return small.resize((n, n), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(px))


SRC = {}
for name, rgb, m, s, f in [
    ("wide", wide_rgb, wide_m, wide_s, 60),
    ("near", near_rgb, near_m, near_s, 30),
    ("s2", s2_rgb, s2_m, s2_s, 60),
]:
    SRC[name] = (Image.fromarray(rgb), feather(m, f), s)
del wide_rgb, near_rgb, s2_rgb


def eq_load(name, lon0, lat1, res):
    im = Image.open(f"{CACHE}/eq_{name}.png").convert("RGB")
    arr = np.asarray(im)
    arr = np.stack([BM_LUT[arr[..., c], c] for c in range(3)], -1)
    mips = [(arr, res)]
    cur = Image.fromarray(arr)
    for _ in range(3):
        cur = cur.reduce(2)
        mips.append((np.asarray(cur), mips[-1][1] * 2))
    return {"mips": mips, "lon0": lon0, "lat1": lat1}


print("loading Blue Marble…")
BM_GLOBE = eq_load("bm_globe", -52.0, 90.0, 0.0225)
BM_REGION = eq_load("bm_region", 26.0, 19.2, 0.0045)


def sample_eq(src, lat, lon, s_out):
    """Bilinear from the mip whose pixel is closest to (but not larger than ~1.4x) the output pixel."""
    deg_out = s_out / 111320.0
    mip = src["mips"][0]
    for m in src["mips"]:
        if m[1] <= deg_out * 1.2:
            mip = m
    arr, res = mip
    px = (lon - src["lon0"]) / res - 0.5
    py = (src["lat1"] - lat) / res - 0.5
    return bilinear(arr, px, py)


# Space: the site's darkest forest tone, a faint vignette and a few quiet stars.
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
rr = np.hypot((xx - W / 2) / SHORT, (yy - H / 2) / SHORT)
SPACE = np.stack([4 + 6 * np.exp(-rr * 1.6), 12 + 12 * np.exp(-rr * 1.6), 13 + 9 * np.exp(-rr * 1.6)], -1)
rng = np.random.default_rng(7)
for _ in range(int(W * H / 9000)):
    x, y = rng.integers(0, W), rng.integers(0, H)
    b = rng.uniform(40, 150) * (1 if rng.random() > 0.1 else 1.6)
    SPACE[y, x] = np.minimum(255, SPACE[y, x] + b * np.array([1.0, 0.97, 0.9]))
SPACE = np.asarray(Image.fromarray(SPACE.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32)


def globe_layer(D, lat_c, lon_c):
    """Orthographic Earth at ground size D, centred on (lat_c, lon_c). Returns rgb, alpha."""
    s = D / SHORT
    x = (xx - (W - 1) / 2) * s
    y = ((H - 1) / 2 - yy) * s
    lat, lon, vis = ortho_inverse(x, y, lat_c, lon_c)
    g, _ = sample_eq(BM_GLOBE, lat, lon, s)
    wr = smooth(4000, 1800, s)  # Blue Marble 500 m takes over below ~4 km/px
    if wr > 0:
        r, inside = sample_eq(BM_REGION, lat, lon, s)
        a = (inside.astype(np.float32) * wr)[..., None]
        g = g * (1 - a) + r * a
    rho = np.hypot(x, y) / R
    # Limb: soft anti-aliased edge, a little darkening towards it, and a thin atmosphere.
    edge_px = 1.2 * s
    alpha = np.clip((R - np.hypot(x, y)) / edge_px + 0.5, 0, 1)
    limb = np.clip(1 - rho**2, 0, 1) ** 0.25
    g = g * (0.55 + 0.45 * limb[..., None])
    atm = np.exp(-np.maximum(rho - 1, 0) * 70) * np.clip((rho - 0.96) / 0.04, 0, 1)
    glow = np.array([70, 150, 150], np.float32) * (atm * 0.5)[..., None]
    return g, alpha, glow, vis


def crop_resize(im, box, filt=Image.Resampling.LANCZOS):
    """im.resize((W, H), box=box) that also accepts a box reaching outside im (zeros there)."""
    n_w, n_h = im.size
    if box[0] >= 0 and box[1] >= 0 and box[2] <= n_w and box[3] <= n_h:
        return np.asarray(im.resize((W, H), filt, box=box, reducing_gap=3.0), np.float32)
    sx, sy = W / (box[2] - box[0]), H / (box[3] - box[1])
    cb = (max(0.0, box[0]), max(0.0, box[1]), min(float(n_w), box[2]), min(float(n_h), box[3]))
    dx0, dy0 = round((cb[0] - box[0]) * sx), round((cb[1] - box[1]) * sy)
    dx1, dy1 = round((cb[2] - box[0]) * sx), round((cb[3] - box[1]) * sy)
    shape = (H, W, 3) if im.mode == "RGB" else (H, W)
    out = np.zeros(shape, np.float32)
    if dx1 - dx0 >= 2 and dy1 - dy0 >= 2:
        out[dy0:dy1, dx0:dx1] = np.asarray(im.resize((dx1 - dx0, dy1 - dy0), filt, box=cb, reducing_gap=3.0), np.float32)
    return out


def plane_layer(name, s_out):
    """Crop + resample one orthographic raster for this frame (camera on the farm)."""
    im, m, s = SRC[name]
    c = im.size[0] / 2
    hw, hh = W / 2 * s_out / s, H / 2 * s_out / s
    box = (c - hw, c - hh, c + hw, c + hh)
    return crop_resize(im, box), crop_resize(m, box, Image.Resampling.BILINEAR) / 255.0


# The farm photo, cover-fitted like CSS object-fit: cover, centred.
def photo_src():
    path = f"{CACHE}/photo_dryingBedsAerial.jpg"
    if not os.path.exists(path):
        urllib.request.urlretrieve(PHOTO_URL, path)
    return Image.open(path).convert("RGB")


PHOTO = photo_src()


def photo_layer(scale):
    """The photo at `scale` x cover-fit, centred; returns rgb and a feathered alpha."""
    pw, ph = PHOTO.size
    cover = max(W / pw, H / ph) * scale
    bw, bh = W / cover, H / cover
    box = ((pw - bw) / 2, (ph - bh) / 2, (pw + bw) / 2, (ph + bh) / 2)
    rgb = crop_resize(PHOTO, box)
    # Inside the photo: distance to its nearest edge, in half-widths/half-heights.
    u = (xx - (W - 1) / 2) / (pw * cover / 2)
    v = (yy - (H - 1) / 2) / (ph * cover / 2)
    edge = np.minimum(1 - np.abs(u), 1 - np.abs(v))
    feather = 0.6 * (1 - smooth(0.8, 1.08, scale)) + 1e-3
    a = np.clip(edge / feather, 0, 1)
    a = a * a * (3 - 2 * a)
    return rgb, a


def grade(x):
    """Warm forest grade: deeper greens, warm highlights, lifted dark-green shadows."""
    x = x / 255.0
    lum = (x @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    x = lum + (x - lum) * 1.12  # a little more colour
    x = np.clip(x, 0, 1)
    x = x * np.array([1.03, 1.0, 0.9], np.float32)  # warm
    x = x ** np.array([1.0, 0.98, 1.06], np.float32)
    x = x * x * (3 - 2 * x) * 0.35 + x * 0.65  # gentle S-curve
    shadow = np.array([7, 29, 23], np.float32) / 255.0
    x = shadow * (1 - x) * 0.55 + x * (1 - shadow * 0.15)  # lift shadows towards forest
    x = np.where(x > 0.8, 0.8 + (x - 0.8) * 0.55, x)  # soft knee: no sparkling roofs
    return np.clip(x * 255.0, 0, 255)


def frame(i):
    t = i / FPS
    D, lat_c, lon_c = camera(t)
    s = D / SHORT
    out = None
    # Blue Marble globe / Africa (the camera may still be turning).
    # Kept under the HLS layers until they are surely complete (fills any gap).
    if s > 60:
        g, alpha, glow, _ = globe_layer(D, lat_c, lon_c)
        out = SPACE * (1 - alpha[..., None]) + g * alpha[..., None] + glow
    # HLS and Sentinel-2 layers, coarse to fine.
    for name, a, b in [("wide", 250, 150), ("near", 100, 60), ("s2", 26, 15)]:
        w = smooth(a, b, s)
        if w <= 0:
            continue
        rgb, m = plane_layer(name, s)
        m = (m * w)[..., None]
        out = rgb if out is None and np.all(m >= 0.999) else (out * (1 - m) + rgb * m if out is not None else rgb)
    # Close in, Sentinel-2 is enlarged: sharpen a little while it holds up, then
    # let it soften like haze as the photo takes over.
    if s < 6:
        img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
        if s > 2.2:
            img = img.filter(ImageFilter.UnsharpMask(radius=2.0, percent=int(45 * smooth(6, 3, s)), threshold=1))
        else:
            img = img.filter(ImageFilter.GaussianBlur(3 * smooth(2.2, 0.8, s)))
        out = np.asarray(img, np.float32)
    out = grade(out)
    # The farm photo: the camera flies into it (only a hint of our grade on it).
    sc = PHOTO_END_SCALE * D_END / D
    p = smooth(PHOTO_IN[0], PHOTO_IN[1], sc)
    if p > 0:
        ph, a = photo_layer(sc)
        if p < 1:  # comes into focus as it fades in, rather than ghosting
            ph = np.asarray(Image.fromarray(ph.astype(np.uint8)).filter(ImageFilter.GaussianBlur(7 * (1 - p))), np.float32)
        ph = ph * 0.85 + grade(ph) * 0.15
        a = (a * p)[..., None]
        out = out * (1 - a) + ph * a
    return np.clip(out, 0, 255).astype(np.uint8)


def main():
    if STILLS is not None:
        for i in STILLS:
            Image.fromarray(frame(i)).save(f"{CACHE}/still_{ORIENT}_{i:04d}.jpg", quality=88)
            print("still", i, "D=%.0f m" % camera(i / FPS)[0])
        return
    out = f"{CACHE}/intro_{ORIENT}.mkv"
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "10", "-pix_fmt", "yuv444p", out],
        stdin=subprocess.PIPE,
    )
    for i in range(N + 1):
        ff.stdin.write(frame(i).tobytes())
        if i % 30 == 0:
            print(f"{ORIENT}: frame {i}/{N}", flush=True)
    ff.stdin.close()
    ff.wait()
    print("wrote", out)


if __name__ == "__main__":
    main()
