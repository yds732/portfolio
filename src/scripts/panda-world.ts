// A small side-on 3D scene in a blocky voxel style: a red panda hops between
// wooden pedestals, one per section of the page, each with a signpost.
// Everything is built from boxes in code, so there are no model files.

import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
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

function buildPedestal(h: number, rand: () => number) {
  const g = new Group();
  // pillar
  g.add(box(1.0, h - 0.16, 0.8, C.pillar, 0, (h - 0.16) / 2, 0));
  // planked top
  const plankW = 1.9;
  const rows = 4;
  for (let i = 0; i < rows; i++) {
    const d = 1.3 / rows;
    g.add(box(plankW, 0.16, d - 0.01, C.plank[(i + Math.floor(rand() * 3)) % 3], 0, h - 0.08, -0.65 + d * (i + 0.5)));
  }
  // grass creeping up the base
  for (let k = 0; k < 4; k++) {
    const gh = 0.15 + rand() * 0.35;
    const side = k % 2 ? 1 : -1;
    g.add(box(0.18, gh, 0.12, C.leaf[k % 4], (rand() - 0.5) * 0.9, gh / 2, side * 0.42, false));
  }
  return g;
}

function textTexture(label: string, lit: boolean) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = lit ? "#fbe7c0" : "#c9c6c1";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = lit ? "#3a2414" : "#6f6b66";
  ctx.font = "800 72px Inter, ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, c.width / 2, c.height / 2 + 4);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let glowTex: CanvasTexture | null = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,214,140,1)");
  g.addColorStop(0.45, "rgba(255,190,100,0.45)");
  g.addColorStop(1, "rgba(255,170,80,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = new CanvasTexture(c);
  return glowTex;
}

const UNLIT_WOOD = new Color(0x8f8a84);
const LIT_WOOD = new Color(C.signWood);

/** A board that floats, still, above a platform. Starts grey and unlit. */
function buildSign(label: string) {
  const g = new Group();
  const glow = new Mesh(
    new PlaneGeometry(3.2, 1.6),
    new MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
  );
  glow.position.z = -0.12;
  const boardMat = new MeshLambertMaterial({ color: UNLIT_WOOD.clone(), emissive: 0xffa040, emissiveIntensity: 0 });
  const board = new Mesh(unitBox, boardMat);
  board.scale.set(1.5, 0.5, 0.12);
  board.castShadow = true;
  const unlitFace = new Mesh(new PlaneGeometry(1.38, 0.4), new MeshBasicMaterial({ map: textTexture(label, false) }));
  const litFace = new Mesh(
    new PlaneGeometry(1.38, 0.4),
    new MeshBasicMaterial({ map: textTexture(label, true), transparent: true, opacity: 0 }),
  );
  unlitFace.position.z = 0.061;
  litFace.position.z = 0.062;
  g.add(glow, board, unlitFace, litFace);

  let level = 0;
  return {
    group: g,
    /** ease the sign toward lit (1) or unlit (0) */
    update(target: number, dt: number) {
      level += (target - level) * Math.min(1, dt * (target > level ? 14 : 5));
      boardMat.color.copy(UNLIT_WOOD).lerp(LIT_WOOD, level);
      boardMat.emissiveIntensity = level * 0.35;
      (litFace.material as MeshBasicMaterial).opacity = level;
      (glow.material as MeshBasicMaterial).opacity = level * 0.9;
    },
  };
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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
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
    scene.fog = new Fog(bg, 18, 36);
    hemi.intensity = dark ? 1.0 : 1.7;
    sun.intensity = dark ? 1.4 : 2.4;
    container.style.setProperty("--pw-bg", `#${bg.getHexString()}`);
  }
  applyTheme();
  darkQuery.addEventListener("change", applyTheme);

  // Layout: one pedestal ("spot") per section along x
  const GAP = 5.2;
  const spotXs = signs.map((_, i) => i * GAP);
  const heights = signs.map((_, i) => [0.7, 1.0, 0.8, 1.1][i % 4]);
  const MIN_X = -5;
  const MAX_X = spotXs[spotXs.length - 1] + 5;
  const rand = rng(11);

  // Ground: voxel tiles with slight height and colour variation
  const x0 = Math.floor(MIN_X - 2);
  const x1 = Math.ceil(MAX_X + 2);
  const z0 = -5;
  const z1 = 2;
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

  // Trees, bamboo and rocks behind; a few rocks in front
  for (let x = MIN_X - 1; x < MAX_X + 1; x += 1.8 + rand() * 1.6) {
    const pick = rand();
    const back = -2.4 - rand() * 2.2;
    if (pick < 0.45) {
      const t = buildTree(rand);
      t.position.set(Math.round(x * 2) / 2, 0, back);
      scene.add(t);
    } else if (pick < 0.85) {
      const b = buildBamboo(rand);
      b.position.set(x, 0, back + 0.5);
      scene.add(b);
    }
    if (rand() < 0.45 && spotXs.every((sx) => Math.abs(sx - x) > 1.6)) {
      const r = buildRock(rand);
      r.position.set(x + rand(), 0, 1.3 + rand() * 0.5);
      r.rotation.y = (rand() - 0.5) * 0.6;
      scene.add(r);
    }
  }

  // Pedestals with signs
  const signBoards = signs.map((s, i) => {
    const p = buildPedestal(heights[i], rand);
    p.position.set(spotXs[i], 0, 0);
    scene.add(p);
    const sign = buildSign(s.label);
    sign.group.position.set(spotXs[i], heights[i] + 1.25, -0.35);
    scene.add(sign.group);
    return sign;
  });
  let litSpot = reduceMotion ? 0 : -1;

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
    hopTo(spotXs[next], heights[next], 0.9);
  }

  if (!reduceMotion) setTimeout(() => hopTo(spotXs[0], heights[0], 1.4), 350);

  const openSign = (i: number) => {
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
      openSign(state.spot);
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

  prompt.querySelector("button")?.addEventListener("click", () => openSign(state.spot));

  /* ---- Layout ---- */
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.userData.dist = w < 640 ? 13 : 9.5;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  /* ---- Animation ---- */
  let last = performance.now();
  let time = 0;
  let raf = 0;
  const camX = { v: spotXs[0] };

  function setPrompt(i: number) {
    if (i === state.shownPrompt) return;
    state.shownPrompt = i;
    prompt.hidden = i < 0;
    const label = prompt.querySelector("[data-label]");
    if (label && i >= 0) label.textContent = signs[i].label;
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
            ding();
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

    head.rotation.y += ((state.hop ? 0 : -0.3) - head.rotation.y) * Math.min(1, dt * 6);
    head.rotation.z = air > 0 ? -rising * 0.15 : Math.sin(time * 1.3) * 0.03;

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
    const focus = Math.max(MIN_X + 3, Math.min(MAX_X - 3, state.x));
    camX.v += (focus - camX.v) * Math.min(1, dt * 4);
    // Front-on: straight down the z axis, only slightly above the ground
    camera.position.set(camX.v, 1.9, dist);
    camera.lookAt(camX.v, 1.1, 0);
    sun.position.set(camX.v - 5, 10, 7);
    sun.target.position.set(camX.v, 0, 0);

    const resting = !state.hop && Math.abs(state.x - spotXs[state.spot]) < 0.01;
    signBoards.forEach((b, i) => b.update(i === litSpot && !state.hop ? 1 : 0, dt));
    setPrompt(resting ? state.spot : -1);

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
    renderer.dispose();
  };
}
