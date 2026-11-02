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
//   green:   0 sack turns · 1 sack parts, liner rises · 2 beans float out · 3 back together
//   roasted: 0 pouch turns · 1 front panel lifts away · 2 beans circle the pouch · 3 back together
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
  const g = new THREE.SphereGeometry(1, lite ? 18 : 30, lite ? 14 : 22);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    let X = x * 0.68 * (1 - 0.1 * y * y);
    let Z = z * 0.5;
    let w = 0;
    if (z < 0) {
      // flat face, gently rounded at the rim
      Z = z * 0.16;
      const cx = x - 0.1 * Math.sin(y * 2.6);
      w = Math.exp(-(cx * cx) / 0.0035) * (1 - Math.pow(Math.abs(y), 3));
      Z += 0.3 * w;
      X += 0.04 * Math.sign(cx) * w; // the lips of the slit part a little
    }
    p.setXYZ(i, X, y, Z);
    c.copy(body).lerp(crease, Math.min(1, w * 1.2));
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
  cur: Float32Array; // current position (for anchors)
};

function makeBeans(count: number, geo: THREE.BufferGeometry, mat: THREE.Material): Beans {
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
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
    cur: new Float32Array(count * 3),
  };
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

/** One half of a stand-up pouch (front or back), with a flat bottom gusset. */
function pouchHalf(front: boolean, lite: boolean) {
  const N = lite ? 36 : 64;
  const M = lite ? 40 : 72;
  const W = 0.5;
  const H = 1.36;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= M; j++) {
    const v = j / M;
    // depth: full gusset at the bottom, pinched flat at the heat seal
    const fill = Math.pow(1 - SS(v, 0.05, 0.93), 0.75);
    const D = 0.012 + 0.27 * fill * (1 + 0.12 * Math.sin(v * Math.PI));
    const widthK = 1 - 0.035 * Math.pow(1 - v, 6);
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI; // 0..π across one half
      const c = Math.cos(a);
      const s = Math.sin(a);
      const x = W * widthK * c;
      const z = D * Math.pow(s, 0.55) * (front ? 1 : -1);
      const y = v * H - H / 2 + 0.03 * Math.pow(1 - v, 8) * s;
      pos.push(front ? x : -x, y, z);
      uv.push((1 + c) / 2, v);
    }
  }
  for (let j = 0; j < M; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + N + 1;
      // the back half is the front turned 180° about y: same winding
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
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

  // Split into front and back shells for the exploded view.
  const halves = (() => {
    const P = sg.attributes.position;
    const N = sg.attributes.normal;
    const U = sg.attributes.uv;
    const parts = [
      { p: [] as number[], n: [] as number[], u: [] as number[] },
      { p: [] as number[], n: [] as number[], u: [] as number[] },
    ];
    for (let t = 0; t < P.count; t += 3) {
      const cz = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3;
      const part = parts[cz >= 0 ? 0 : 1];
      for (let k = 0; k < 3; k++) {
        part.p.push(P.getX(t + k), P.getY(t + k), P.getZ(t + k));
        part.n.push(N.getX(t + k), N.getY(t + k), N.getZ(t + k));
        part.u.push(U.getX(t + k), U.getY(t + k));
      }
    }
    return parts.map((pt) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pt.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(pt.n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(pt.u, 2));
      return g;
    });
  })();

  const sackTex = await sackTextures(lite ? 1024 : 2048, fonts, maxAniso);
  const sackMat = lite
    ? new THREE.MeshStandardMaterial({ map: sackTex.map, normalMap: sackTex.normal, roughness: 0.92, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({
        map: sackTex.map,
        normalMap: sackTex.normal,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughness: 0.9,
        sheen: 0.6,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color(0xe8c48c),
        side: THREE.DoubleSide,
      });
  sackMat.side = THREE.FrontSide;
  // The inside of the jute: the same weave, in shade, the print barely showing through.
  const sackInMat = new THREE.MeshStandardMaterial({ map: sackTex.plain, normalMap: sackTex.normal, color: 0x7a6446, roughness: 1, side: THREE.BackSide });
  const sackFront = new THREE.Group();
  sackFront.add(new THREE.Mesh(halves[0], sackMat), new THREE.Mesh(halves[0], sackInMat));
  const sackBack = new THREE.Group();
  sackBack.add(new THREE.Mesh(halves[1], sackMat), new THREE.Mesh(halves[1], sackInMat));
  green.add(sackFront, sackBack);
  disposables.push(sg, ...halves, sackMat, sackInMat, sackTex.map, sackTex.normal, sackTex.plain);

  // GrainPro liner: the same body a little smaller, in a milky, crinkled film, gathered at the neck.
  const liner = new THREE.Group();
  const linerBodyGeo = sg.clone();
  linerBodyGeo.scale(0.9, 0.95, 0.82);
  const linerNormal = new THREE.TextureLoader().load("/3d/sack-normal.webp");
  linerNormal.flipY = false;
  const linerMat = new THREE.MeshPhysicalMaterial({
    color: 0xe9f1f2,
    roughness: 0.18,
    metalness: 0,
    transparent: true,
    opacity: 0.32,
    clearcoat: lite ? 0 : 1,
    clearcoatRoughness: 0.15,
    normalMap: linerNormal,
    normalScale: new THREE.Vector2(2.2, 2.2),
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const linerBody = new THREE.Mesh(linerBodyGeo, linerMat);
  const neckPts = [
    [0.3, 0],
    [0.22, 0.05],
    [0.09, 0.13],
    [0.045, 0.2],
    [0.05, 0.28],
    [0.075, 0.33],
    [0.0, 0.345],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const neckGeo = new THREE.LatheGeometry(neckPts, 28);
  neckGeo.scale(1.1, 1, 0.45);
  const neck = new THREE.Mesh(neckGeo, linerMat);
  neck.position.y = sackBox.max.y * 0.95 - 0.03;
  const tie = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.012, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.6 }),
  );
  tie.rotation.x = Math.PI / 2;
  tie.position.y = neck.position.y + 0.2;
  liner.add(linerBody, neck, tie);
  green.add(liner);
  disposables.push(linerBodyGeo, linerMat, linerNormal, neckGeo, tie.geometry, tie.material as THREE.Material);

  // Green beans.
  const gBeanGeo = beanGeometry(lite, new THREE.Color(1.25, 1.25, 1.1), new THREE.Color(1, 1, 1));
  const gBeanMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMapIntensity: 0.6 });
  const gBeans = makeBeans(lite ? 420 : 1200, gBeanGeo, gBeanMat);
  {
    const r = rng(42);
    const c = new THREE.Color();
    const half = sackBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    for (let i = 0; i < gBeans.count; i++) {
      gBeans.from.set([(r() - 0.5) * 2 * half.x * 0.78, floorY + 0.12 + r() * half.y * 1.6, (r() - 0.5) * 2 * half.z * 0.6], i * 3);
      // loose cluster in front of and above the opened sack
      const th = r() * Math.PI * 2;
      const ph = Math.acos(2 * r() - 1);
      const rad = Math.pow(r(), 0.55);
      gBeans.to.set(
        [0.15 + Math.sin(ph) * Math.cos(th) * rad * 0.82, 0.32 + Math.cos(ph) * rad * 0.55, 0.6 + Math.sin(ph) * Math.sin(th) * rad * 0.55],
        i * 3,
      );
      gBeans.rot.set([r() * 6.28, r() * 6.28, r() * 6.28], i * 3);
      gBeans.spin.set([(r() - 0.5) * 0.8, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8], i * 3);
      gBeans.delay[i] = r();
      gBeans.size[i] = 0.85 + r() * 0.3;
      // green-grey with a little variation per bean
      c.set(GREENS[Math.floor(r() * GREENS.length)]).lerp(_tmpC.set(GREENS[Math.floor(r() * GREENS.length)]), r()).multiplyScalar(0.55 + r() * 0.2);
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
    bag: { obj: anchor(sackFront, sackBox.max.x * 0.82, sackBox.max.y * 0.45, sz * 0.7), step: 0 },
    trace: { obj: anchor(sackFront, -sackBox.max.x * 0.35, sackBox.max.y * 0.05, sz * 0.95), step: 0 },
    liner: { obj: anchor(liner, sackBox.max.x * 0.62, sackBox.max.y * 0.55, sz * 0.6), step: 1 },
    process: { obj: anchor(green, 0, 0, 0), step: 2 },
    grade: { obj: anchor(green, 0, 0, 0), step: 2 },
    ship: { obj: anchor(sackFront, -sackBox.max.x * 0.7, -sackBox.max.y * 0.55, sz * 0.75), step: 3 },
  };
  // Two beans for the bean callouts: one on top of the cluster, one at its right, both facing the camera.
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
  const beanA = pickBean((x, y, z) => y + z * 0.6 - Math.abs(x - 0.1) * 0.8);
  const beanB = pickBean((x, y, z) => x + z * 0.5 - Math.abs(y - 0.3) * 0.8);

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
  const foilMat = new THREE.MeshStandardMaterial({ color: 0xc9c6c0, metalness: 1, roughness: 0.32, side: THREE.BackSide });
  const pfGeo = pouchHalf(true, lite);
  const pbGeo = pouchHalf(false, lite);
  const pouchFront = new THREE.Group();
  pouchFront.add(new THREE.Mesh(pfGeo, frontMat), new THREE.Mesh(pfGeo, foilMat));
  const pouchBack = new THREE.Group();
  pouchBack.add(new THREE.Mesh(pbGeo, backMat), new THREE.Mesh(pbGeo, foilMat));
  // bottom gusset
  const gussetGeo = new THREE.CircleGeometry(1, 48);
  gussetGeo.rotateX(Math.PI / 2);
  gussetGeo.scale(0.49, 1, 0.29);
  const gusset = new THREE.Mesh(gussetGeo, new THREE.MeshStandardMaterial({ color: 0x1b1c1b, roughness: 0.5, side: THREE.DoubleSide }));
  gusset.position.y = -0.68;
  pouchBack.add(gusset);
  roasted.add(pouchFront, pouchBack);
  disposables.push(frontMat, backMat, foilMat, pfGeo, pbGeo, gussetGeo, gusset.material as THREE.Material, frontLabel.map, backLabel.map);
  if (frontLabel.metal) disposables.push(frontLabel.metal);
  if (backLabel.metal) disposables.push(backLabel.metal);

  const rBeanGeo = beanGeometry(lite, new THREE.Color(0xb98a5a), new THREE.Color(0xffffff));
  const rBeanMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: lite ? 0 : 0.35, clearcoatRoughness: 0.4 });
  const rBeans = makeBeans(lite ? 300 : 800, rBeanGeo, rBeanMat);
  {
    const r = rng(77);
    const c = new THREE.Color();
    for (let i = 0; i < rBeans.count; i++) {
      const v = r();
      rBeans.from.set([(r() - 0.5) * 0.78, -0.62 + v * 0.75, (r() - 0.5) * 0.36 * (1 - v * 0.5)], i * 3);
      // a ring around the pouch
      const th = r() * Math.PI * 2;
      const rad = 0.78 + Math.pow(r(), 1.5) * 0.55;
      rBeans.to.set([Math.cos(th) * rad, -0.15 + (r() - 0.5) * 0.9 + Math.sin(th * 2) * 0.1, Math.sin(th) * rad * 0.8], i * 3);
      rBeans.rot.set([r() * 6.28, r() * 6.28, r() * 6.28], i * 3);
      rBeans.spin.set([(r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9], i * 3);
      rBeans.delay[i] = r();
      rBeans.size[i] = 0.85 + r() * 0.3;
      c.setHSL(0.06 + (r() - 0.5) * 0.02, 0.5 + r() * 0.15, 0.075 + r() * 0.04);
      rBeans.mesh.setColorAt(i, c);
    }
  }
  roasted.add(rBeans.mesh);
  disposables.push(rBeanGeo, rBeanMat);

  // Ground coffee: a small mound of fine particles beside the pouch.
  const groundCount = lite ? 700 : 2200;
  const groundGeo = new THREE.IcosahedronGeometry(1, 0);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.95 });
  const ground = new THREE.InstancedMesh(groundGeo, groundMat, groundCount);
  {
    const r = rng(9);
    for (let i = 0; i < groundCount; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * 0.3;
      const h = Math.max(0, 0.16 * (1 - rr / 0.3) ** 1.4) * r();
      _o.position.set(Math.cos(a) * rr, h, Math.sin(a) * rr * 0.8);
      _o.rotation.set(r() * 6, r() * 6, r() * 6);
      _o.scale.setScalar(0.006 + r() * 0.007);
      _o.updateMatrix();
      ground.setMatrixAt(i, _o.matrix);
    }
  }
  const groundGroup = new THREE.Group();
  groundGroup.add(ground);
  groundGroup.position.set(0.72, -0.68, 0.32);
  roasted.add(groundGroup);
  disposables.push(groundGeo, groundMat);

  const pouchAnchors: Record<string, { obj: THREE.Object3D; step: number }> = {
    made: { obj: anchor(pouchFront, 0.4, 0.2, 0.12), step: 0 },
    same: { obj: anchor(roasted, 0, 0, 0), step: 1 },
    shops: { obj: anchor(roasted, 0, 0, 0), step: 2 },
    proud: { obj: anchor(pouchFront, -0.3, -0.05, 0.16), step: 3 },
  };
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

  function placeBeans(b: Beans, spill: number, t: number, lift: THREE.Vector3, out: number, inScale: number, outScale: number, orbit: number) {
    const m = b.mesh;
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
        // a slow drift in the cloud
        tx += Math.sin(t * 0.35 + b.delay[i] * 11) * 0.025 * e;
        ty += Math.cos(t * 0.4 + b.delay[i] * 7) * 0.025 * e;
      }
      const fx = b.from[i3] + lift.x;
      const fy = b.from[i3 + 1] + lift.y;
      const fz = b.from[i3 + 2] + lift.z;
      const x = lerp(fx, tx, e);
      const y = lerp(fy, ty, e) + Math.sin(Math.PI * e) * 0.25 * out;
      const z = lerp(fz, tz, e);
      b.cur[i3] = x;
      b.cur[i3 + 1] = y;
      b.cur[i3 + 2] = z;
      _e.set(b.rot[i3] + b.spin[i3] * t * e, b.rot[i3 + 1] + b.spin[i3 + 1] * t * e, b.rot[i3 + 2] + b.spin[i3 + 2] * t * e);
      _q.setFromEuler(_e);
      _o.position.set(x, y, z);
      _o.quaternion.copy(_q);
      _o.scale.setScalar(lerp(inScale, outScale, e) * b.size[i]);
      _o.updateMatrix();
      m.setMatrixAt(i, _o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }

  const lift = new THREE.Vector3();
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
      green.rotation.y = turn * (1 - open * 0.75);
      sackFront.position.set(-0.32 * open - 0.38 * spill, -0.05 * open, 0.62 * open + 0.1 * spill);
      sackFront.rotation.set(0.1 * open, -0.38 * open, 0.06 * open);
      sackBack.position.set(0.32 * open + 0.15 * spill, 0, -0.5 * open);
      sackBack.rotation.set(-0.06 * open, 0.3 * open, -0.04 * open);
      liner.visible = open > 0.01;
      liner.position.set(0, 0.5 * open - 0.25 * spill, 0.05 * open);
      liner.scale.set(1, 1 - spill * 0.35, 1);
      linerMat.opacity = 0.32 * (1 - spill * 0.55);
      neck.visible = tie.visible = spill < 0.35;
      lift.set(0, liner.position.y, 0.05 * open);
      gBeans.mesh.visible = open > 0.01;
      placeBeans(gBeans, spill, t, lift, 1, 0.03, lite ? 0.066 : 0.058, 0);
      shadow.position.set(0, floorY + 0.002, 0.05 * open);
      shadow.scale.set(1.9 + open * 1.4, 1.2 + open * 0.9, 1);
      shadowMat.opacity = 0.62 - spill * 0.2;
      (["process", "grade"] as const).forEach((id, k) => {
        const i = (k ? beanB : beanA) * 3;
        greenAnchors[id].obj.position.set(gBeans.cur[i], gBeans.cur[i + 1], gBeans.cur[i + 2]);
      });
    } else {
      roasted.rotation.y = turn * (1 - open * 0.6) + 0.2;
      const fo = open * (1 - spill * 0.5);
      pouchFront.position.set(-0.78 * fo, 0.04 * fo, 0.42 * fo);
      pouchFront.rotation.set(-0.05 * fo, 0.75 * fo, 0.04 * fo);
      rBeans.mesh.visible = open > 0.01;
      lift.set(0, 0, 0);
      placeBeans(rBeans, spill, t, lift, 0.6, 0.045, 0.06, 1);
      groundGroup.visible = open > 0.01;
      groundGroup.scale.setScalar(Math.max(0.001, ease(open * 1.4)));
      shadow.position.set(0, -0.68 + 0.002, 0);
      shadow.scale.set(1.7 + spill * 1.6, 1.0 + spill * 1.0, 1);
      shadowMat.opacity = 0.6 - spill * 0.25;
      const i = rBeanA * 3;
      pouchAnchors.same.obj.position.set(rBeans.cur[i], rBeans.cur[i + 1], rBeans.cur[i + 2]);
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
      ? [sackFront, sackBack, liner.visible ? liner : null]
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
    camera.position.set(camAt.x, camAt.y + camDist * 0.09, camAt.z + camDist);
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
      gBeans.mesh.dispose();
      rBeans.mesh.dispose();
      ground.dispose();
      renderer.dispose();
    },
  };
  return api;
}
