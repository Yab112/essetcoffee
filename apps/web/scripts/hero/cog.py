"""Minimal Cloud-Optimised GeoTIFF reader: HTTP range requests, no GDAL.

Reads one window of an 8-bit RGB (Sentinel-2 TCI) COG at a chosen overview
level. Supports DEFLATE/LZW-free files: DEFLATE (8) and no compression (1),
horizontal predictor (2), chunky (interleaved) tiles. That is what Element 84's
earth-search Sentinel-2 L2A "visual" (TCI.tif) assets use.
"""

from __future__ import annotations

import struct
import urllib.request
import zlib

import numpy as np

TAGS = {256: "w", 257: "h", 259: "comp", 277: "spp", 317: "pred", 322: "tw", 323: "th", 324: "offs", 325: "counts", 338: "extra"}
TYPES = {1: ("B", 1), 2: ("c", 1), 3: ("H", 2), 4: ("I", 4), 16: ("Q", 8)}


def _get(url: str, start: int, length: int) -> bytes:
    req = urllib.request.Request(url, headers={"Range": f"bytes={start}-{start + length - 1}"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


class COG:
    def __init__(self, url: str):
        self.url = url
        head = _get(url, 0, 1 << 20)  # IFDs of a COG sit at the start of the file
        self.head = head
        self.e = "<" if head[:2] == b"II" else ">"
        magic = struct.unpack(self.e + "H", head[2:4])[0]
        self.big = magic == 43
        off = struct.unpack(self.e + ("Q" if self.big else "I"), head[8:16] if self.big else head[4:8])[0]
        self.ifds = []
        while off:
            ifd, off = self._ifd(off)
            if ifd.get("offs") is not None and ifd.get("w"):
                self.ifds.append(ifd)
        # Full resolution first, then overviews (masks have spp=1; skip them).
        self.ifds = [i for i in self.ifds if i.get("spp", 1) >= 3]

    def _buf(self, off: int, n: int) -> bytes:
        if off + n <= len(self.head):
            return self.head[off : off + n]
        return _get(self.url, off, n)

    def _ifd(self, off: int):
        e = self.e
        if self.big:
            n = struct.unpack(e + "Q", self._buf(off, 8))[0]
            entsz, base = 20, off + 8
        else:
            n = struct.unpack(e + "H", self._buf(off, 2))[0]
            entsz, base = 12, off + 2
        raw = self._buf(base, n * entsz + (8 if self.big else 4))
        out = {}
        for k in range(n):
            ent = raw[k * entsz : (k + 1) * entsz]
            if self.big:
                tag, typ, cnt = struct.unpack(e + "HHQ", ent[:12])
                val = ent[12:20]
                inline = 8
            else:
                tag, typ, cnt = struct.unpack(e + "HHI", ent[:8])
                val = ent[8:12]
                inline = 4
            if tag not in TAGS or typ not in TYPES:
                continue
            fmt, sz = TYPES[typ]
            if cnt * sz <= inline:
                data = val[: cnt * sz]
            else:
                p = struct.unpack(e + ("Q" if self.big else "I"), val)[0]
                data = self._buf(p, cnt * sz)
            vals = struct.unpack(e + fmt * cnt, data)
            out[TAGS[tag]] = vals if cnt > 1 or TAGS[tag] in ("offs", "counts") else vals[0]
        nxt_raw = raw[n * entsz :]
        nxt = struct.unpack(e + ("Q" if self.big else "I"), nxt_raw)[0]
        return out, nxt

    def levels(self):
        return [(i["w"], i["h"]) for i in self.ifds]

    def read(self, level: int, x0: int, y0: int, w: int, h: int) -> np.ndarray:
        """RGB window [y0:y0+h, x0:x0+w] of overview `level` (0 = full resolution)."""
        ifd = self.ifds[level]
        tw, th, W, H = ifd["tw"], ifd["th"], ifd["w"], ifd["h"]
        spp = ifd.get("spp", 3)
        across = (W + tw - 1) // tw
        out = np.zeros((h, w, 3), np.uint8)
        tx0, tx1 = max(0, x0 // tw), min(across - 1, (x0 + w - 1) // tw)
        ty0, ty1 = max(0, y0 // th), min((H + th - 1) // th - 1, (y0 + h - 1) // th)
        for ty in range(ty0, ty1 + 1):
            for tx in range(tx0, tx1 + 1):
                k = ty * across + tx
                raw = _get(self.url, ifd["offs"][k], ifd["counts"][k])
                if ifd.get("comp", 1) == 8:
                    raw = zlib.decompress(raw)
                elif ifd.get("comp", 1) != 1:
                    raise ValueError(f"compression {ifd.get('comp')} not supported")
                t = np.frombuffer(raw, np.uint8).reshape(th, tw, spp)[:, :, :3]
                if ifd.get("pred", 1) == 2:
                    t = np.cumsum(t, axis=1, dtype=np.uint8)
                gx, gy = tx * tw, ty * th
                sx0, sy0 = max(x0, gx), max(y0, gy)
                sx1, sy1 = min(x0 + w, gx + tw), min(y0 + h, gy + th)
                if sx1 > sx0 and sy1 > sy0:
                    out[sy0 - y0 : sy1 - y0, sx0 - x0 : sx1 - x0] = t[sy0 - gy : sy1 - gy, sx0 - gx : sx1 - gx]
        return out
