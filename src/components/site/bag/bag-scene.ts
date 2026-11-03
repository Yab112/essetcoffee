import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// The "What's in the bag" 3D scene. Loaded only by bag-stage.tsx, through a
// dynamic import, once the section nears the viewport: `three` never reaches
// the rest of the site's JavaScript.
//
// One scene, two products. The scroll position arrives as a continuous state
// `s` from 0 to 3 (integers are the four steps; fractions are the moves in
// between), so everything here is a pure function of (s, time).
//
//   green:   0 sack turns · 1 the jute peels down to the GrainPro liner, packed with beans
//            · 2 the liner's neck opens and beans pour out to a pile · 3 back together
//   roasted: 0 pouch turns · 1 the tear strip comes off and the mouth opens on the beans
//            · 2 beans rise out and circle the pouch · 3 back together
//
// The export sack is Poly Haven's "Cement Bag" mesh (CC0, PierreB3D) re-skinned
// in jute (Poly Haven "Hessian 230", CC0) with the Eset mark stencilled on.
// The pouch, the GrainPro liner and the beans are built here.

export type BagKind = "green" | "roasted";
export type Anchor = { id: string; x: number; y: number; on: boolean };

export type BagSceneOptions = {
  canvas: HTMLCanvasElement;
  lite: boolean;
  /** Owner-supplied label artwork (media slots); empty = generated label. */
  labelFront?: string;
  labelBack?: string;
  fonts: { display: string; sans: string; ethiopic: string };
};

export type BagScene = {
  setKind(kind: BagKind): void;
  /** `compact`: phone layout (callouts listed under the stage), so the object may fill the width. */
  resize(w: number, h: number, dpr: number, layout?: { compact: boolean; fillW: number }): void;
  /** Advance to state `s` (0..3) at time `t` (seconds) and draw. */
  render(s: number, t: number): void;
  /** Screen positions (CSS px) of the callout anchors for the visible product. */
  anchors(): Anchor[];
  /** Screen rectangle (CSS px) the object covers now: callouts stay outside it. */
  bounds(): { x0: number; x1: number; y0: number; y1: number };
  /** Transparent PNG of a step, for the static fallback stills. */
  still(kind: BagKind, s: number, w: number, h: number): string;
  dispose(): void;
};

const SS = THREE.MathUtils.smoothstep;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => SS(clamp01(v), 0, 1);
const lerp = THREE.MathUtils.lerp;

// Deterministic randomness, so stills and live frames match.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function canvas2d(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
}

/** A white-on-transparent PNG redrawn in one ink colour. */
function tint(img: HTMLImageElement, color: string) {
  const [c, x] = canvas2d(img.naturalWidth, img.naturalHeight);
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---------------------------------------------------------------- beans

/**
 * A coffee bean: an oval, domed on one side and nearly flat on the other, with
 * an S-shaped slit down the flat face (slightly paler: the silverskin). Long axis = y.
 */
function beanGeometry(lite: boolean, crease: THREE.Color, body: THREE.Color) {
  const g = new THREE.SphereGeometry(1, lite ? 22 : 40, lite ? 16 : 30);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const shade = new THREE.Color(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    // a little egg-shaped: one end fuller than the other
    let X = x * 0.66 * (1 - 0.12 * y * y) * (1 + 0.05 * y);
    let Z = z * 0.52 * (1 - 0.08 * y * y);
    let w = 0;
    let rim = 0;
    if (z < 0) {
      // flat face, rounded at the rim
      Z = -Math.pow(-z, 1.8) * 0.2;
      const cx = x - 0.12 * Math.sin(y * 2.8);
      w = Math.exp(-(cx * cx) / 0.004) * (1 - Math.pow(Math.abs(y), 4));
      Z += 0.34 * w; // the slit cuts deep into the bean
      X += 0.05 * Math.sign(cx) * w; // its lips part a little
      rim = Math.exp(-(cx * cx) / 0.02) * (1 - w) * (1 - Math.pow(Math.abs(y), 4));
    }
    p.setXYZ(i, X, y, Z);
    // silverskin in the slit, a darker lip around it
    c.copy(body).lerp(shade, rim * 0.28).lerp(crease, Math.min(1, w * 1.3));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

type Beans = {
  mesh: THREE.InstancedMesh;
  count: number;
  from: Float32Array; // packed position
  to: Float32Array; // floating position
  rot: Float32Array; // base euler
  spin: Float32Array; // tumble axis speed
  delay: Float32Array;
  size: Float32Array;
  shape: Float32Array; // per-bean width / thickness, so no two are alike
  via: Float32Array; // control point of the path out (through the bag's mouth)
  cur: Float32Array; // current position (for anchors)
};

function makeBeans(count: number, geo: THREE.BufferGeometry, mat: THREE.Material, dynamic = true): Beans {
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  if (dynamic) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return {
    mesh,
    count,
    from: new Float32Array(count * 3),
    to: new Float32Array(count * 3),
    rot: new Float32Array(count * 3),
    spin: new Float32Array(count * 3),
    delay: new Float32Array(count),
    size: new Float32Array(count),
    shape: new Float32Array(count * 2).fill(1),
    via: new Float32Array(count * 3),
    cur: new Float32Array(count * 3),
  };
}

/**
 * Packs beans on the inside of a surface (area-weighted points on its triangles,
 * pushed in along the normal): from outside it reads as a bag full of coffee.
 */
function packOnSurface(
  b: Beans,
  geo: THREE.BufferGeometry,
  r: () => number,
  depth: number,
  keep: (x: number, y: number, z: number) => boolean,
  size: number,
  color: (c: THREE.Color) => void,
) {
  const P = geo.attributes.position;
  const tris = P.count / 3;
  const area = new Float32Array(tris);
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const C = new THREE.Vector3();
  let total = 0;
  for (let t = 0; t < tris; t++) {
    A.fromBufferAttribute(P, t * 3);
    B.fromBufferAttribute(P, t * 3 + 1);
    C.fromBufferAttribute(P, t * 3 + 2);
    total += B.sub(A).cross(C.sub(A)).length() / 2;
    area[t] = total;
  }
  const n = new THREE.Vector3();
  const c = new THREE.Color();
  let i = 0;
  for (let tries = 0; i < b.count && tries < b.count * 20; tries++) {
    const pick = r() * total;
    let lo = 0;
    let hi = tris - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (area[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    A.fromBufferAttribute(P, lo * 3);
    B.fromBufferAttribute(P, lo * 3 + 1);
    C.fromBufferAttribute(P, lo * 3 + 2);
    let u = r();
    let v = r();
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    n.copy(B).sub(A).cross(C.clone().sub(A)).normalize();
    const x = A.x + (B.x - A.x) * u + (C.x - A.x) * v - n.x * depth;
    const y = A.y + (B.y - A.y) * u + (C.y - A.y) * v - n.y * depth;
    const z = A.z + (B.z - A.z) * u + (C.z - A.z) * v - n.z * depth;
    if (!keep(x, y, z)) continue;
    _o.position.set(x, y, z);
    _o.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28);
    _o.scale.set(size * (0.88 + r() * 0.24), size * (0.9 + r() * 0.2), size * (0.88 + r() * 0.24));
    _o.updateMatrix();
    b.mesh.setMatrixAt(i, _o.matrix);
    color(c);
    b.mesh.setColorAt(i, c);
    i++;
  }
  b.mesh.count = i;
}

/** Crinkled-film normal map (the GrainPro liner): random creases, blurred, turned into normals. */
function crinkleNormal(size: number) {
  const [c, x] = canvas2d(size, size);
  x.fillStyle = "#808080";
  x.fillRect(0, 0, size, size);
  const r = rng(5);
  x.lineCap = "round";
  for (let i = 0; i < size * 0.9; i++) {
    const x0 = r() * size;
    const y0 = r() * size;
    const a = r() * Math.PI;
    const len = (0.04 + r() * 0.22) * size;
    x.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.1 + r() * 0.25})` : `rgba(0,0,0,${0.1 + r() * 0.25})`;
    x.lineWidth = 0.6 + r() * 2.2;
    x.beginPath();
    x.moveTo(x0, y0);
    // creases kink once or twice
    let px = x0;
    let py = y0;
    let ang = a;
    for (let k = 0; k < 3; k++) {
      ang += (r() - 0.5) * 0.9;
      px += (Math.cos(ang) * len) / 3;
      py += (Math.sin(ang) * len) / 3;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  // soften, then derive normals from the height field (wrapping, so it tiles)
  const bx = canvas2d(size, size)[1];
  bx.filter = "blur(1.4px)";
  for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) bx.drawImage(c, ox, oy);
  const h = bx.getImageData(0, 0, size, size).data;
  const out = x.createImageData(size, size);
  const H = (i: number, j: number) => h[(((j + size) % size) * size + ((i + size) % size)) * 4] / 255;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const dx = (H(i + 1, j) - H(i - 1, j)) * 3.2;
      const dy = (H(i, j + 1) - H(i, j - 1)) * 3.2;
      const l = Math.hypot(dx, dy, 1);
      const o = (j * size + i) * 4;
      out.data[o] = (-dx / l + 1) * 127.5;
      out.data[o + 1] = (-dy / l + 1) * 127.5;
      out.data[o + 2] = (1 / l + 1) * 127.5;
      out.data[o + 3] = 255;
    }
  x.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Cuts a material away above a frayed line at local height `cut.value`: the
 * jute peels down off the liner. Fibres along the torn edge catch the light.
 */
function cutAway(mat: THREE.Material, cut: { value: number }) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uCut = cut;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCutP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCutP = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uCut;
varying vec3 vCutP;
float cutHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
float cutFray = 0.016 * sin(vCutP.x * 38.0 + vCutP.z * 17.0) + 0.009 * sin(vCutP.z * 95.0 - vCutP.x * 51.0)
  + 0.022 * (cutHash(floor(vCutP.xz * vec2(240.0, 240.0) + floor(vCutP.y * 60.0))) - 0.5);
float cutOver = vCutP.y - (uCut + cutFray);
if (cutOver > 0.0) discard;`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
diffuseColor.rgb *= 1.0 + 0.45 * smoothstep(-0.025, 0.0, cutOver);`,
      );
  };
  mat.customProgramCacheKey = () => "eset-cut";
}

const _o = new THREE.Object3D();
const _tmpC = new THREE.Color();
/** Green coffee: grey-green to blue-green. */
const GREENS = [0x8a9a6b, 0x9aa67c, 0xa8b48a, 0x8c9c80, 0x93a38d, 0x7f9163];
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

// ---------------------------------------------------------------- textures

/** Contact shadow: a soft radial blot under the product. */
function shadowTexture() {
  const [c, x] = canvas2d(256, 256);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,0.85)");
  g.addColorStop(0.35, "rgba(0,0,0,0.45)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * The sack's colour and normal maps, painted in the original model's UV
 * layout: jute weave everywhere, the Eset mark stencilled on front and back,
 * and the weave's normal blended over the bag's own folds and seams.
 */
async function sackTextures(size: number, fonts: BagSceneOptions["fonts"], maxAniso: number) {
  const [jute, juteN, bagN, mark] = await Promise.all([
    loadImage("/3d/jute-color.webp"),
    loadImage("/3d/jute-normal.webp"),
    loadImage("/3d/sack-normal.webp"),
    loadImage("/brand/eset-mark.png"),
  ]);
  const k = size / 1024;
  const tile = 150 * k;

  // Colour: tiled hessian, warmed a touch towards fresh jute.
  const [cc, cx] = canvas2d(size, size);
  for (let y = 0; y < size; y += tile) for (let x = 0; x < size; x += tile) cx.drawImage(jute, x, y, tile, tile);
  cx.globalCompositeOperation = "soft-light";
  cx.globalAlpha = 0.35;
  cx.fillStyle = "#b8925e";
  cx.fillRect(0, 0, size, size);
  cx.globalAlpha = 1;
  cx.globalCompositeOperation = "source-over";
  const [pc, px] = canvas2d(size / 2, size / 2); // plain jute (no print) for the inside faces
  px.drawImage(cc, 0, 0, size / 2, size / 2);

  // Stencil, drawn upright in its own canvas, then rotated onto each panel.
  const ink = "#2a1d12";
  const stencil = (w: number, h: number, back: boolean) => {
    const [sc, sx] = canvas2d(Math.round(w), Math.round(h));
    sx.fillStyle = ink;
    sx.strokeStyle = ink;
    sx.textAlign = "center";
    sx.textBaseline = "alphabetic";
    const m = tint(mark, ink);
    const mh = h * (back ? 0.3 : 0.34);
    const mw = (mh * mark.naturalWidth) / mark.naturalHeight;
    sx.drawImage(m, (w - mw) / 2, h * 0.08, mw, mh);
    const big = w * 0.115;
    sx.font = `700 ${big}px ${fonts.sans}`;
    sx.letterSpacing = `${big * 0.06}px`;
    sx.fillText("ESET COFFEE", w / 2, h * (back ? 0.56 : 0.6));
    sx.lineWidth = Math.max(2, h * 0.006);
    sx.beginPath();
    sx.moveTo(w * 0.16, h * 0.655);
    sx.lineTo(w * 0.84, h * 0.655);
    sx.stroke();
    const mid = w * 0.075;
    sx.font = `600 ${mid}px ${fonts.sans}`;
    sx.letterSpacing = `${mid * 0.22}px`;
    sx.fillText(back ? "PRODUCT OF ETHIOPIA" : "ETHIOPIA", w / 2, h * 0.75);
    if (!back) {
      sx.font = `700 ${w * 0.11}px ${fonts.sans}`;
      sx.letterSpacing = "0px";
      sx.fillText("60 KG", w / 2, h * 0.89);
    }
    // Distress: the ink soaks unevenly into the weave.
    sx.globalCompositeOperation = "destination-out";
    const r = rng(back ? 7 : 3);
    for (let i = 0; i < 2600 * k; i++) {
      sx.globalAlpha = 0.15 + r() * 0.5;
      sx.fillRect(r() * w, r() * h, 1 + r() * 5 * k, 1 + r() * 2 * k);
    }
    sx.globalAlpha = 1;
    return sc;
  };
  // Panel rectangles in the source UV image (1024 px), and the turn that makes "up" upright there.
  const panels = [
    { cx: 310, cy: 798, w: 445, h: 600, rot: -Math.PI / 2, back: false },
    { cx: 342, cy: 350, w: 420, h: 645, rot: Math.PI / 2, back: true },
  ];
  cx.globalCompositeOperation = "multiply";
  cx.globalAlpha = 0.9;
  for (const p of panels) {
    const s = stencil(p.w * k * 0.82, p.h * k * 0.8, p.back);
    cx.save();
    cx.translate(p.cx * k, p.cy * k);
    cx.rotate(p.rot);
    cx.drawImage(s, -s.width / 2, -s.height / 2);
    cx.restore();
  }
  cx.globalAlpha = 1;
  cx.globalCompositeOperation = "source-over";

  // Normal: the bag's folds (UDN blend) with the weave on top.
  const [nc, nx] = canvas2d(size, size);
  nx.drawImage(bagN, 0, 0, size, size);
  const base = nx.getImageData(0, 0, size, size);
  const [wc, wx] = canvas2d(size, size);
  for (let y = 0; y < size; y += tile) for (let x = 0; x < size; x += tile) wx.drawImage(juteN, x, y, tile, tile);
  const weave = wx.getImageData(0, 0, size, size).data;
  const d = base.data;
  for (let i = 0; i < d.length; i += 4) {
    const bx = d[i] / 127.5 - 1;
    const by = d[i + 1] / 127.5 - 1;
    const bz = d[i + 2] / 127.5 - 1;
    const wx_ = (weave[i] / 127.5 - 1) * 1.1;
    const wy_ = (weave[i + 1] / 127.5 - 1) * 1.1;
    let x = bx + wx_;
    let y = by + wy_;
    let z = bz;
    const l = Math.hypot(x, y, z) || 1;
    x /= l;
    y /= l;
    z /= l;
    d[i] = (x + 1) * 127.5;
    d[i + 1] = (y + 1) * 127.5;
    d[i + 2] = (z + 1) * 127.5;
  }
  nx.putImageData(base, 0, 0);
  void wc;

  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  const plain = new THREE.CanvasTexture(pc);
  plain.colorSpace = THREE.SRGBColorSpace;
  plain.flipY = false;
  const normal = new THREE.CanvasTexture(nc);
  for (const t of [map, normal]) {
    t.flipY = false; // glTF UV convention
    t.anisotropy = maxAniso;
  }
  return { map, normal, plain };
}

/** The retail pouch label, drawn like the real Eset Coffee pouch (green panel, charcoal pinstripe, gold). */
async function pouchLabel(side: "front" | "back", fonts: BagSceneOptions["fonts"], lite: boolean) {
  const W = lite ? 640 : 1024;
  const H = Math.round(W * 1.36);
  const u = W / 1024;
  const mark = await loadImage("/brand/eset-mark.png");
  const [c, x] = canvas2d(W, H);
  const [mc, mx] = canvas2d(W, H); // metalness mask: gold foil = white

  // Charcoal with fine diagonal pinstripes.
  x.fillStyle = "#1b1c1b";
  x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(255,255,255,0.045)";
  x.lineWidth = 3 * u;
  for (let i = -H; i < W + H; i += 16 * u) {
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i + H, H);
    x.stroke();
  }
  mx.fillStyle = "#000";
  mx.fillRect(0, 0, W, H);

  const gold = "#c9a24e";
  const goldBoth = (fn: (ctx: CanvasRenderingContext2D, color: string) => void) => {
    fn(x, gold);
    fn(mx, "#fff");
  };

  // Heat-seal band at the top.
  x.fillStyle = "rgba(255,255,255,0.05)";
  x.fillRect(0, 0, W, 64 * u);
  x.strokeStyle = "rgba(0,0,0,0.35)";
  x.lineWidth = 2 * u;
  for (let y = 10 * u; y < 60 * u; y += 7 * u) {
    x.beginPath();
    x.moveTo(0, y);
    x.lineTo(W, y);
    x.stroke();
  }

  const greenTop = side === "front" ? 96 * u : 300 * u;
  const greenBottom = side === "front" ? 830 * u : 760 * u;
  const panel = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    if (side === "front") {
      ctx.moveTo(0, greenTop);
      ctx.lineTo(W, greenTop);
      ctx.lineTo(W, greenBottom - 150 * u);
      ctx.lineTo(W - 110 * u, greenBottom - 40 * u);
      ctx.lineTo(W - 110 * u, greenBottom);
      ctx.lineTo(0, greenBottom);
    } else {
      ctx.rect(120 * u, greenTop, W - 240 * u, greenBottom - greenTop);
    }
    ctx.closePath();
  };
  const g = x.createLinearGradient(0, greenTop, W, greenBottom);
  g.addColorStop(0, "#0f7350");
  g.addColorStop(1, "#0a5a3f");
  x.fillStyle = g;
  panel(x);
  x.fill();
  goldBoth((ctx, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 7 * u;
    panel(ctx);
    ctx.stroke();
  });

  const cream = "#f4ecdb";
  x.textAlign = "center";
  mx.textAlign = "center";
  if (side === "front") {
    const mh = 250 * u;
    const mw = (mh * mark.naturalWidth) / mark.naturalHeight;
    x.drawImage(tint(mark, cream), (W - mw) / 2, 150 * u, mw, mh);
    x.fillStyle = cream;
    x.font = `400 ${132 * u}px ${fonts.display}`;
    x.fillText("Eset Coffee", W / 2, 540 * u);
    goldBoth((ctx, col) => {
      ctx.fillStyle = col;
      ctx.font = `700 ${62 * u}px ${fonts.ethiopic}`;
      ctx.fillText("እሴት ቡና", W / 2, 636 * u);
      ctx.fillRect(W / 2 - 300 * u, 614 * u, 120 * u, 4 * u);
      ctx.fillRect(W / 2 + 180 * u, 614 * u, 120 * u, 4 * u);
      ctx.font = `italic 300 ${64 * u}px ${fonts.display}`;
      ctx.fillText("Proudly Ethiopian", W / 2, 750 * u);
    });
  } else {
    const mh = 150 * u;
    const mw = (mh * mark.naturalWidth) / mark.naturalHeight;
    x.drawImage(tint(mark, cream), (W - mw) / 2, 350 * u, mw, mh);
    x.fillStyle = cream;
    x.font = `400 ${84 * u}px ${fonts.display}`;
    x.fillText("Eset Coffee", W / 2, 600 * u);
    goldBoth((ctx, col) => {
      ctx.fillStyle = col;
      ctx.font = `700 ${46 * u}px ${fonts.ethiopic}`;
      ctx.fillText("እሴት ቡና", W / 2, 680 * u);
    });
    x.fillStyle = "rgba(244,236,219,0.75)";
    x.font = `500 ${30 * u}px ${fonts.sans}`;
    x.fillText("ADDIS ABABA · ETHIOPIA", W / 2, 900 * u);
  }

  // Gold bean outlines along the bottom.
  goldBoth((ctx, col) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 4 * u;
    const r = rng(side === "front" ? 11 : 12);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 9; i++) {
        const bx = (i + 0.5 + (row % 2) * 0.5) * (W / 9);
        const by = H - (90 + row * 95) * u;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate((r() - 0.5) * 1.6);
        ctx.beginPath();
        ctx.ellipse(0, 0, 28 * u, 40 * u, 0, 0, Math.PI * 2);
        ctx.moveTo(0, -38 * u);
        ctx.bezierCurveTo(-12 * u, -12 * u, 12 * u, 12 * u, 0, 38 * u);
        ctx.stroke();
        ctx.restore();
      }
  });

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const metal = new THREE.CanvasTexture(mc);
  return { map, metal };
}

// ---------------------------------------------------------------- pouch geometry

const POUCH_H = 1.36;
const POUCH_W = 0.5;
/** Where the tear notch sits (share of the pouch height): the strip above it comes off. */
const TEAR = 0.915;

/** Points of one half of a stand-up pouch (front or back) between heights v0..v1; `open` = mouth torn open. */
function pouchPoints(front: boolean, N: number, M: number, v0: number, v1: number, open: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  for (let j = 0; j <= M; j++) {
    const v = v0 + ((v1 - v0) * j) / M;
    // depth: full gusset at the bottom, pinched flat at the heat seal
    const fill = Math.pow(1 - SS(v, 0.05, 0.93), 0.75);
    let D = 0.012 + 0.27 * fill * (1 + 0.12 * Math.sin(v * Math.PI));
    // torn open: the top springs apart into a rounded mouth
    const m = SS(v, 0.5, TEAR) * open;
    D += 0.2 * m;
    const widthK = (1 - 0.035 * Math.pow(1 - v, 6)) * (1 - 0.1 * m);
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI; // 0..π across one half
      const c = Math.cos(a);
      const s = Math.sin(a);
      const x = POUCH_W * widthK * c;
      const z = D * Math.pow(s, lerp(0.55, 0.85, m)) * (front ? 1 : -1);
      // the open lips curl down a touch at the corners
      const y = v * POUCH_H - POUCH_H / 2 + 0.03 * Math.pow(1 - v, 8) * s - 0.035 * m * (1 - s);
      pos.push(front ? x : -x, y, z);
      uv.push((1 + c) / 2, v);
    }
  }
  return { pos, uv };
}

function gridIndex(N: number, M: number) {
  const idx: number[] = [];
  for (let j = 0; j < M; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + N + 1;
      // the back half is the front turned 180° about y: same winding
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return idx;
}

/** One half of the pouch body (below the tear), with a morph target for the torn-open mouth. */
function pouchHalf(front: boolean, lite: boolean) {
  const N = lite ? 36 : 64;
  const M = lite ? 40 : 72;
  const shut = pouchPoints(front, N, M, 0, TEAR, 0);
  const opened = pouchPoints(front, N, M, 0, TEAR, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(shut.pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(shut.uv, 2));
  g.setIndex(gridIndex(N, M));
  g.computeVertexNormals();
  const og = new THREE.BufferGeometry();
  og.setAttribute("position", new THREE.Float32BufferAttribute(opened.pos, 3));
  og.setIndex(gridIndex(N, M));
  og.computeVertexNormals();
  g.morphAttributes.position = [og.attributes.position];
  g.morphAttributes.normal = [og.attributes.normal];
  og.dispose();
  return g;
}

/** The tear strip above the notch (both halves), centred on its own origin so it can tumble. */
function pouchStrip(front: boolean, lite: boolean) {
  const N = lite ? 24 : 40;
  const M = 4;
  const p = pouchPoints(front, N, M, TEAR, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p.pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(p.uv, 2));
  g.setIndex(gridIndex(N, M));
  g.translate(0, -((TEAR + 1) / 2) * POUCH_H + POUCH_H / 2, 0);
  g.computeVertexNormals();
  return g;
}

/** Surface depth of the closed pouch at height share v (for placing the valve). */
function pouchDepth(v: number) {
  const fill = Math.pow(1 - SS(v, 0.05, 0.93), 0.75);
  return 0.012 + 0.27 * fill * (1 + 0.12 * Math.sin(v * Math.PI));
}

// ---------------------------------------------------------------- scene

export async function createBagScene(opts: BagSceneOptions): Promise<BagScene> {
  const { canvas, lite, fonts } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  room.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose?.();
  });
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);

  // Studio light: warm key, cool fill, a gold rim from behind.
  const key = new THREE.DirectionalLight(0xfff0dc, 2.6);
  key.position.set(2.6, 3.2, 3.4);
  const fill = new THREE.DirectionalLight(0xd8e8ff, 0.5);
  fill.position.set(-3, 1, 2);
  const rim = new THREE.DirectionalLight(0xffd59a, 2.4);
  rim.position.set(-2.2, 2.4, -3.2);
  const rim2 = new THREE.DirectionalLight(0xffe2b8, 1.2);
  rim2.position.set(2.8, 0.6, -2.4);
  scene.add(key, fill, rim, rim2, new THREE.HemisphereLight(0xe6efe9, 0x14261e, 0.35));

  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.6, toneMapped: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  scene.add(shadow);

  const disposables: { dispose(): void }[] = [env, shadowMat, shadowMat.map!, shadow.geometry];

  // ------------------------------------------------ green: sack, liner, beans
  const green = new THREE.Group();
  const gltf = await new GLTFLoader().loadAsync("/3d/sack.glb");
  let sackGeo: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !sackGeo) sackGeo = (o as THREE.Mesh).geometry as THREE.BufferGeometry;
  });
  const sg = (sackGeo as unknown as THREE.BufferGeometry).toNonIndexed();
  sg.rotateX(-Math.PI / 2); // the model lies flat; stand it up
  sg.rotateY(Math.PI); // printed front towards the camera
  sg.center();
  sg.scale(2, 2, 2);
  sg.computeBoundingBox();
  const sackBox = sg.boundingBox!.clone();
  const floorY = sackBox.min.y;

  const sackH = sackBox.max.y - sackBox.min.y;
  const sackTop = sackBox.max.y;

  const sackTex = await sackTextures(lite ? 1024 : 2048, fonts, maxAniso);
  const sackMat = lite
    ? new THREE.MeshStandardMaterial({ map: sackTex.map, normalMap: sackTex.normal, roughness: 0.92 })
    : new THREE.MeshPhysicalMaterial({
        map: sackTex.map,
        normalMap: sackTex.normal,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughness: 0.9,
        sheen: 0.6,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(0xe8c48c),
      });
  // The inside of the jute: the same weave, in shade, the print barely showing through.
  const sackInMat = new THREE.MeshStandardMaterial({ map: sackTex.plain, normalMap: sackTex.normal, color: 0x6e5a3f, roughness: 1, side: THREE.BackSide });
  // The jute peels down from the top (a frayed cut line) to show the liner.
  const cut = { value: sackTop + 0.2 };
  cutAway(sackMat, cut);
  cutAway(sackInMat, cut);
  const sack = new THREE.Group();
  sack.add(new THREE.Mesh(sg, sackMat), new THREE.Mesh(sg, sackInMat));
  green.add(sack);
  disposables.push(sg, sackMat, sackInMat, sackTex.map, sackTex.normal, sackTex.plain);

  // GrainPro liner: a pillow just inside the jute, milky crinkled film, the top
  // gathered into a twisted neck and closed with a cable tie.
  const liner = new THREE.Group();
  const linerBodyGeo = sg.clone();
  linerBodyGeo.scale(0.94, 0.965, 0.9);
  linerBodyGeo.translate(0, -0.02, 0);
  linerBodyGeo.computeBoundingBox();
  const linerTop = linerBodyGeo.boundingBox!.max.y;
  const crinkle = crinkleNormal(lite ? 256 : 512);
  crinkle.repeat.set(3, 3);
  const filmOpts = {
    color: 0xf4f8f4,
    roughness: 0.28,
    metalness: 0,
    transparent: true,
    opacity: 0.32,
    normalMap: crinkle,
    normalScale: new THREE.Vector2(0.9, 0.9),
    depthWrite: false,
  };
  const linerMat = lite
    ? new THREE.MeshStandardMaterial({ ...filmOpts, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ ...filmOpts, clearcoat: 0.8, clearcoatRoughness: 0.2, sheen: 0.3, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide });
  const linerBody = new THREE.Mesh(linerBodyGeo, linerMat);
  linerBody.renderOrder = 2;
  // the gathered neck: pleats run up into a twist
  const neckGeo = (() => {
    const pts = [
      [0.2, 0],
      [0.16, 0.04],
      [0.11, 0.09],
      [0.07, 0.15],
      [0.05, 0.22],
      [0.052, 0.29],
      [0.085, 0.34],
      [0.11, 0.37],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, lite ? 40 : 72);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      // pleats, twisting as they rise
      const pleat = 1 + 0.16 * Math.sin(a * 11 + y * 22) * SS(y, 0.0, 0.12);
      p.setXYZ(i, x * pleat * 1.15, y, z * pleat * 0.55);
    }
    g.computeVertexNormals();
    return g;
  })();
  const neck = new THREE.Mesh(neckGeo, linerMat);
  neck.renderOrder = 2;
  neck.position.y = linerTop - 0.06;
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.5 });
  const tie = new THREE.Group();
  const tieBand = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 8, 32), tieMat);
  tieBand.rotation.x = Math.PI / 2;
  tieBand.scale.set(1.1, 0.6, 1);
  const tieHead = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.026, 0.022), tieMat);
  tieHead.position.set(0.064, 0, 0);
  const tieTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 0.014), tieMat);
  tieTail.position.set(0.12, -0.004, 0.006);
  tieTail.rotation.z = -0.25;
  tie.add(tieBand, tieHead, tieTail);
  tie.position.y = 0.22;
  neck.add(tie);
  liner.add(linerBody, neck);
  green.add(liner);
  disposables.push(linerBodyGeo, linerMat, crinkle, neckGeo, tieMat, tieBand.geometry, tieHead.geometry, tieTail.geometry);

  // Green beans: grey-green to blue-green, a little variation per bean.
  const greenColor = (r: () => number) => (c: THREE.Color) =>
    c
      .set(GREENS[Math.floor(r() * GREENS.length)])
      .lerp(_tmpC.set(GREENS[Math.floor(r() * GREENS.length)]), r())
      .multiplyScalar(0.55 + r() * 0.2);
  const gBeanGeo = beanGeometry(lite, new THREE.Color(1.3, 1.28, 1.12), new THREE.Color(1, 1, 1));
  const gBeanMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, envMapIntensity: 0.6 });
  // packed: the coffee seen through the film, filling the liner
  const gPacked = makeBeans(lite ? 700 : 2200, gBeanGeo, gBeanMat, false);
  {
    const r = rng(17);
    packOnSurface(gPacked, linerBodyGeo, r, 0.03, (_x, y) => y < linerTop - 0.07, lite ? 0.04 : 0.032, greenColor(r));
  }
  liner.add(gPacked.mesh);
  // hero beans: they pour out of the neck, arc forward and land in a pile
  const gBeans = makeBeans(lite ? 160 : 320, gBeanGeo, gBeanMat);
  {
    const r = rng(42);
    const c = new THREE.Color();
    const half = linerBodyGeo.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    const mouth = new THREE.Vector3(0, linerTop + 0.3, 0.02);
    const pileAt = new THREE.Vector3(0.95, floorY, 0.62);
    // the arc they follow: up out of the neck, forward and over to the pile
    const arc = new THREE.QuadraticBezierCurve3(mouth.clone(), new THREE.Vector3(0.8, linerTop + 0.55, 0.45), new THREE.Vector3(1.05, floorY + 0.25, 0.62));
    const p = new THREE.Vector3();
    for (let i = 0; i < gBeans.count; i++) {
      gBeans.from.set([(r() - 0.5) * half.x * 1.2, linerTop - 0.08 - r() * 0.12, (r() - 0.5) * half.z * 0.9], i * 3);
      gBeans.via.set([(r() - 0.5) * 0.08, mouth.y + 0.15 + r() * 0.1, (r() - 0.5) * 0.06], i * 3);
      if (r() < 0.62) {
        // in the stream
        const u = Math.pow(r(), 0.85);
        arc.getPoint(u, p);
        const spread = 0.05 + 0.13 * u;
        p.x += (r() - 0.5) * 2 * spread;
        p.y += (r() - 0.5) * 2 * spread * 0.8;
        p.z += (r() - 0.5) * 2 * spread;
      } else {
        // on the pile: a low cone of loose beans
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(r()) * 0.34;
        p.set(pileAt.x + Math.cos(a) * rr, floorY + 0.03 + Math.max(0, 0.2 * (1 - rr / 0.34)) * (0.4 + 0.6 * r()), pileAt.z + Math.sin(a) * rr * 0.75);
      }
      gBeans.to.set([p.x, p.y, p.z], i * 3);
      gBeans.rot.set([r() * 6.28, r() * 6.28, r() * 6.28], i * 3);
      gBeans.spin.set([(r() - 0.5) * 0.8, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8], i * 3);
      gBeans.delay[i] = r();
      gBeans.size[i] = 0.85 + r() * 0.3;
      gBeans.shape.set([0.88 + r() * 0.24, 0.85 + r() * 0.3], i * 2);
      greenColor(r)(c);
      gBeans.mesh.setColorAt(i, c);
    }
  }
  green.add(gBeans.mesh);
  disposables.push(gBeanGeo, gBeanMat);

  // Anchors for the callouts (local points that ride with each part).
  const anchor = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const sz = sackBox.max.z;
  const greenAnchors: Record<string, { obj: THREE.Object3D; step: number }> = {
    bag: { obj: anchor(sack, sackBox.max.x * 0.82, sackBox.max.y * 0.45, sz * 0.7), step: 0 },
    trace: { obj: anchor(sack, -sackBox.max.x * 0.35, sackBox.max.y * 0.05, sz * 0.95), step: 0 },
    liner: { obj: anchor(liner, sackBox.max.x * 0.6, sackBox.max.y * 0.5, sz * 0.62), step: 1 },
    process: { obj: anchor(green, 0, 0, 0), step: 2 },
    grade: { obj: anchor(green, 0, 0, 0), step: 2 },
    ship: { obj: anchor(sack, -sackBox.max.x * 0.7, -sackBox.max.y * 0.55, sz * 0.75), step: 3 },
  };
  // Two beans for the bean callouts: one high in the stream, one on the pile, both towards the camera.
  const pickBean = (score: (x: number, y: number, z: number) => number) => {
    let best = 0;
    let bv = -Infinity;
    for (let i = 0; i < gBeans.count; i++) {
      const v = score(gBeans.to[i * 3], gBeans.to[i * 3 + 1], gBeans.to[i * 3 + 2]);
      if (v > bv) {
        bv = v;
        best = i;
      }
    }
    return best;
  };
  const beanA = pickBean((x, y, z) => y + z * 0.4 - Math.abs(x - 0.55) * 0.9);
  const beanB = pickBean((x, y, z) => x + z * 0.5 - Math.abs(y - (floorY + 0.15)) * 1.2);

  // ------------------------------------------------ roasted: pouch, beans, ground coffee
  const roasted = new THREE.Group();
  const frontLabel = await (opts.labelFront ? loadImage(opts.labelFront).then((img) => ({ map: new THREE.Texture(img), metal: null })) : pouchLabel("front", fonts, lite));
  const backLabel = await (opts.labelBack ? loadImage(opts.labelBack).then((img) => ({ map: new THREE.Texture(img), metal: null })) : pouchLabel("back", fonts, lite));
  for (const l of [frontLabel, backLabel]) {
    l.map.colorSpace = THREE.SRGBColorSpace;
    l.map.anisotropy = maxAniso;
    l.map.needsUpdate = true;
  }
  const printMat = (l: { map: THREE.Texture; metal: THREE.Texture | null }) =>
    new THREE.MeshPhysicalMaterial({
      map: l.map,
      metalnessMap: l.metal ?? undefined,
      metalness: l.metal ? 0.85 : 0,
      roughness: 0.48,
      clearcoat: lite ? 0 : 0.3,
      clearcoatRoughness: 0.35,
      side: THREE.FrontSide,
    });
  const frontMat = printMat(frontLabel);
  const backMat = printMat(backLabel);
  // the inside: foil laminate
  const foilMat = new THREE.MeshStandardMaterial({ color: 0xcfccc6, metalness: 1, roughness: 0.3, side: THREE.BackSide });
  const pfGeo = pouchHalf(true, lite);
  const pbGeo = pouchHalf(false, lite);
  const morphing: THREE.Mesh[] = [];
  const half = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const out = new THREE.Mesh(geo, mat);
    const inn = new THREE.Mesh(geo, foilMat);
    morphing.push(out, inn);
    return [out, inn];
  };
  const pouchFront = new THREE.Group();
  pouchFront.add(...half(pfGeo, frontMat));
  const pouchBack = new THREE.Group();
  pouchBack.add(...half(pbGeo, backMat));
  // bottom gusset
  const gussetGeo = new THREE.CircleGeometry(1, 48);
  gussetGeo.rotateX(Math.PI / 2);
  gussetGeo.scale(0.49, 1, 0.29);
  const gusset = new THREE.Mesh(gussetGeo, new THREE.MeshStandardMaterial({ color: 0x1b1c1b, roughness: 0.5, side: THREE.DoubleSide }));
  gusset.position.y = -POUCH_H / 2;
  pouchBack.add(gusset);
  // the tear strip above the notch: it comes off when the pouch opens
  const sfGeo = pouchStrip(true, lite);
  const sbGeo = pouchStrip(false, lite);
  const strip = new THREE.Group();
  strip.add(new THREE.Mesh(sfGeo, frontMat), new THREE.Mesh(sfGeo, foilMat), new THREE.Mesh(sbGeo, backMat), new THREE.Mesh(sbGeo, foilMat));
  const stripHome = ((TEAR + 1) / 2) * POUCH_H - POUCH_H / 2;
  strip.position.y = stripHome;
  // one-way degassing valve on the back, as on real roasted-coffee pouches
  const valve = new THREE.Group();
  {
    const v = 0.62;
    const x = 0.27;
    const a = Math.acos(x / POUCH_W);
    const s = Math.sin(a);
    const z = -pouchDepth(v) * Math.pow(s, 0.55);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.008, 40), new THREE.MeshStandardMaterial({ color: 0x2a2a28, roughness: 0.35 }));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 32), new THREE.MeshStandardMaterial({ color: 0x3a3a37, roughness: 0.25, metalness: 0.2 }));
    const holes = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.014, 8), new THREE.MeshBasicMaterial({ color: 0x0a0a0a }));
      h.position.set(Math.cos((k / 6) * Math.PI * 2) * 0.013, 0.001, Math.sin((k / 6) * Math.PI * 2) * 0.013);
      holes.add(h);
    }
    valve.add(ring, cap, holes);
    valve.position.set(-x, v * POUCH_H - POUCH_H / 2, z - 0.002);
    // face outwards along the back surface (tilted with the side curve)
    valve.lookAt(new THREE.Vector3(-x - Math.cos(a) * 0.6, valve.position.y, z - s * 1));
    valve.rotateX(Math.PI / 2);
    pouchBack.add(valve);
  }
  roasted.add(pouchFront, pouchBack, strip);
  disposables.push(frontMat, backMat, foilMat, pfGeo, pbGeo, sfGeo, sbGeo, gussetGeo, gusset.material as THREE.Material, frontLabel.map, backLabel.map);
  valve.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) disposables.push(m.geometry, m.material as THREE.Material);
  });
  if (frontLabel.metal) disposables.push(frontLabel.metal);
  if (backLabel.metal) disposables.push(backLabel.metal);

  const roastColor = (r: () => number) => (c: THREE.Color) => c.setHSL(0.06 + (r() - 0.5) * 0.02, 0.5 + r() * 0.15, 0.07 + r() * 0.045);
  const rBeanGeo = beanGeometry(lite, new THREE.Color(0xb98a5a), new THREE.Color(0xffffff));
  const rBeanMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: lite ? 0 : 0.45, clearcoatRoughness: 0.35 });
  // the beans seen in the open mouth: a heaped surface just below the tear line
  const fillY = (TEAR - 0.085) * POUCH_H - POUCH_H / 2;
  const rFill = makeBeans(lite ? 140 : 320, rBeanGeo, rBeanMat, false);
  {
    const r = rng(23);
    const c = new THREE.Color();
    for (let i = 0; i < rFill.count; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r());
      const x = Math.cos(a) * rr * POUCH_W * 0.86;
      const z = Math.sin(a) * rr * 0.16;
      _o.position.set(x, fillY + 0.06 * (1 - rr * rr) - 0.03 * Math.abs(x) + r() * 0.025, z);
      _o.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28);
      _o.scale.set(0.05 * (0.88 + r() * 0.24), 0.05 * (0.9 + r() * 0.2), 0.05 * (0.88 + r() * 0.24));
      _o.updateMatrix();
      rFill.mesh.setMatrixAt(i, _o.matrix);
      roastColor(r)(c);
      rFill.mesh.setColorAt(i, c);
    }
  }
  roasted.add(rFill.mesh);
  // hero beans: they rise out of the mouth and circle the pouch
  const rBeans = makeBeans(lite ? 260 : 560, rBeanGeo, rBeanMat);
  {
    const r = rng(77);
    const c = new THREE.Color();
    for (let i = 0; i < rBeans.count; i++) {
      const a0 = r() * Math.PI * 2;
      const r0 = Math.sqrt(r());
      rBeans.from.set([Math.cos(a0) * r0 * POUCH_W * 0.8, fillY + 0.02, Math.sin(a0) * r0 * 0.15], i * 3);
      rBeans.via.set([(r() - 0.5) * 0.3, POUCH_H / 2 + 0.25 + r() * 0.2, (r() - 0.5) * 0.15], i * 3);
      // a ring around the pouch, tilted a little
      const th = r() * Math.PI * 2;
      const rad = 0.8 + Math.pow(r(), 1.5) * 0.5;
      rBeans.to.set([Math.cos(th) * rad, -0.05 + (r() - 0.5) * 0.7 + Math.sin(th) * 0.18, Math.sin(th) * rad * 0.8], i * 3);
      rBeans.rot.set([r() * 6.28, r() * 6.28, r() * 6.28], i * 3);
      rBeans.spin.set([(r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9], i * 3);
      rBeans.delay[i] = r();
      rBeans.size[i] = 0.85 + r() * 0.3;
      rBeans.shape.set([0.88 + r() * 0.24, 0.85 + r() * 0.3], i * 2);
      roastColor(r)(c);
      rBeans.mesh.setColorAt(i, c);
    }
  }
  roasted.add(rBeans.mesh);
  disposables.push(rBeanGeo, rBeanMat);

  // Ground coffee: a mound of fine grounds beside the pouch, a few whole beans by it.
  const groundCount = lite ? 2200 : 7000;
  const groundGeo = new THREE.IcosahedronGeometry(1, 0);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const ground = new THREE.InstancedMesh(groundGeo, groundMat, groundCount);
  {
    const r = rng(9);
    const c = new THREE.Color();
    const R = 0.3;
    for (let i = 0; i < groundCount; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * R;
      // a cone at the angle of repose, slightly slumped; most grains sit on its surface
      const top = 0.2 * Math.pow(1 - rr / R, 1.1);
      const h = top * (1 - Math.pow(r(), 4) * 0.6);
      _o.position.set(Math.cos(a) * rr, h, Math.sin(a) * rr * 0.8);
      _o.rotation.set(r() * 6, r() * 6, r() * 6);
      _o.scale.setScalar(0.0045 + r() * 0.0055);
      _o.updateMatrix();
      ground.setMatrixAt(i, _o.matrix);
      c.setHSL(0.06 + (r() - 0.5) * 0.02, 0.5 + r() * 0.15, 0.045 + r() * 0.05);
      ground.setColorAt(i, c);
    }
  }
  const groundGroup = new THREE.Group();
  groundGroup.add(ground);
  {
    // a few whole beans resting against the mound
    const loose = makeBeans(5, rBeanGeo, rBeanMat, false);
    const r = rng(31);
    const c = new THREE.Color();
    const spots = [
      [-0.3, 0.025, 0.14],
      [-0.2, 0.025, 0.27],
      [0.33, 0.025, 0.05],
      [0.12, 0.025, 0.3],
      [-0.36, 0.025, -0.05],
    ];
    spots.forEach(([x, y, z], i) => {
      _o.position.set(x, y, z);
      _o.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4);
      _o.scale.setScalar(0.05);
      _o.updateMatrix();
      loose.mesh.setMatrixAt(i, _o.matrix);
      roastColor(r)(c);
      loose.mesh.setColorAt(i, c);
    });
    groundGroup.add(loose.mesh);
  }
  groundGroup.position.set(0.8, -POUCH_H / 2, 0.36);
  roasted.add(groundGroup);
  disposables.push(groundGeo, groundMat);

  const pouchAnchors: Record<string, { obj: THREE.Object3D; step: number }> = {
    made: { obj: anchor(pouchFront, 0.4, 0.2, 0.12), step: 0 },
    same: { obj: anchor(roasted, 0, 0, 0), step: 1 },
    shops: { obj: anchor(roasted, 0, 0, 0), step: 2 },
    proud: { obj: anchor(pouchFront, -0.3, -0.05, 0.16), step: 3 },
  };
  // "The same beans": a bean in the open mouth, at the front
  const sameAt = anchor(roasted, 0.12, fillY + 0.06, 0.12);
  const rBeanA = (() => {
    let best = 0;
    let bv = -Infinity;
    for (let i = 0; i < rBeans.count; i++) {
      const v = -rBeans.to[i * 3] + rBeans.to[i * 3 + 2] - Math.abs(rBeans.to[i * 3 + 1]);
      if (v > bv) {
        bv = v;
        best = i;
      }
    }
    return best;
  })();
  scene.add(green, roasted);
  let kind: BagKind = "green";
  roasted.visible = false;

  // ------------------------------------------------ animation
  const v3 = new THREE.Vector3();
  let W = 1;
  let H = 1;
  let lastS = 0;
  let compact = false;
  let wideFill = 0.42; // share of the stage width the object may use beside the callout columns

  /**
   * Moves the hero beans along their paths: from inside the bag, up through its
   * mouth (`via`), out to where they float. `spill` 0..1, staggered per bean.
   */
  function placeBeans(b: Beans, spill: number, t: number, lift: THREE.Vector3, inScale: number, outScale: number, orbit: number) {
    const m = b.mesh;
    let shown = 0;
    for (let i = 0; i < b.count; i++) {
      const e = ease((spill - b.delay[i] * 0.45) / 0.55);
      const i3 = i * 3;
      let tx = b.to[i3];
      let ty = b.to[i3 + 1];
      let tz = b.to[i3 + 2];
      if (orbit) {
        const a = orbit * t * (0.12 + b.delay[i] * 0.05);
        const c = Math.cos(a);
        const s = Math.sin(a);
        [tx, tz] = [tx * c - tz * s, tx * s + tz * c];
        ty += Math.sin(t * 0.6 + b.delay[i] * 9) * 0.02;
      } else {
        // a slow drift in the stream (beans on the pile stay put)
        const drift = SS(ty - floorY, 0.18, 0.35) * e;
        tx += Math.sin(t * 0.35 + b.delay[i] * 11) * 0.02 * drift;
        ty += Math.cos(t * 0.4 + b.delay[i] * 7) * 0.02 * drift;
      }
      // quadratic Bézier: inside the bag → through the mouth → out
      const fx = b.from[i3] + lift.x;
      const fy = b.from[i3 + 1] + lift.y;
      const fz = b.from[i3 + 2] + lift.z;
      const vx = b.via[i3] + lift.x;
      const vy = b.via[i3 + 1] + lift.y;
      const vz = b.via[i3 + 2] + lift.z;
      const u = 1 - e;
      const x = u * u * fx + 2 * u * e * vx + e * e * tx;
      const y = u * u * fy + 2 * u * e * vy + e * e * ty;
      const z = u * u * fz + 2 * u * e * vz + e * e * tz;
      b.cur[i3] = x;
      b.cur[i3 + 1] = y;
      b.cur[i3 + 2] = z;
      // still inside: hide (the packed beans stand in for them)
      const sc = e < 0.02 ? 0 : lerp(inScale, outScale, e) * b.size[i];
      if (sc) shown++;
      _e.set(b.rot[i3] + b.spin[i3] * t * e, b.rot[i3 + 1] + b.spin[i3 + 1] * t * e, b.rot[i3 + 2] + b.spin[i3 + 2] * t * e);
      _q.setFromEuler(_e);
      _o.position.set(x, y, z);
      _o.quaternion.copy(_q);
      _o.scale.set(sc * b.shape[i * 2], sc, sc * b.shape[i * 2 + 1]);
      _o.updateMatrix();
      m.setMatrixAt(i, _o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.visible = shown > 0;
  }

  const lift = new THREE.Vector3();
  const cutLow = floorY + sackH * 0.36; // how far the jute peels down
  let camLift = 0.09;
  function update(s: number, t: number) {
    lastS = s;
    const a = ease(s); // 0→1: open
    const b = ease(s - 1); // 1→2: spill
    const c = ease(s - 2); // 2→3: back together
    const open = a * (1 - c);
    const spill = b * (1 - c);
    const narrow = compact || W / H < 0.9;

    // the hero turn: idle drift plus a turn tied to scroll
    const turn = -0.55 + Math.sin(t * 0.25) * 0.18 + s * 0.42 - c * 0.9;
    if (kind === "green") {
      green.rotation.y = turn * (1 - open * 0.7);
      // the jute peels down from the top; the liner was there all along
      cut.value = lerp(sackTop + 0.2, cutLow, ease(open * 1.15));
      liner.visible = open > 0.01;
      // the neck rises out as the jute clears it, then opens to let the beans out
      const rise = ease((open - 0.15) / 0.55);
      neck.visible = rise > 0.01;
      const loose = ease(spill * 2.2);
      neck.scale.set(1 + 0.2 * loose, Math.max(0.01, rise * (1 - 0.2 * loose)), 1 + 0.35 * loose);
      tie.visible = loose < 0.6;
      tie.position.set(0.05 * loose, 0.22 - 0.1 * loose, 0.1 * loose);
      tie.rotation.z = -1.2 * loose;
      // the liner settles a little as it empties
      liner.scale.set(1 + 0.015 * spill, 1 - 0.04 * spill, 1 + 0.02 * spill);
      lift.set(0, 0, 0);
      placeBeans(gBeans, spill, t, lift, lite ? 0.04 : 0.032, lite ? 0.056 : 0.05, 0);
      shadow.position.set(0.15 * spill, floorY + 0.002, 0.1 * spill);
      shadow.scale.set(1.9 + spill * 1.6, 1.2 + spill * 1.0, 1);
      shadowMat.opacity = 0.62 - spill * 0.15;
      camLift = 0.09 + 0.1 * open;
      (["process", "grade"] as const).forEach((id, k) => {
        const i = (k ? beanB : beanA) * 3;
        greenAnchors[id].obj.position.set(gBeans.cur[i], gBeans.cur[i + 1], gBeans.cur[i + 2]);
      });
    } else {
      roasted.rotation.y = turn * (1 - open * 0.55) + 0.2;
      // the tear strip comes off and flies up and away
      const ks = ease(open * 1.8);
      const fly = ease((open * 1.8 - 0.15) / 0.85);
      strip.visible = fly < 0.98;
      strip.position.set(-0.45 * fly, stripHome + 0.1 * ks + 0.6 * fly, 0.25 * fly);
      strip.rotation.set(-0.6 * fly, 0.8 * fly, 0.5 * fly);
      strip.scale.setScalar(Math.max(0.001, 1 - fly));
      // the mouth springs open once the strip is off
      const mouth = ease((open - 0.25) / 0.6);
      for (const mm of morphing) mm.morphTargetInfluences![0] = mouth;
      rFill.mesh.visible = mouth > 0.01;
      lift.set(0, 0, 0);
      placeBeans(rBeans, spill, t, lift, 0.045, 0.058, 1);
      groundGroup.visible = open > 0.01;
      groundGroup.scale.setScalar(Math.max(0.001, ease(open * 1.4)));
      shadow.position.set(0, -POUCH_H / 2 + 0.002, 0);
      shadow.scale.set(1.7 + open * 0.6 + spill * 1.2, 1.0 + open * 0.3 + spill * 0.8, 1);
      shadowMat.opacity = 0.6 - spill * 0.2;
      // look down into the open pouch
      camLift = 0.09 + 0.42 * mouth * (1 - spill * 0.7);
      const i = rBeanA * 3;
      if (spill > 0.3) pouchAnchors.same.obj.position.set(rBeans.cur[i], rBeans.cur[i + 1], rBeans.cur[i + 2]);
      else pouchAnchors.same.obj.position.copy(sameAt.position);
      pouchAnchors.shops.obj.position.set(rBeans.cur[i], rBeans.cur[i + 1], rBeans.cur[i + 2]);
    }

    frame(t, narrow);
  }

  // ---- framing: fit the camera to what is on screen now (world bounds of the
  // visible parts and beans), leaving side columns free for the callouts.
  const wb = new THREE.Box3();
  const pb = new THREE.Box3();
  const camAt = new THREE.Vector3(0, 0, 0);
  let camDist = 5;
  let lastT = -1;
  let stillMode = false;
  const parts = () =>
    kind === "green"
      ? [sack, liner.visible ? liner : null]
      : [pouchFront, pouchBack, groundGroup.visible ? groundGroup : null];
  function worldBounds() {
    const root = kind === "green" ? green : roasted;
    root.updateMatrixWorld(true);
    wb.makeEmpty();
    for (const part of parts()) if (part) wb.union(pb.setFromObject(part));
    const b = kind === "green" ? gBeans : rBeans;
    if (b.mesh.visible)
      for (let i = 0; i < b.count; i += 3) wb.expandByPoint(v3.set(b.cur[i * 3], b.cur[i * 3 + 1], b.cur[i * 3 + 2]).applyMatrix4(root.matrixWorld));
    return wb;
  }
  function frame(t: number, narrow: boolean) {
    const box = worldBounds();
    const c = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fillH = stillMode ? 0.84 : narrow ? 0.9 : 0.74; // share of the stage height the object may use
    const fillW = stillMode ? 0.84 : narrow ? 0.96 : wideFill; // …and of its width (wide: callout columns either side)
    const d = Math.max(size.y / 2 / (tan * fillH), size.x / 2 / (tan * camera.aspect * fillW)) + size.z / 2;
    const k = lastT < 0 || t - lastT > 0.5 || t < lastT ? 1 : 1 - Math.exp(-(t - lastT) * 5);
    lastT = t;
    camDist += (d - camDist) * k;
    camAt.lerp(c, k);
    camera.position.set(camAt.x, camAt.y + camDist * camLift, camAt.z + camDist);
    camera.lookAt(camAt);
    camera.updateMatrixWorld();
  }

  /** Screen rectangle (CSS px) around the visible object: each part's box and the beans, projected. */
  function screenBounds() {
    const r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    const add = (v: THREE.Vector3) => {
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * W;
      const y = (-v.y * 0.5 + 0.5) * H;
      r.x0 = Math.min(r.x0, x);
      r.x1 = Math.max(r.x1, x);
      r.y0 = Math.min(r.y0, y);
      r.y1 = Math.max(r.y1, y);
    };
    const root = kind === "green" ? green : roasted;
    root.updateMatrixWorld(true);
    for (const part of parts()) {
      if (!part) continue;
      part.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.visible) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const bb = m.geometry.boundingBox!;
        for (let i = 0; i < 8; i++)
          add(v3.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(m.matrixWorld));
      });
    }
    const b = kind === "green" ? gBeans : rBeans;
    if (b.mesh.visible)
      for (let i = 0; i < b.count; i += 2) add(v3.set(b.cur[i * 3], b.cur[i * 3 + 1], b.cur[i * 3 + 2]).applyMatrix4(root.matrixWorld));
    return r;
  }


  function draw() {
    renderer.render(scene, camera);
  }

  const api: BagScene = {
    setKind(k) {
      kind = k;
      green.visible = k === "green";
      roasted.visible = k === "roasted";
    },
    resize(w, h, dpr, layout) {
      if (layout) {
        compact = layout.compact;
        wideFill = layout.fillW;
      }
      W = Math.max(1, w);
      H = Math.max(1, h);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    },
    render(s, t) {
      update(s, t);
      draw();
    },
    bounds: () => screenBounds(),
    anchors() {
      const set = kind === "green" ? greenAnchors : pouchAnchors;
      const out: Anchor[] = [];
      for (const [id, a] of Object.entries(set)) {
        a.obj.getWorldPosition(v3);
        v3.project(camera);
        out.push({ id, x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, on: Math.abs(lastS - a.step) < 0.14 });
      }
      return out;
    },
    still(k, s, w, h) {
      const prev = { W, H, kind, dpr: renderer.getPixelRatio() };
      api.setKind(k);
      api.resize(w, h, 1);
      lastT = -1;
      stillMode = true;
      update(s, 4);
      draw();
      stillMode = false;
      lastT = -1;
      const url = canvas.toDataURL("image/png");
      api.setKind(prev.kind);
      api.resize(prev.W, prev.H, prev.dpr);
      return url;
    },
    dispose() {
      for (const d of disposables) d.dispose();
      for (const b of [gBeans, gPacked, rBeans, rFill]) b.mesh.dispose();
      ground.dispose();
      renderer.dispose();
    },
  };
  return api;
}
