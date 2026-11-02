"""Small geodesy helpers (WGS84), numpy-vectorised. No GDAL/pyproj needed.

The whole intro is rendered in one plane: an orthographic projection centred on
the Bensa farm, north up, in metres. Every source image is resampled into that
plane, so all zoom levels line up on the same point by construction.
"""

from __future__ import annotations

import numpy as np

R = 6371008.8  # mean Earth radius (m), for the orthographic globe
A = 6378137.0  # WGS84
F = 1 / 298.257223563


def ortho_inverse(x, y, lat0, lon0):
    """Plane metres (x east, y north) -> (lat, lon, visible) in degrees."""
    phi0, lam0 = np.radians(lat0), np.radians(lon0)
    rho = np.hypot(x, y)
    visible = rho < R
    c = np.arcsin(np.clip(rho / R, -1, 1))
    sc, cc = np.sin(c), np.cos(c)
    with np.errstate(invalid="ignore", divide="ignore"):
        lat = np.arcsin(np.clip(cc * np.sin(phi0) + np.where(rho > 0, y * sc * np.cos(phi0) / rho, 0), -1, 1))
        lon = lam0 + np.arctan2(x * sc, rho * np.cos(phi0) * cc - y * np.sin(phi0) * sc)
    lon = (np.degrees(lon) + 180) % 360 - 180
    return np.degrees(lat), lon, visible


def utm_forward(lat, lon, zone: int):
    """WGS84 lat/lon (deg) -> UTM easting/northing (m), northern hemisphere."""
    k0 = 0.9996
    e2 = F * (2 - F)
    ep2 = e2 / (1 - e2)
    phi = np.radians(lat)
    lam = np.radians(lon)
    lam0 = np.radians(-183 + 6 * zone)
    N = A / np.sqrt(1 - e2 * np.sin(phi) ** 2)
    T = np.tan(phi) ** 2
    C = ep2 * np.cos(phi) ** 2
    Aa = np.cos(phi) * (lam - lam0)
    M = A * (
        (1 - e2 / 4 - 3 * e2**2 / 64 - 5 * e2**3 / 256) * phi
        - (3 * e2 / 8 + 3 * e2**2 / 32 + 45 * e2**3 / 1024) * np.sin(2 * phi)
        + (15 * e2**2 / 256 + 45 * e2**3 / 1024) * np.sin(4 * phi)
        - (35 * e2**3 / 3072) * np.sin(6 * phi)
    )
    x = k0 * N * (Aa + (1 - T + C) * Aa**3 / 6 + (5 - 18 * T + T**2 + 72 * C - 58 * ep2) * Aa**5 / 120) + 500000.0
    y = k0 * (M + N * np.tan(phi) * (Aa**2 / 2 + (5 - T + 9 * C + 4 * C**2) * Aa**4 / 24 + (61 - 58 * T + T**2 + 600 * C - 330 * ep2) * Aa**6 / 720))
    return x, y


def bilinear(img: np.ndarray, px, py, fill=0.0):
    """Sample img (H, W, C) float32 at fractional pixel coords; outside -> fill. Returns (out, inside)."""
    H, W = img.shape[:2]
    inside = (px >= 0) & (py >= 0) & (px <= W - 1) & (py <= H - 1)
    x = np.clip(px, 0, W - 1.001)
    y = np.clip(py, 0, H - 1.001)
    x0 = np.floor(x).astype(np.int32)
    y0 = np.floor(y).astype(np.int32)
    fx = (x - x0)[..., None]
    fy = (y - y0)[..., None]
    a = img[y0, x0]
    b = img[y0, x0 + 1]
    c = img[y0 + 1, x0]
    d = img[y0 + 1, x0 + 1]
    out = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
    out[~inside] = fill
    return out, inside
