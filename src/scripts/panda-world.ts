// The hero: a blocky voxel scene with your name as flat lettering. A red panda hops
// between wooden pedestals, one per section, each with a floating pixel label.
// Everything is built from boxes in code, so there are no model files.

import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  ShapeGeometry,
  Shape,
  Path,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

export type Sign = { label: string; href: string };

type Options = {
  container: HTMLElement;
  prompt: HTMLElement; // element shown when the panda stands at a sign
  signs: Sign[];
};

const C = {
  fur: 0xe8722f,
  furTop: 0xf08a45,
  furDeep: 0xc4521f,
  cream: 0xfff3e2,
  dark: 0x2a1310,
  eye: 0x140b08,
  tailLight: 0xf4a35e,
  moss: [0x82b85f, 0x6fa651, 0x8ac167],
  rock: [0xf2f6fc, 0xe2e9f2, 0xd3dbe6, 0xeaf0f7, 0xc8d1dd, 0xfafcff], // whites and cool white-greys
  signWood: 0xb8793f,
};

const mats = new Map<number, MeshLambertMaterial>();
function mat(color: number) {
  let m = mats.get(color);
  if (!m) {
    m = new MeshLambertMaterial({ color });
    mats.set(color, m);
  }
  return m;
}

const unitBox = new BoxGeometry(1, 1, 1);

/** A box of size (w, h, d) centred at (x, y, z). */
function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, shadow = true) {
  const m = new Mesh(unitBox, mat(color));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

// Small seeded random so the scenery is the same on every visit.
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/* ---------------- Red panda (voxel) ---------------- */
// Faces +x. Origin is between the feet, on the ground.

function buildPanda() {
  const root = new Group();
  const body = new Group();
  root.add(body);

  // Torso: orange block with a lighter top layer and a dark belly
  body.add(box(1.2, 0.56, 0.74, C.fur, 0, 0.84, 0));
  body.add(box(1.14, 0.08, 0.7, C.furTop, 0, 1.15, 0));
  body.add(box(1.1, 0.14, 0.66, C.dark, 0, 0.53, 0));
  body.add(box(0.22, 0.4, 0.76, C.furDeep, -0.5, 0.82, 0)); // rump shade

  // Head
  const head = new Group();
  head.position.set(0.7, 1.12, 0);
  body.add(head);
  head.add(box(0.62, 0.56, 0.76, C.fur, 0, 0, 0));
  head.add(box(0.58, 0.07, 0.72, C.furTop, -0.01, 0.3, 0));
  // Face (front is +x)
  head.add(box(0.18, 0.2, 0.34, C.cream, 0.36, -0.14, 0)); // muzzle
  head.add(box(0.07, 0.08, 0.14, C.eye, 0.47, -0.08, 0)); // nose
  head.add(box(0.04, 0.05, 0.12, C.dark, 0.45, -0.21, 0)); // mouth
  const eyes: Mesh[] = [];
  for (const s of [-1, 1]) {
    head.add(box(0.06, 0.22, 0.18, C.cream, 0.3, -0.1, 0.27 * s)); // cheek
    head.add(box(0.06, 0.08, 0.14, C.cream, 0.3, 0.17, 0.17 * s)); // brow
    head.add(box(0.05, 0.16, 0.08, C.furDeep, 0.31, -0.07, 0.15 * s)); // tear mark
    const eye = box(0.05, 0.11, 0.09, C.eye, 0.32, 0.05, 0.17 * s, false);
    head.add(eye);
    eyes.push(eye);
    const shine = new Mesh(unitBox, new MeshBasicMaterial({ color: 0xffffff }));
    shine.scale.set(0.02, 0.035, 0.035);
    shine.position.set(0.345, 0.08, 0.19 * s);
    head.add(shine);
    eyes.push(shine);
    // Ears: cream outer block, orange inner
    const ear = new Group();
    ear.position.set(-0.08, 0.36, 0.26 * s);
    ear.add(box(0.12, 0.2, 0.26, C.cream, 0, 0, 0));
    ear.add(box(0.05, 0.12, 0.14, C.furDeep, 0.05, -0.02, 0));
    ear.add(box(0.1, 0.07, 0.14, C.cream, 0, 0.12, 0.03 * s));
    head.add(ear);
  }

  // Legs pivot at the shoulder/hip
  const legs: Group[] = [];
  for (const [x, z] of [
    [0.38, 0.2],
    [0.38, -0.2],
    [-0.38, 0.2],
    [-0.38, -0.2],
  ]) {
    const pivot = new Group();
    pivot.position.set(x, 0.62, z);
    pivot.add(box(0.22, 0.6, 0.22, C.dark, 0, -0.3, 0));
    pivot.add(box(0.26, 0.08, 0.24, C.dark, 0.03, -0.58, 0)); // paw
    body.add(pivot);
    legs.push(pivot);
  }

  // Tail: a chain of big blocks with lighter rings
  const tail: Group[] = [];
  const tailSizes = [0.36, 0.44, 0.48, 0.48, 0.46, 0.4, 0.32];
  tailSizes.forEach((s, i) => {
    const seg = new Group();
    const last = i === tailSizes.length - 1;
    seg.add(box(s, s, s, last ? C.furDeep : i % 2 ? C.tailLight : C.fur));
    body.add(seg);
    tail.push(seg);
  });

  return { root, body, head, legs, tail, eyes };
}

/* ---------------- Scenery (voxel) ---------------- */

/**
 * A floating island: an irregular stack of tilted voxel rocks hanging under a flat mossy top.
 * Local origin is the centre of the top surface (where the panda stands); everything hangs below y = 0.
 */
function buildIsland(rand: () => number) {
  const g = new Group();
  const pick = () => C.rock[Math.floor(rand() * C.rock.length)];
  const TOP_W = 0.78 + rand() * 0.1;
  const TOP_D = 0.6 + rand() * 0.08;
  // Top rock: flat (only turned about y) so the panda lands on a level surface
  const topH = 0.28 + rand() * 0.08;
  const top = box(TOP_W, topH, TOP_D, pick(), 0, -topH / 2 - 0.04, 0);
  top.rotation.y = (rand() - 0.5) * 0.12;
  g.add(top);
  // Moss cap and a few drips down the sides
  const moss = box(TOP_W + 0.04, 0.08, TOP_D + 0.04, C.moss[0], 0, -0.04, 0, false);
  moss.rotation.y = top.rotation.y;
  g.add(moss);
  const drips = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < drips; i++) {
    const dw = 0.1 + rand() * 0.14;
    const dh = 0.08 + rand() * 0.14;
    const side = rand() < 0.5 ? -1 : 1;
    const along = (rand() - 0.5) * (TOP_W - dw);
    const d = box(dw, dh, 0.05, C.moss[1 + Math.floor(rand() * 2)], along, -0.04 - dh / 2, side * (TOP_D / 2 + 0.02), false);
    d.rotation.y = top.rotation.y;
    g.add(d);
  }
  // Rocks below: irregular sizes and order (a small one can sit under a bigger one), each a little tilted
  let y = -0.04 - topH + 0.04; // overlap slightly into the rock above
  const n = 2 + Math.floor(rand() * 4); // 3..6 rocks with the top one (plus chips and a pebble)
  let cx = 0;
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1); // 0 near the top .. 1 at the very bottom
    const taper = 1 - t * 0.55;
    const w = TOP_W * taper * (0.62 + rand() * 0.5);
    const d = TOP_D * taper * (0.7 + rand() * 0.4);
    const h = 0.2 + rand() * 0.22;
    cx = Math.max(-0.2, Math.min(0.2, cx + (rand() - 0.5) * 0.22));
    const r = box(w, h, d, pick(), cx, y - h / 2, (rand() - 0.5) * 0.1);
    r.rotation.set((rand() - 0.5) * 0.14, (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.16);
    g.add(r);
    // the odd chip of a second rock beside it, for a less tidy outline
    if (rand() < 0.35 && i < n - 1) {
      const cw = 0.14 + rand() * 0.14;
      const c = box(cw, cw * 0.9, cw, pick(), cx + (rand() < 0.5 ? -1 : 1) * (w / 2), y - h * 0.4, (rand() - 0.5) * 0.15);
      c.rotation.set(rand() * 0.3, rand() * 0.8, rand() * 0.3);
      g.add(c);
    }
    y -= h - 0.05;
  }
  // a tiny pebble dangling at the tip
  const pw = 0.1 + rand() * 0.08;
  const peb = box(pw, pw, pw, pick(), cx + (rand() - 0.5) * 0.1, y - pw / 2 + 0.02, 0);
  peb.rotation.set(0.2, rand(), 0.15);
  g.add(peb);
  return g;
}

/* ---------------- Section signs: rounded-pixel letters, outline lights up ---------------- */

/* ---------------- Flat 2D lettering (same bold condensed font as the section titles) ---------------- */

const DISPLAY_FONT = '"Barlow Condensed", "Arial Narrow", Impact, sans-serif';
const PX = 200; // canvas pixels per text unit (1 unit = font size)

type TextLayer = { fill?: string; stroke?: string; strokeW?: number; blur?: number; dx?: number; dy?: number };

/**
 * Draw lines of text (right-aligned to each other) into a canvas and return a flat plane, sized in
 * font-size units with its bottom-left corner at the origin. Layers are painted in order.
 */
function textPlane(lines: string[], layers: TextLayer[], lineH = 0.82, pad = 0.12) {
  const cv = document.createElement("canvas");
  const ctx = cv.getContext("2d")!;
  const font = `800 ${PX}px ${DISPLAY_FONT}`;
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
  const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
  mesh.renderOrder = 2;
  const out = { mesh, mat, width: 1, height: 1, draw };
  function draw() {
    ctx.font = font;
    const widths = lines.map((l) => ctx.measureText(l).width / PX);
    const textW = Math.max(...widths);
    const asc = 0.78; // cap/ascender height of the font, in units
    const desc = 0.22;
    const w = textW + pad * 2;
    const h = asc + desc + (lines.length - 1) * lineH + pad * 2;
    cv.width = Math.ceil(w * PX);
    cv.height = Math.ceil(h * PX);
    ctx.font = font;
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    for (const L of layers) {
      ctx.save();
      if (L.blur) {
        ctx.shadowColor = L.stroke ?? L.fill ?? "#fff";
        ctx.shadowBlur = L.blur * PX;
      }
      lines.forEach((line, i) => {
        const x = (pad + textW - widths[i] + (L.dx ?? 0)) * PX;
        const y = (pad + asc + i * lineH + (L.dy ?? 0)) * PX;
        if (L.stroke) {
          ctx.strokeStyle = L.stroke;
          ctx.lineWidth = (L.strokeW ?? 0.04) * PX;
          ctx.strokeText(line, x, y);
        }
        if (L.fill) {
          ctx.fillStyle = L.fill;
          ctx.fillText(line, x, y);
        }
      });
      ctx.restore();
    }
    tex.needsUpdate = true;
    mesh.scale.set(w, h, 1);
    mesh.position.set(w / 2 - pad, h / 2 - pad - desc, 0);
    out.width = textW;
    out.height = h - pad * 2;
  }
  draw();
  return out;
}

const SIGN_DIM = new Color(0xd2d0ca); // light grey
const SIGN_LIT = new Color(0xffffff);

/** Floating flat label: light grey, turning white (with a few tiny white specks drifting off) when lit. */
function buildPixelSign(label: string) {
  const text = label.toLowerCase();
  const fill = textPlane([text], [{ fill: "#ffffff" }]);
  fill.mat.color.copy(SIGN_DIM);
  const SIZE = 0.42; // font size in world units
  const inner = new Group();
  inner.add(fill.mesh);
  inner.scale.setScalar(SIZE);
  const g = new Group();
  g.add(inner);
  const place = () => (inner.position.x = (-fill.width * SIZE) / 2);
  place();

  // A handful of tiny square specks, recycled
  const speckGeo = new PlaneGeometry(0.035, 0.035);
  const specks = Array.from({ length: 7 }, () => {
    const m = new Mesh(speckGeo, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    m.renderOrder = 3;
    m.visible = false;
    g.add(m);
    return { m, age: 1, life: 1, vx: 0, vy: 0 };
  });
  let level = 0;
  let lit = false;
  let nextEmit = 0;
  const emit = () => {
    const sp = specks.find((p) => p.age >= p.life);
    if (!sp) return;
    const w = fill.width * SIZE;
    sp.m.position.set((Math.random() - 0.5) * w, 0.05 + Math.random() * 0.28, 0.02);
    sp.vx = (Math.random() - 0.5) * 0.12;
    sp.vy = 0.12 + Math.random() * 0.14;
    sp.age = 0;
    sp.life = 1.1 + Math.random() * 0.8;
    sp.m.scale.setScalar(0.6 + Math.random() * 0.7);
    sp.m.visible = true;
  };
  return {
    group: g,
    redraw() {
      fill.draw();
      place();
    },
    update(target: number, dt: number) {
      level += (target - level) * Math.min(1, dt * (target > level ? 12 : 4));
      fill.mat.color.copy(SIGN_DIM).lerp(SIGN_LIT, level);
      const on = target > 0.5;
      if (on && !lit) {
        // a little burst on landing, then the odd speck while standing there
        for (let i = 0; i < 4; i++) emit();
        nextEmit = 0.6 + Math.random() * 0.6;
      }
      lit = on;
      if (on) {
        nextEmit -= dt;
        if (nextEmit <= 0) {
          emit();
          nextEmit = 0.7 + Math.random() * 0.9;
        }
      }
      for (const p of specks) {
        if (p.age >= p.life) continue;
        p.age += dt;
        const t = p.age / p.life;
        p.m.position.x += p.vx * dt;
        p.m.position.y += p.vy * dt;
        p.vy *= 1 - dt * 0.4;
        p.m.material.opacity = Math.min(1, t * 6) * (1 - t) * 0.95;
        if (p.age >= p.life) p.m.visible = false;
      }
    },
  };
}

/* ---------------- Flat arrow sign next to the name ---------------- */

function buildArrow(front: string, shadow: string) {
  // a chunky arrow outline (in font-size units), corners rounded
  const pts: Pt[] = [
    [0, -0.11],
    [0.52, -0.11],
    [0.52, -0.27],
    [0.88, 0],
    [0.52, 0.27],
    [0.52, 0.11],
    [0, 0.11],
  ];
  const geo = new ShapeGeometry(roundedPath(new Shape(), pts, 0.045, 1), 6);
  const g = new Group();
  const back = new Mesh(geo, new MeshBasicMaterial({ color: shadow, fog: false }));
  back.position.set(0.035, -0.035, -0.005);
  const top = new Mesh(geo, new MeshBasicMaterial({ color: front, fog: false }));
  g.add(back, top);
  return g;
}

type Pt = [number, number];

/** Trace the filled cells of a glyph into closed outlines (interior on the left). */
function traceGlyph(rows: string[]): Pt[][] {
  const H = rows.length;
  const filled = (x: number, y: number) => y >= 0 && y < H && rows[H - 1 - y]?.[x] === "#";
  const edges = new Map<string, Pt[]>(); // start "x,y" -> end points
  const add = (a: Pt, b: Pt) => {
    const k = `${a[0]},${a[1]}`;
    (edges.get(k) ?? edges.set(k, []).get(k)!).push(b);
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < rows[0].length; x++) {
      if (!filled(x, y)) continue;
      if (!filled(x, y - 1)) add([x, y], [x + 1, y]);
      if (!filled(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
      if (!filled(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
      if (!filled(x - 1, y)) add([x, y + 1], [x, y]);
    }
  }
  const loops: Pt[][] = [];
  for (;;) {
    const startKey = [...edges.keys()].find((k) => edges.get(k)!.length);
    if (!startKey) break;
    const start = startKey.split(",").map(Number) as Pt;
    const loop: Pt[] = [start];
    let prev = start;
    let cur = edges.get(startKey)!.shift()!;
    while (!(cur[0] === start[0] && cur[1] === start[1])) {
      loop.push(cur);
      const outs = edges.get(`${cur[0]},${cur[1]}`)!;
      // where two corners touch, prefer the left turn so shapes stay separate
      const dx = cur[0] - prev[0];
      const dy = cur[1] - prev[1];
      let pick = 0;
      if (outs.length > 1) {
        const left = outs.findIndex((o) => o[0] - cur[0] === -dy && o[1] - cur[1] === dx);
        if (left >= 0) pick = left;
      }
      prev = cur;
      cur = outs.splice(pick, 1)[0];
    }
    // drop points in the middle of straight runs
    const simple = loop.filter((p, i) => {
      const a = loop[(i - 1 + loop.length) % loop.length];
      const b = loop[(i + 1) % loop.length];
      return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
    });
    loops.push(simple);
  }
  return loops;
}

function area(loop: Pt[]) {
  let a = 0;
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    a += p[0] * q[1] - q[0] * p[1];
  });
  return a / 2;
}

function inside(pt: Pt, loop: Pt[]) {
  let c = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [xi, yi] = loop[i];
    const [xj, yj] = loop[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Outline with every corner rounded (convex and concave alike). */
function roundedPath<T extends Path>(path: T, loop: Pt[], r: number, sx: number) {
  const P = loop.map(([x, y]) => new Vector2(x * sx, y));
  const n = P.length;
  const towards = (a: Vector2, b: Vector2, d: number) => a.clone().add(b.clone().sub(a).setLength(d));
  const rad = (i: number) => {
    const a = P[(i - 1 + n) % n];
    const b = P[i];
    const c = P[(i + 1) % n];
    return Math.min(r, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
  };
  const first = towards(P[0], P[1], rad(0));
  path.moveTo(first.x, first.y);
  for (let i = 1; i <= n; i++) {
    const b = P[i % n];
    const rr = rad(i % n);
    const inPt = towards(b, P[(i - 1) % n], rr);
    const outPt = towards(b, P[(i + 1) % n], rr);
    path.lineTo(inPt.x, inPt.y);
    path.quadraticCurveTo(b.x, b.y, outPt.x, outPt.y);
  }
  return path;
}

/* ---------------- Your name: flat lettering standing in the scene ---------------- */

function buildName(dark: boolean) {
  const cream = dark ? "#f9edcf" : "#fffaf0";
  const deep = "#f9b341"; // Yolk, same as the section titles
  // "daphne" on top, "shu" underneath, right edges lined up; a flat drop shadow gives it a sticker feel
  const text = textPlane(["daphne", "shu"], [{ fill: deep, dx: 0.035, dy: 0.035 }, { fill: cream }]);
  const g = new Group();
  g.add(text.mesh);
  const arrowHolder = new Group();
  const arrow = buildArrow(cream, deep);
  arrowHolder.add(arrow);
  arrowHolder.rotation.z = 0.06;
  g.add(arrowHolder);
  const out = { group: g, arrow, width: 1, height: 1, redraw };
  function layout() {
    // arrow beside "shu", pointing at the panda's island
    arrowHolder.position.set(text.width + 0.12, 0.3, 0.01);
    out.width = text.width + 0.12 + 0.92;
    out.height = text.height;
  }
  function redraw() {
    text.draw();
    layout();
  }
  layout();
  return out;
}

/* ---------------- Far backdrop: voxel mountains and clouds ---------------- */

/** One flat mountain range: a stepped random-walk skyline traced and rounded like the letters. */
function buildRange(rand: () => number, cols: number, maxH: number, cell: number, color: Color, below = 0) {
  const heights: number[] = [];
  let h = 2 + Math.floor(rand() * 3);
  let trend = 1;
  for (let i = 0; i < cols; i++) {
    // calm skyline: long flat runs, gentle one-step changes
    if (rand() < 0.1) trend = -trend;
    if (rand() < 0.3) h += trend;
    h = Math.max(2, Math.min(maxH, h));
    if (h === maxH || h === 2) trend = -trend;
    heights.push(h);
  }
  const rows: string[] = [];
  for (let r = maxH - 1; r >= 0; r--) rows.push(heights.map((hh) => (hh > r ? "#" : " ")).join(""));
  // solid rows underneath, so the range runs down past the bottom of the view (there is no ground now)
  for (let r = 0; r < below; r++) rows.push("#".repeat(cols));
  const loops = traceGlyph(rows).filter((l) => area(l) > 0);
  const shapes = loops.map((l) => roundedPath(new Shape(), l, 0.5, 1));
  const m = new Mesh(new ShapeGeometry(shapes, 4), new MeshBasicMaterial({ color, fog: false }));
  m.geometry.translate(0, -below, 0);
  m.scale.setScalar(cell);
  return m;
}

const cloudMat = new MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.45, transparent: true, opacity: 0.85 });
function buildCloud(rand: () => number) {
  const g = new Group();
  const n = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const w = 1 + rand() * 1.6;
    const h = 0.45 + rand() * 0.4;
    const m = new Mesh(unitBox, cloudMat);
    m.scale.set(w, h, 0.8);
    m.position.set(i * 0.9 - n * 0.45 + rand() * 0.3, h / 2 + (i % 2) * 0.25, rand() * 0.3);
    g.add(m);
  }
  return g;
}

/* ---------------- Sound ---------------- */

let audio: AudioContext | null = null;
function unlockAudio() {
  if (!audio) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) audio = new AC();
  }
  if (audio?.state === "suspended") audio.resume();
}

/** A soft two-partial bell "ding", synthesised (no sound file). */
function ding() {
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime;
  const out = audio.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(0.18, t + 0.008);
  out.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  out.connect(audio.destination);
  for (const [f, v] of [
    [1318.5, 1],
    [2637, 0.25],
    [3951, 0.08],
  ]) {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = "sine";
    o.frequency.value = f;
    g.gain.value = v;
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.95);
  }
}

/* ---------------- Scene ---------------- */

export function initPandaWorld({ container, prompt, signs }: Options) {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const darkQuery = matchMedia("(prefers-color-scheme: dark)");

  const renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 640 ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.prepend(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 2, 0.1, 80);

  const hemi = new HemisphereLight(0xfff6e6, 0x5f8f99, 1.7);
  scene.add(hemi);
  const sun = new DirectionalLight(0xfff0d6, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 8, bottom: -6, near: 1, far: 40 });
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);

  // Soft sage backdrop, like a diorama photographed on a coloured card
  function applyTheme() {
    const dark = darkQuery.matches;
    const bg = new Color(dark ? 0x1a2a31 : 0x8acbd6); // Blue Bird
    scene.background = bg;
    scene.fog = new Fog(bg, 24, 85);
    hemi.intensity = dark ? 1.0 : 1.7;
    sun.intensity = dark ? 1.4 : 2.4;
    container.style.setProperty("--pw-bg", `#${bg.getHexString()}`);
  }
  applyTheme();
  darkQuery.addEventListener("change", applyTheme);

  // Layout: one floating rock island ("spot") per section along x.
  // Spot 0 is "home", just right of your name; spots 1.. are one per section.
  const GAP = 2.9;
  const HOME_X = 2.4; // just past the tip of the arrow beside your name
  const FIRST = HOME_X + 3.1;
  const spotXs = [HOME_X, ...signs.map((_, i) => FIRST + i * GAP)];
  const rand = rng(11);
  // All islands float at roughly the same height
  const ISLAND_Y = 0.9;
  const baseTops = spotXs.map((_, i) => ISLAND_Y + [0, 0.12, -0.1, 0.06, -0.14, 0.1, -0.05][i % 7]);
  const MIN_X = -7;
  const MAX_X = spotXs[spotXs.length - 1] + 5;

  const name = buildName(darkQuery.matches);
  const NAME_Z = -2.4;
  let nameLift = 0.55; // floats in the air, left of the home island (above it on narrow screens)
  scene.add(name.group);
  // Camera x when the panda is home; on wide screens the panda sits right of centre, past the arrow tip
  let homeCamX = 0.9;
  // Sized in resize(): as big as fits the screen width, up to 1.75 units tall
  function fitName(visibleW: number, narrow: boolean) {
    const sc = Math.min(1.95 / name.height, (visibleW * (narrow ? 0.8 : 0.72)) / name.width);
    name.group.scale.setScalar(sc);
    let left: number;
    if (narrow) {
      // centred, floating above the home island
      left = homeCamX - (name.width * sc) / 2;
      nameLift = ISLAND_Y + 0.75;
    } else {
      // sit left of centre: leave about 8% of the view as a left margin
      left = homeCamX - 0.9 + Math.max(-visibleW / 2 + visibleW * 0.08, -(name.width * sc) / 2 - visibleW * 0.12);
      nameLift = 0.55;
    }
    name.group.position.set(left, nameLift, NAME_Z);
  }

  // Far backdrop
  const far = new Group();
  // Layered flat ranges, fading toward the sky colour the further back they are
  const sky = new Color(darkQuery.matches ? 0x1a2a31 : 0x8acbd6);
  const nearCol = new Color(darkQuery.matches ? 0x2a4653 : 0x4f97a6);
  const LAYERS = 4;
  for (let L = 0; L < LAYERS; L++) {
    const t = L / (LAYERS - 1);
    const z = -14 - L * 12;
    const cell = 0.9 + L * 0.5;
    const span = (MAX_X - MIN_X + 40 + L * 30) / cell;
    const range = buildRange(rand, Math.ceil(span), 4 + Math.floor(L / 2), cell, nearCol.clone().lerp(sky, 0.15 + t * 0.7), Math.ceil(10 / cell));
    range.position.set(MIN_X - 20 - L * 15, -0.6 - L * 0.2, z);
    range.renderOrder = -L;
    far.add(range);
  }
  // Low mist in front of the ranges: the islands float above a hazy valley
  {
    const cv = document.createElement("canvas");
    cv.width = 4;
    cv.height = 128;
    const ctx = cv.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    const hex = sky.getHex(); // sRGB
    const rgb = `${hex >> 16},${(hex >> 8) & 255},${hex & 255}`;
    grad.addColorStop(0, `rgba(${rgb},0)`);
    grad.addColorStop(0.45, `rgba(${rgb},0.55)`);
    grad.addColorStop(1, `rgba(${rgb},0.95)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 128);
    const tex = new CanvasTexture(cv);
    tex.colorSpace = SRGBColorSpace;
    const mist = new Mesh(
      new PlaneGeometry(MAX_X - MIN_X + 80, 8),
      new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }),
    );
    mist.position.set((MIN_X + MAX_X) / 2, -1.6, -12);
    mist.renderOrder = 1;
    far.add(mist);
  }
  const clouds: Group[] = [];
  for (let i = 0; i < 9; i++) {
    const c = buildCloud(rand);
    c.position.set(MIN_X - 12 + i * ((MAX_X - MIN_X + 24) / 9) + rand() * 2, 7 + rand() * 4, -20 - rand() * 8);
    far.add(c);
    clouds.push(c);
  }
  scene.add(far);

  // Floating islands (home + one per section), each bobbing gently on its own
  const islands = spotXs.map((x, i) => {
    const g = buildIsland(rand);
    g.position.set(x, baseTops[i], 0);
    g.rotation.y = (rand() - 0.5) * 0.3;
    scene.add(g);
    return { group: g, phase: rand() * Math.PI * 2, speed: 0.7 + rand() * 0.35 };
  });
  const BOB = reduceMotion ? 0 : 0.06;
  let time = 0;
  /** Current height of the top of island i (where the panda stands). */
  const topOf = (i: number) => baseTops[i] + Math.sin(time * islands[i].speed + islands[i].phase) * BOB;

  const signBoards = signs.map((s, i) => {
    const sign = buildPixelSign(s.label);
    sign.group.position.set(spotXs[i + 1], baseTops[i + 1] + 0.85, -0.3);
    scene.add(sign.group);
    return sign;
  });
  let litSpot = -1; // spot whose sign is lit (0 = home has none)

  const panda = buildPanda();
  const PANDA_SCALE = 0.4;
  scene.add(panda.root);

  /* ---- State & input ---- */
  const HOP_TIME = 0.3;
  const CROUCH = 0.05;
  const state = {
    spot: 0,
    x: spotXs[0],
    y: reduceMotion ? baseTops[0] : baseTops[0] + 6, // drops in from above on load
    facing: 1,
    yaw: 0,
    squash: 0,
    nextBlink: 2,
    blinkUntil: 0,
    // toSpot: the island being jumped to; its (bobbing) top is re-read every frame
    hop: null as null | { fromX: number; toX: number; fromY: number; toSpot: number; t: number; height: number; dur: number },
    queued: 0,
    shownPrompt: -2,
  };

  let hovering = false;
  let inView = true;

  function hopTo(spot: number, height: number, dur = HOP_TIME) {
    const x = spotXs[spot];
    if (x !== state.x) state.facing = Math.sign(x - state.x);
    state.hop = { fromX: state.x, toX: x, fromY: state.y, toSpot: spot, t: -CROUCH, height, dur };
  }

  function step(dir: number) {
    if (state.hop) {
      state.queued = dir;
      return;
    }
    const next = Math.max(0, Math.min(spotXs.length - 1, state.spot + dir));
    if (next === state.spot) {
      state.facing = dir;
      hopTo(state.spot, 0.45); // little bump at the ends
      return;
    }
    state.spot = next;
    hopTo(next, 0.6 + Math.abs(baseTops[next] - baseTops[state.spot]) * 0.35);
  }

  // On load: drop down onto the home island
  if (!reduceMotion) setTimeout(() => hopTo(0, 0, 0.55), 350);

  const openSign = (i: number) => {
    if (i < 0) return;
    document.querySelector(signs[i].href)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

  const typing = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  };

  const keydown = (e: KeyboardEvent) => {
    if (!inView || typing(e) || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (/^(arrowleft|arrowright|a|d)$/.test(k)) unlockAudio();
    if (k === "arrowleft" || k === "a") step(-1);
    else if (k === "arrowright" || k === "d") step(1);
    else if (k === "enter" && (hovering || document.activeElement === container)) {
      e.preventDefault();
      openSign(state.spot - 1);
    }
  };
  addEventListener("keydown", keydown);

  const canvas = renderer.domElement;
  const screenPos = new Vector3();
  canvas.addEventListener("pointerenter", () => (hovering = true));
  canvas.addEventListener("pointerleave", () => (hovering = false));
  canvas.addEventListener("click", (e) => {
    unlockAudio();
    const rect = canvas.getBoundingClientRect();
    screenPos.set(state.x, state.y + 0.35, 0).project(camera);
    const dx = e.clientX - rect.left - ((screenPos.x + 1) / 2) * rect.width;
    if (Math.abs(dx) < Math.max(40, rect.width * 0.06)) {
      if (!state.hop) hopTo(state.spot, 0.7);
    } else step(Math.sign(dx));
  });

  prompt.querySelector("button")?.addEventListener("click", () => openSign(state.spot - 1));

  /* ---- Layout ---- */
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanV = Math.tan((camera.fov * Math.PI) / 360);
    camera.userData.dist = w < 640 ? 10 : 10.5;
    const narrow = w / h < 1;
    homeCamX = HOME_X - (narrow ? 0 : Math.min(1.5, tanV * camera.aspect * camera.userData.dist * 0.3));
    fitName(2 * tanV * camera.aspect * (camera.userData.dist - NAME_Z), narrow);
    // Leave the top part of the scene clear for the text overlay
    const overlay = container.querySelector<HTMLElement>(".pw-overlay");
    camera.userData.reserve = overlay ? Math.min(0.6, (overlay.offsetHeight + 24) / h) : 0;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();
  // Redraw the flat lettering once the display font has arrived (it may not be ready on first paint)
  document.fonts
    ?.load(`800 100px ${DISPLAY_FONT}`)
    .then(() => {
      name.redraw();
      signBoards.forEach((b) => b.redraw());
      resize();
    })
    .catch(() => {});

  /* ---- Animation ---- */
  let last = performance.now();
  let raf = 0;
  const camX = { v: 0 };

  function setPrompt(i: number) {
    if (i === state.shownPrompt) return;
    state.shownPrompt = i;
    prompt.hidden = i < 0;
    const label = prompt.querySelector("[data-label]");
    if (label && i >= 0) label.textContent = signs[i].label;
  }

  /* ---- Gaze: watch the cursor, get distracted now and then ---- */
  const GAZE_Z = 1.5; // the cursor is "out here", in front of the panda
  const MAX_YAW = 1.1;
  const MAX_PITCH = 0.5;
  const NEUTRAL_YAW = -0.3;
  const between = (a: number, b: number) => a + Math.random() * (b - a);
  const gaze = {
    clientX: 0,
    clientY: 0,
    known: false, // we have a pointer position
    inWindow: false,
    touch: false,
    lastMove: -Infinity, // sim time of the last pointer activity
    mode: "track" as "track" | "glance",
    until: between(4, 9), // when the current mode/glance ends
    glancesLeft: 0,
    glanceYaw: 0,
    glancePitch: 0,
    yaw: 0, // smoothed head angles
    pitch: 0,
    flipAt: 0, // when a pending body turn toward the cursor fires
  };

  const onPointer = (e: PointerEvent) => {
    gaze.clientX = e.clientX;
    gaze.clientY = e.clientY;
    gaze.known = gaze.inWindow = true;
    gaze.touch = e.pointerType === "touch";
    gaze.lastMove = time;
  };
  const onMouseOut = (e: MouseEvent) => {
    if (!e.relatedTarget) gaze.inWindow = false;
  };
  const onBlur = () => (gaze.inWindow = false);
  addEventListener("pointermove", onPointer, { passive: true });
  addEventListener("pointerdown", onPointer, { passive: true });
  document.addEventListener("mouseout", onMouseOut);
  addEventListener("blur", onBlur);

  // Pick something random to look at: a bird up high, the ground, or off to a side
  function pickGlance() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const r = Math.random();
    if (r < 0.4) [gaze.glanceYaw, gaze.glancePitch] = [side * between(0.4, 1), between(0.3, 0.48)];
    else if (r < 0.7) [gaze.glanceYaw, gaze.glancePitch] = [between(-0.5, 0.3), between(-0.45, -0.3)];
    else [gaze.glanceYaw, gaze.glancePitch] = [side * between(0.8, MAX_YAW), between(-0.05, 0.15)];
    gaze.until = time + between(0.5, 1.1);
    if (Math.random() < 0.6) state.nextBlink = Math.min(state.nextBlink, time + 0.06);
  }

  const ndc = new Vector3();
  const rayDir = new Vector3();
  const lookAt = new Vector3();
  // Head angles (in the body's frame) that point the nose at the cursor; also returns its world x
  function cursorAngles(body: Group, head: Group) {
    const rect = canvas.getBoundingClientRect();
    ndc
      .set(((gaze.clientX - rect.left) / rect.width) * 2 - 1, -((gaze.clientY - rect.top) / rect.height) * 2 + 1, 0.5)
      .unproject(camera);
    rayDir.copy(ndc).sub(camera.position);
    lookAt.copy(camera.position).addScaledVector(rayDir, (GAZE_Z - camera.position.z) / rayDir.z);
    const worldX = lookAt.x;
    body.updateWorldMatrix(true, false);
    body.worldToLocal(lookAt).sub(head.position);
    return {
      yaw: Math.atan2(-lookAt.z, lookAt.x),
      pitch: Math.atan2(lookAt.y, Math.hypot(lookAt.x, lookAt.z)),
      worldX,
    };
  }

  function updateGaze(dt: number, body: Group, head: Group, air: number, rising: number) {
    // Touch: follow the last tap for a few seconds. Mouse: go idle after ~6 s without movement.
    const active = gaze.known && gaze.inWindow && time - gaze.lastMove < (gaze.touch ? 3.5 : 6);

    if (!reduceMotion && time > gaze.until) {
      if (gaze.mode === "track") {
        gaze.mode = "glance";
        gaze.glancesLeft = Math.random() < 0.35 ? 2 : 1;
        pickGlance();
      } else if (--gaze.glancesLeft > 0) pickGlance();
      else {
        gaze.mode = "track";
        // Idle (no cursor): look around much more often
        gaze.until = time + (active ? between(4, 9) : between(1.2, 3));
        if (active) state.nextBlink = Math.min(state.nextBlink, time + 0.1);
      }
    }

    let yaw = NEUTRAL_YAW;
    let pitch = 0;
    if (state.hop) {
      // Mid-hop: eyes forward along the hop
      yaw = 0;
      pitch = air > 0 ? -rising * 0.15 : 0;
    } else if (gaze.mode === "glance") {
      yaw = gaze.glanceYaw;
      pitch = gaze.glancePitch;
    } else if (active) {
      const c = cursorAngles(body, head);
      yaw = c.yaw;
      pitch = c.pitch;
      // Cursor well behind the panda while it rests: turn round to face it (after a beat)
      const behind = (c.worldX - state.x) * state.facing < -1.5;
      if (!behind) gaze.flipAt = 0;
      else if (!gaze.flipAt) gaze.flipAt = time + 0.35;
      else if (time > gaze.flipAt) {
        state.facing = -state.facing;
        gaze.flipAt = 0;
      }
    }
    yaw = Math.max(-MAX_YAW, Math.min(MAX_YAW, yaw));
    pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));

    // Critically-damped-ish easing; quicker when snapping to a glance or hopping
    const k = 1 - Math.exp(-dt * (state.hop ? 12 : gaze.mode === "glance" ? 11 : 8));
    gaze.yaw += (yaw - gaze.yaw) * k;
    gaze.pitch += (pitch - gaze.pitch) * k;
    head.rotation.y = gaze.yaw;
    head.rotation.z = gaze.pitch + (state.hop ? 0 : Math.sin(time * 1.3) * 0.03);
  }

  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    time += dt;

    const { root, body, head, legs, tail, eyes } = panda;
    let air = 0;
    let rising = 0;

    const hop = state.hop;
    if (hop) {
      hop.t += dt;
      if (hop.t < 0) {
        state.squash = 0.7 * (1 + hop.t / CROUCH);
      } else {
        const p = Math.min(1, hop.t / hop.dur);
        const toY = topOf(hop.toSpot);
        state.x = hop.fromX + (hop.toX - hop.fromX) * ease(p);
        state.y = hop.fromY + (toY - hop.fromY) * (hop.height ? p : p * p) + Math.sin(Math.PI * p) * hop.height;
        air = Math.sin(Math.PI * p);
        rising = Math.cos(Math.PI * p);
        if (p >= 1) {
          state.x = hop.toX;
          state.y = toY;
          const landedNew = hop.toX !== hop.fromX;
          state.hop = null;
          state.squash = 1;
          if (landedNew) {
            litSpot = state.spot;
            if (state.spot > 0) ding();
          }
          if (state.queued) {
            const q = state.queued;
            state.queued = 0;
            setTimeout(() => step(q), 40);
          }
        }
      }
    }
    // Standing: ride along with the island's bob
    if (!state.hop) state.y = topOf(state.spot);
    if (!state.hop || state.hop.t >= 0) state.squash = Math.max(0, state.squash - dt * 6);

    const turnIn = state.hop ? 0 : 0.55;
    const targetYaw = state.facing > 0 ? -turnIn : -Math.PI + turnIn;
    state.yaw += (targetYaw - state.yaw) * Math.min(1, dt * 9);

    root.position.set(state.x, state.y, 0);
    root.rotation.y = state.yaw;
    root.scale.setScalar(PANDA_SCALE);

    const crouching = !!state.hop && state.hop.t < 0;
    const reach = air > 0 ? rising * 0.9 : 0;
    legs[0].rotation.z = legs[1].rotation.z = crouching ? 0.35 : -reach * 0.8 + (air ? 0.3 : 0);
    legs[2].rotation.z = legs[3].rotation.z = crouching ? -0.35 : reach * 0.9 - (air ? 0.2 : 0);
    body.rotation.z = air > 0 ? rising * 0.25 : 0;

    const sq = state.squash * 0.2;
    body.scale.set(1 + sq * 0.7 - air * 0.05, 1 - sq + air * 0.07, 1 + sq * 0.4);
    body.position.y = Math.sin(time * 2.2) * 0.01 - sq * 0.1;

    updateGaze(dt, body, head, air, rising);

    if (time > state.nextBlink) {
      state.blinkUntil = time + 0.12;
      state.nextBlink = time + 2.5 + Math.random() * 3;
    }
    const blink = time < state.blinkUntil;
    eyes.forEach((e, i) => {
      if (i % 2) e.visible = !blink; // shine
      else e.scale.y = blink ? 0.02 : 0.11;
    });

    // Tail: a stiff-ish chain of blocks, streams back in the air, sways at rest
    let tx = -0.66;
    let ty = 0.9;
    let a = -0.55 - rising * 0.35 * air;
    const sway = reduceMotion ? 0 : 1;
    for (let i = 0; i < tail.length; i++) {
      const seg = tail[i];
      seg.position.set(tx, ty, Math.sin(time * 2.4 - i * 0.6) * 0.03 * i * sway * (1 - air));
      seg.rotation.z = a * 0.5;
      const stepLen = 0.27;
      a += (0.17 + Math.sin(time * 3 - i * 0.6) * 0.04 * sway) * (1 - air * 0.6);
      tx -= Math.cos(a) * stepLen;
      ty += Math.sin(a) * stepLen;
    }

    const dist = camera.userData.dist as number;
    // Camera follows the panda; at home it frames the name with the panda just right of the arrow
    const focus = Math.max(0, Math.min(MAX_X - 3, state.x - HOME_X));
    camX.v += (focus - camX.v) * Math.min(1, dt * 4);
    // Front-on: straight down the z axis, only slightly above the ground
    // Put the middle of the name/ground band in the middle of the space under the overlay
    const reserve = camera.userData.reserve as number;
    const D = dist - NAME_Z;
    const halfH = D * Math.tan((camera.fov * Math.PI) / 360);
    const lookY = 0.95 + reserve * halfH * 0.75; // higher look = ground sits lower in frame
    camera.position.set(camX.v + homeCamX, 2.1 + reserve * halfH * 0.5, dist);
    camera.lookAt(camX.v + homeCamX, lookY, NAME_Z);
    sun.position.set(camX.v + HOME_X - 5, 10, 7);
    sun.target.position.set(camX.v + HOME_X, 0, 0);

    const resting = !state.hop && Math.abs(state.x - spotXs[state.spot]) < 0.01;
    signBoards.forEach((b, i) => b.update(i + 1 === litSpot && !state.hop ? 1 : 0, dt));
    islands.forEach((isl, i) => (isl.group.position.y = topOf(i)));
    signBoards.forEach((b, i) => (b.group.position.y = topOf(i + 1) + 0.85));
    setPrompt(resting && state.spot > 0 ? state.spot - 1 : -1);

    if (!reduceMotion) name.arrow.position.x = Math.max(0, Math.sin(time * 3)) * 0.07;
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x += dt * (0.15 + (i % 3) * 0.05) * (reduceMotion ? 0 : 1);
      if (c.position.x > MAX_X + 14) c.position.x = MIN_X - 14;
    }

    renderer.render(scene, camera);
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else if (!inView && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { threshold: 0.15 },
  );
  io.observe(container);
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener("keydown", keydown);
    removeEventListener("pointermove", onPointer);
    removeEventListener("pointerdown", onPointer);
    document.removeEventListener("mouseout", onMouseOut);
    removeEventListener("blur", onBlur);
    renderer.dispose();
  };
}
