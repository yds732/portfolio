// The hero: a blocky voxel scene with your name as 3D letters. A red panda hops
// between wooden pedestals, one per section, each with a floating pixel label.
// Everything is built from boxes in code, so there are no model files.

import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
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
  grass: [0x86bd63, 0x82b85f, 0x8ac167, 0x7fb45c],
  grassSide: 0x6f9f4e,
  dirt: 0x8a5532,
  dirtDark: 0x6e4126,
  plank: [0xe0883a, 0xeea24c, 0xd87a30],
  pillar: 0x7a4527,
  trunk: 0x7a4b2a,
  leaf: [0x5f9e48, 0x6fae52, 0x4f8a3d, 0x7cbb5a],
  bamboo: 0x9fd062,
  bambooNode: 0x6f9e3a,
  rock: [0xa8a69e, 0x96948c, 0xb8b5ac],
  signWood: 0xb8793f,
  signPost: 0x7a4b2a,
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

function buildTree(rand: () => number) {
  const g = new Group();
  const h = 1.2 + Math.round(rand() * 3) * 0.3;
  g.add(box(0.3, h, 0.3, C.trunk, 0, h / 2, 0));
  const leafColor = () => C.leaf[Math.floor(rand() * C.leaf.length)];
  g.add(box(1.4, 0.9, 1.2, leafColor(), 0, h + 0.3, 0));
  g.add(box(1.0, 0.6, 0.9, leafColor(), 0.1, h + 0.95, 0));
  g.add(box(0.5, 0.4, 0.5, leafColor(), -0.55, h + 0.1, 0.4));
  if (rand() < 0.5) g.add(box(0.5, 0.35, 0.5, leafColor(), 0.6, h + 0.6, -0.3));
  return g;
}

function buildBamboo(rand: () => number) {
  const g = new Group();
  const stalks = 2 + Math.floor(rand() * 3);
  for (let s = 0; s < stalks; s++) {
    const st = new Group();
    const segs = 4 + Math.floor(rand() * 4);
    for (let i = 0; i < segs; i++) {
      st.add(box(0.12, 0.42, 0.12, C.bamboo, 0, i * 0.46 + 0.21, 0));
      st.add(box(0.15, 0.05, 0.15, C.bambooNode, 0, i * 0.46 + 0.44, 0, false));
    }
    const top = segs * 0.46;
    st.add(box(0.36, 0.06, 0.1, C.leaf[1], 0.2, top - 0.1, 0, false));
    st.add(box(0.32, 0.06, 0.1, C.leaf[0], -0.18, top - 0.45, 0, false));
    st.position.set((rand() - 0.5) * 0.7, 0, (rand() - 0.5) * 0.5);
    g.add(st);
  }
  return g;
}

function buildRock(rand: () => number) {
  const g = new Group();
  const s = 0.25 + rand() * 0.25;
  g.add(box(s * 1.4, s, s, C.rock[Math.floor(rand() * 3)], 0, s / 2, 0));
  g.add(box(s * 0.7, s * 0.6, s * 0.7, C.rock[Math.floor(rand() * 3)], s * 0.2, s * 1.2, 0));
  return g;
}

/** A narrow voxel rock stack; its flat top is only just big enough for the panda. */
function buildRockStack(h: number, rand: () => number) {
  const g = new Group();
  const TOP_W = 0.78;
  const TOP_D = 0.62;
  let y = 0;
  let i = 0;
  while (y < h - 0.01) {
    const bh = Math.min(h - y, 0.3 + rand() * 0.25);
    const t = y / h; // wider and rougher at the bottom
    const w = TOP_W + (1 - t) * (0.35 + rand() * 0.2);
    const d = TOP_D + (1 - t) * (0.25 + rand() * 0.15);
    const off = y + bh >= h - 0.01 ? 0 : (rand() - 0.5) * 0.12;
    g.add(box(w, bh, d, C.rock[(i + Math.floor(rand() * 3)) % 3], off, y + bh / 2, (rand() - 0.5) * 0.06));
    // a few chunky knobs so it reads as rock, not a cake
    if (y + bh < h - 0.05) {
      for (let k = 0; k < 2; k++) {
        const kw = 0.12 + rand() * 0.14;
        const kh = Math.min(bh * 0.8, 0.1 + rand() * 0.15);
        const sideX = (rand() < 0.5 ? -1 : 1) * (w / 2);
        g.add(box(kw, kh, kw, C.rock[Math.floor(rand() * 3)], off + sideX, y + bh * (0.3 + rand() * 0.5), (rand() - 0.2) * d * 0.6));
      }
    }
    y += bh;
    i++;
  }
  // moss on the very top edge
  g.add(box(TOP_W + 0.02, 0.05, TOP_D + 0.02, C.grass[1], 0, h - 0.02, 0, false));
  for (let k = 0; k < 3; k++) {
    const mh = 0.08 + rand() * 0.12;
    g.add(box(0.08, mh, 0.08, C.leaf[k % 4], (rand() - 0.5) * (TOP_W + 0.2), mh / 2 + rand() * h * 0.6, TOP_D / 2 + 0.06, false));
  }
  return g;
}

/* ---------------- Section signs: rounded-pixel letters, outline lights up ---------------- */

const SIGN_FRONT = new Color(0x9d9993);
const SIGN_SIDE = new Color(0x77736d);
const SIGN_SIDE_LIT = new Color(0xffc46b);

/** Floating label in the same pixel letters as the name. When lit, only the edges glow softly. */
function buildPixelSign(label: string) {
  const front = new MeshLambertMaterial({ color: SIGN_FRONT.clone() });
  const side = new MeshLambertMaterial({ color: SIGN_SIDE.clone(), emissive: 0xffa640, emissiveIntensity: 0 });
  const w = pixelWord(label.toLowerCase(), front, side, { gap: 1, depth: 1.2, bevel: 0.32 });
  const CELL = 0.03;
  w.group.scale.setScalar(CELL);
  w.group.position.x = (-w.width * CELL) / 2;
  const g = new Group();
  g.add(w.group);
  let level = 0;
  return {
    group: g,
    update(target: number, dt: number) {
      level += (target - level) * Math.min(1, dt * (target > level ? 14 : 5));
      side.color.copy(SIGN_SIDE).lerp(SIGN_SIDE_LIT, level);
      side.emissiveIntensity = level * 0.55;
    },
  };
}

/* ---------------- Arrow sign next to the name ---------------- */

function buildArrow(front: MeshLambertMaterial, side: MeshLambertMaterial) {
  // a chunky arrow outline (in name units), corners rounded like the letters
  const pts: Pt[] = [
    [0, -1.7],
    [8, -1.7],
    [8, -4.2],
    [13.5, 0],
    [8, 4.2],
    [8, 1.7],
    [0, 1.7],
  ];
  const shape = roundedPath(new Shape(), pts, 0.7, 1);
  const geo = new ExtrudeGeometry(shape, {
    depth: 1.4,
    curveSegments: 6,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  const arrow = new Mesh(geo, [front, side]);
  arrow.castShadow = true;
  return arrow;
}

/* ---------------- Your name, as extruded rounded-pixel letters ---------------- */
// Hand-drawn lowercase pixel letters in a rounded-pixel style (stems two pixels wide). Each letter's pixels
// are traced into an outline, every corner is rounded, and the outline is
// extruded into a chunky 3D block, so the letters look like soft pixel art.

// 13 rows: 3 ascender rows, 7 x-height rows (baseline is row 9), 3 descender rows.
const E3 = ["", "", ""];
const NAME_GLYPHS: Record<string, string[]> = {
  d: ["    ### ", "     ## ", "     ## ", "  ##### ", " ##  ## ", "##   ## ", "##   ## ", "##   ## ", " ##  ## ", "  ######", ...E3],
  a: [...E3, " #####  ", "     ## ", "  ##### ", " ##  ## ", "##   ## ", "##  ### ", " ### ###", ...E3],
  p: [...E3, "######  ", " ##   ##", " ##   ##", " ##   ##", " ##   ##", " ##   ##", " ###### ", " ##     ", " ##     ", "####    "],
  h: ["###      ", " ##      ", " ##      ", " ## ###  ", " ###  ## ", " ##   ## ", " ##   ## ", " ##   ## ", " ##   ## ", "#### ####", ...E3],
  n: [...E3, "### ###  ", " ###  ## ", " ##   ## ", " ##   ## ", " ##   ## ", " ##   ## ", "#### ####", ...E3],
  e: [...E3, "  ####  ", " ##  ## ", "##    ##", "########", "##      ", " ##   ##", "  ##### ", ...E3],
  s: [...E3, " ###### ", "##    ##", "###     ", " ###### ", "     ###", "##    ##", " ###### ", ...E3],
  b: ["###     ", " ##     ", " ##     ", " #####  ", " ##  ## ", " ##   ##", " ##   ##", " ##   ##", " ##  ## ", "######  ", ...E3],
  o: [...E3, "  ####  ", " ##  ## ", "##    ##", "##    ##", "##    ##", " ##  ## ", "  ####  ", ...E3],
  t: ["        ", "  ##    ", "  ##    ", "####### ", "  ##    ", "  ##    ", "  ##    ", "  ##    ", "  ##  ##", "   #### ", ...E3],
  r: [...E3, "### ### ", " #### ##", " ##     ", " ##     ", " ##     ", " ##     ", "####    ", ...E3],
  j: ["      ", "   ## ", "      ", "  ### ", "   ## ", "   ## ", "   ## ", "   ## ", "   ## ", "   ## ", "##  ##", " #### ", "      "],
  i: ["    ", " ## ", "    ", "### ", " ## ", " ## ", " ## ", " ## ", " ## ", "####", ...E3],
  c: [...E3, "  ##### ", " ##   ##", "##      ", "##      ", "##      ", " ##   ##", "  ##### ", ...E3],
  x: [...E3, "###  ###", " ##  ## ", "  ####  ", "   ##   ", "  ####  ", " ##  ## ", "###  ###", ...E3],
  u: [...E3, "###  ### ", " ##   ## ", " ##   ## ", " ##   ## ", " ##   ## ", " ##  ### ", "  ### ###", ...E3],
};
// pad every row of a glyph to the same width
for (const k of Object.keys(NAME_GLYPHS)) {
  const w = Math.max(...NAME_GLYPHS[k].map((r) => r.length));
  NAME_GLYPHS[k] = NAME_GLYPHS[k].map((r) => r.padEnd(w, " "));
}
const BASELINE = 3; // rows below the baseline (descenders)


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

function glyphShapes(ch: string, sx: number) {
  const loops = traceGlyph(NAME_GLYPHS[ch]);
  const outers = loops.filter((l) => area(l) > 0);
  const holes = loops.filter((l) => area(l) < 0);
  return outers.map((o) => {
    const shape = roundedPath(new Shape(), o, 0.42, sx);
    for (const h of holes) if (inside([h[0][0] + 0.5, h[0][1] + 0.01], o) || inside(h[0], o)) shape.holes.push(roundedPath(new Path(), h, 0.42, sx));
    return shape;
  });
}

function pixelWord(
  text: string,
  front: MeshLambertMaterial,
  side: MeshLambertMaterial,
  { gap = 1.2, depth = 1.6, bevel = 0.12 } = {},
) {
  const g = new Group();
  let x = 0;
  for (const ch of text) {
    if (ch === " ") {
      x += 3;
      continue;
    }
    const geo = new ExtrudeGeometry(glyphShapes(ch, 1), {
      depth,
      curveSegments: 5,
      bevelEnabled: true,
      bevelThickness: 0.18,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    const m = new Mesh(geo, [front, side]);
    m.castShadow = true;
    m.receiveShadow = true;
    m.position.x = x;
    g.add(m);
    x += NAME_GLYPHS[ch][0].length + gap;
  }
  return { group: g, width: x - gap };
}

function buildName(dark: boolean) {
  const front = new MeshLambertMaterial({ color: dark ? 0xfff1dc : 0xfff6ea });
  const side = new MeshLambertMaterial({ color: C.furDeep });
  const g = new Group();
  // "daphne" on top, "shu" underneath, right edges lined up
  const first = pixelWord("daphne", front, side);
  const second = pixelWord("shu", front, side);
  const LINE = 11; // rows between the two lines (keeps p's tail clear of h)
  first.group.position.y = LINE;
  second.group.position.x = first.width - second.width;
  g.add(first.group, second.group);
  const nameW = first.width;
  const stackH = LINE + 13;
  // Big "this way" arrow, almost level, as if hammered in by hand
  const arrowX = nameW + 3;
  const arrowHolder = new Group();
  const arrow = buildArrow(front, side);
  arrowHolder.add(arrow);
  arrowHolder.position.set(arrowX, BASELINE + 3.5, 0.4);
  arrowHolder.rotation.z = 0.06;
  arrowHolder.rotation.y = -0.08;
  const post = new Mesh(unitBox, mat(C.signPost));
  post.scale.set(1.1, BASELINE + 4.5, 0.9);
  post.position.set(arrowX + 5, (BASELINE + 3.5) / 2 - 0.5, 0.6);
  post.rotation.z = -0.03;
  post.castShadow = true;
  g.add(post, arrowHolder);
  return { group: g, arrow, width: arrowX + 13.6, height: stackH };
}

/* ---------------- Far backdrop: voxel mountains and clouds ---------------- */

/** One flat mountain range: a stepped random-walk skyline traced and rounded like the letters. */
function buildRange(rand: () => number, cols: number, maxH: number, cell: number, color: Color) {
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
  const loops = traceGlyph(rows).filter((l) => area(l) > 0);
  const shapes = loops.map((l) => roundedPath(new Shape(), l, 0.5, 1));
  const m = new Mesh(new ShapeGeometry(shapes, 4), new MeshBasicMaterial({ color, fog: false }));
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

  const hemi = new HemisphereLight(0xfff6e6, 0x5d7a55, 1.7);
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
    const bg = new Color(dark ? 0x1d2a20 : 0xa8cba0);
    scene.background = bg;
    scene.fog = new Fog(bg, 24, 85);
    hemi.intensity = dark ? 1.0 : 1.7;
    sun.intensity = dark ? 1.4 : 2.4;
    container.style.setProperty("--pw-bg", `#${bg.getHexString()}`);
  }
  applyTheme();
  darkQuery.addEventListener("change", applyTheme);

  // Layout: one pedestal ("spot") per section along x
  // Spot 0 is "home", on the grass in front of your name; spots 1.. are the
  // platforms, one per section.
  const GAP = 2.9;
  const FIRST = 5.6;
  const spotXs = [0, ...signs.map((_, i) => FIRST + i * GAP)];
  const heights = [0, ...signs.map((_, i) => [1.1, 2.3, 1.5, 2.9][i % 4])];
  const MIN_X = -7;
  const MAX_X = spotXs[spotXs.length - 1] + 5;
  const rand = rng(11);

  // Ground: voxel tiles with slight height and colour variation
  const x0 = Math.floor(MIN_X - 2);
  const x1 = Math.ceil(MAX_X + 2);
  const z0 = -6;
  const z1 = 7;
  const tiles = (x1 - x0) * (z1 - z0 + 1);
  const grassTiles = new InstancedMesh(unitBox, new MeshLambertMaterial(), tiles);
  grassTiles.receiveShadow = true;
  const m4 = new Matrix4();
  const col = new Color();
  let n = 0;
  for (let x = x0; x < x1; x++) {
    for (let z = z0; z <= z1; z++) {
      const h = 0.3 + Math.floor(rand() * 3) * 0.04;
      m4.makeScale(1, h, 1).setPosition(x + 0.5, h / 2 - 0.3, z);
      grassTiles.setMatrixAt(n, m4);
      grassTiles.setColorAt(n, col.setHex(C.grass[Math.floor(rand() * C.grass.length)]));
      n++;
    }
  }
  scene.add(grassTiles);
  const w = x1 - x0;
  scene.add(box(w, 0.5, z1 - z0 + 1, C.dirt, (x0 + x1) / 2, -0.55, (z0 + z1) / 2, false));
  scene.add(box(w, 0.5, z1 - z0 + 1, C.dirtDark, (x0 + x1) / 2, -1.05, (z0 + z1) / 2, false));

  // Groves: trees and bamboo clumped together behind the path
  const name = buildName(darkQuery.matches);
  const NAME_Z = -2.4;
  const NAME_LIFT = 0.3; // hovers just above the grass
  scene.add(name.group);
  // Sized in resize(): as big as fits the screen width, up to 1.75 units tall
  function fitName(visibleW: number) {
    const sc = Math.min(2.4 / name.height, (visibleW * 0.88) / name.width);
    name.group.scale.setScalar(sc);
    name.group.position.set(-(name.width * sc) / 2, NAME_LIFT, NAME_Z);
  }

  const groves: { x: number; kind: "tree" | "bamboo"; n: number }[] = [];
  for (let x = MIN_X - 2, k = 0; x < MAX_X + 2; k++) {
    groves.push({ x, kind: k % 2 ? "bamboo" : "tree", n: 3 + Math.floor(rand() * 3) });
    x += 4.2 + rand() * 2.5;
  }
  for (const gr of groves) {
    for (let i = 0; i < gr.n; i++) {
      const x = gr.x + (rand() - 0.5) * 2.2;
      const z = -3.2 - rand() * 2.2;
      const item = gr.kind === "tree" ? buildTree(rand) : buildBamboo(rand);
      item.position.set(gr.kind === "tree" ? Math.round(x * 2) / 2 : x, 0, z);
      if (gr.kind === "tree") item.scale.setScalar(0.85 + rand() * 0.35);
      scene.add(item);
    }
  }
  // Far backdrop
  const far = new Group();
  // Layered flat ranges, fading toward the sky colour the further back they are
  const sky = new Color(darkQuery.matches ? 0x1d2a20 : 0xa8cba0);
  const nearCol = new Color(darkQuery.matches ? 0x2c4a36 : 0x5f8f63);
  const LAYERS = 4;
  for (let L = 0; L < LAYERS; L++) {
    const t = L / (LAYERS - 1);
    const z = -14 - L * 12;
    const cell = 0.9 + L * 0.5;
    const span = (MAX_X - MIN_X + 40 + L * 30) / cell;
    const range = buildRange(rand, Math.ceil(span), 4 + Math.floor(L / 2), cell, nearCol.clone().lerp(sky, 0.15 + t * 0.7));
    range.position.set(MIN_X - 20 - L * 15, -0.6 - L * 0.2, z);
    range.renderOrder = -L;
    far.add(range);
  }
  const clouds: Group[] = [];
  for (let i = 0; i < 9; i++) {
    const c = buildCloud(rand);
    c.position.set(MIN_X - 12 + i * ((MAX_X - MIN_X + 24) / 9) + rand() * 2, 7 + rand() * 4, -20 - rand() * 8);
    far.add(c);
    clouds.push(c);
  }
  scene.add(far);

  // Pedestals with signs
  const signBoards = signs.map((s, i) => {
    const p = buildRockStack(heights[i + 1], rand);
    p.position.set(spotXs[i + 1], 0, 0);
    scene.add(p);
    const sign = buildPixelSign(s.label);
    sign.group.position.set(spotXs[i + 1], heights[i + 1] + 0.85, -0.3);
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
    x: reduceMotion ? spotXs[0] : MIN_X - 1,
    base: reduceMotion ? heights[0] : 0, // height of what the panda stands on
    y: reduceMotion ? heights[0] : 0,
    facing: 1,
    yaw: 0,
    squash: 0,
    nextBlink: 2,
    blinkUntil: 0,
    hop: null as null | { fromX: number; toX: number; fromY: number; toY: number; t: number; height: number },
    queued: 0,
    shownPrompt: -2,
  };

  let hovering = false;
  let inView = true;

  function hopTo(x: number, y: number, height: number) {
    if (x !== state.x) state.facing = Math.sign(x - state.x);
    state.hop = { fromX: state.x, toX: x, fromY: state.base, toY: y, t: -CROUCH, height };
  }

  function step(dir: number) {
    if (state.hop) {
      state.queued = dir;
      return;
    }
    const next = Math.max(0, Math.min(spotXs.length - 1, state.spot + dir));
    if (next === state.spot) {
      state.facing = dir;
      hopTo(state.x, state.base, 0.45); // little bump at the ends
      return;
    }
    state.spot = next;
    hopTo(spotXs[next], heights[next], 0.55 + Math.abs(heights[next] - state.base) * 0.35);
  }

  if (!reduceMotion) setTimeout(() => hopTo(spotXs[0], heights[0], 1.4), 350);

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
      if (!state.hop) hopTo(state.x, state.base, 0.7);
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
    fitName(2 * tanV * camera.aspect * (camera.userData.dist - NAME_Z));
    // Leave the top part of the scene clear for the text overlay
    const overlay = container.querySelector<HTMLElement>(".pw-overlay");
    camera.userData.reserve = overlay ? Math.min(0.6, (overlay.offsetHeight + 24) / h) : 0;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  /* ---- Animation ---- */
  let last = performance.now();
  let time = 0;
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
        const p = Math.min(1, hop.t / HOP_TIME);
        state.x = hop.fromX + (hop.toX - hop.fromX) * ease(p);
        state.y = hop.fromY + (hop.toY - hop.fromY) * p + Math.sin(Math.PI * p) * hop.height;
        air = Math.sin(Math.PI * p);
        rising = Math.cos(Math.PI * p);
        if (p >= 1) {
          state.x = hop.toX;
          state.y = state.base = hop.toY;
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
    const focus = Math.max(0, Math.min(MAX_X - 3, state.x));
    camX.v += (focus - camX.v) * Math.min(1, dt * 4);
    // Front-on: straight down the z axis, only slightly above the ground
    // Put the middle of the name/ground band in the middle of the space under the overlay
    const reserve = camera.userData.reserve as number;
    const D = dist - NAME_Z;
    const halfH = D * Math.tan((camera.fov * Math.PI) / 360);
    const lookY = 0.75 + reserve * halfH * 0.75;
    camera.position.set(camX.v, 1.6 + reserve * halfH * 0.5, dist);
    camera.lookAt(camX.v, lookY, NAME_Z);
    sun.position.set(camX.v - 5, 10, 7);
    sun.target.position.set(camX.v, 0, 0);

    const resting = !state.hop && Math.abs(state.x - spotXs[state.spot]) < 0.01;
    signBoards.forEach((b, i) => b.update(i + 1 === litSpot && !state.hop ? 1 : 0, dt));
    setPrompt(resting && state.spot > 0 ? state.spot - 1 : -1);

    if (!reduceMotion) name.group.position.y = NAME_LIFT + Math.sin(time * 1.4) * 0.04;
    if (!reduceMotion) name.arrow.position.x = Math.max(0, Math.sin(time * 3)) * 0.9;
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
