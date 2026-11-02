# Home hero imagery

## Slideshow photos

Eset's own photography on Cloudinary (`src/lib/photos.ts`). The order and the
photos are editable in Admin → Website → Photos → "Hero slideshow" (media list
slot `home.heroSlides`); the first photo is the `home.hero` slot.

Default sequence: `aerialSunrise` (LCP), `handCherries`, `dryingBedsAerial`,
`cherriesBranch`, `dryingBedsClose`.

## "From space to our farm" intro

`public/hero/intro-1920x1080.{mp4,webm}` and `public/hero/intro-1080x1920.{mp4,webm}`,
rendered by `scripts/hero/` (see "Regenerate" below). Only public-domain or
free-for-commercial-use imagery with attribution is used. **No** non-commercial
sources (for example EOX Sentinel-2 cloudless 2018+ is CC BY-NC-SA and is not
used). Centre of every zoom level: 6.4° N, 38.8° E (Bensa, Sidama; approximate
farm location given by the owner).

| Zoom | Source | Exact product | Licence | Attribution |
| --- | --- | --- | --- | --- |
| Whole Earth → East Africa | NASA Blue Marble: Next Generation (2004 monthly composite), via NASA GIBS WMS | GIBS layer `BlueMarble_NextGeneration`, EPSG:4326, fetched at 0.0225° (~2.5 km) for the globe and at 0.0045° (500 m, native) for 26–51.6° E, 6.4° S–19.2° N | NASA imagery: public domain (not copyrighted in the US; NASA asks for credit) | "NASA Blue Marble / NASA GIBS" |
| Southern Ethiopia → Sidama | NASA Harmonized Landsat and Sentinel-2 (HLS) v2.0, S30 (Sentinel-2 based) Nadir BRDF-adjusted reflectance, true colour, via NASA GIBS | GIBS layer `HLS_S30_Nadir_BRDF_Adjusted_Reflectance`, TIME=2026-01-07, fetched at 0.0008° (~90 m) for 36.2–41.4° E, 3.9–8.9° N and at 0.00027° (30 m) for 38.35–39.25° E, 5.95–6.85° N | NASA/USGS LP DAAC data: no restrictions on use (NASA Earth science data policy); HLS S30 contains Copernicus Sentinel-2 data (free, full and open; commercial use allowed with attribution) | "NASA HLS / NASA GIBS" and "Contains modified Copernicus Sentinel data 2026" |
| Bensa (last ~4 s before the photo) | Copernicus Sentinel-2B Level-2A, true-colour image (TCI, 10 m) | Item `S2B_T37NDH_20260107T075705_L2A` (tile 37NDH, 7 Jan 2026, 0 % cloud), collection `sentinel-2-c1-l2a`, read from the Element 84 earth-search COG on AWS (`…/sentinel-2-c1-l2a/37/N/DH/2026/1/S2B_T37NDH_20260107T075705_L2A/TCI.tif`) | Copernicus Sentinel data terms (Regulation (EU) No 1159/2013): free, full and open, commercial use allowed, attribution required | "Contains modified Copernicus Sentinel data 2026" |
| Final frame | Eset's own aerial photo of the drying beds (`PHOTOS.dryingBedsAerial`) | Cloudinary `v1734365041/farm_5_juyakn.jpg` | Eset Coffee | – |

**Attribution shown on the site:** a small line under the "Skip intro" button
while the intro plays (`HERO_INTRO.credit` in `src/lib/hero-intro.ts`):

> Imagery: NASA Blue Marble & HLS (GIBS) · Contains modified Copernicus Sentinel data 2026

The Sentinel-2 and HLS colours were matched to each other and the whole video
was colour-graded to the site palette (warmer, deeper greens, shadows lifted
towards forest green); that is why it says "modified".

### Regenerate

```sh
python3 scripts/hero/fetch.py .cache/hero          # ~15–30 min, downloads ~200 MB, cached
python3 scripts/hero/render.py landscape .cache/hero
python3 scripts/hero/render.py portrait  .cache/hero
scripts/hero/encode.sh .cache/hero                 # writes public/hero/*
```

Needs Python 3 with numpy and Pillow, and ffmpeg (libx264, libvpx-vp9). No
GDAL: `cog.py` reads the Sentinel-2 COG by HTTP range requests and `geo.py`
does the projections. Stills for checking: `render.py landscape .cache/hero --frames 0,60,120`.
After re-rendering, bump `V` in `src/lib/hero-intro.ts`.
