// A small side-on 3D scene: a low-poly red panda that walks along one line
// (left/right) past signposts that link to sections of the page.
// Everything is built from primitives in code, so there are no model files.

import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  CanvasTexture,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from "three";

export type Sign = { label: string; href: string };

type Options = {
  container: HTMLElement;
  prompt: HTMLElement; // element shown when the panda stands at a sign
  signs: Sign[];
};

const PALETTE = {
  fur: 0xc8511f,
  furLight: 0xe58a3c,
  tailRing: 0xf0c28a,
  white: 0xfaf3e8,
  dark: 0x2a1812,
  eye: 0x120c0a,
  grass: 0x8cbf5a,
  grassDark: 0x6fa246,
  dirt: 0x9a6b45,
  path: 0xd8b98a,
  trunk: 0x7a4e2d,
  leaf: [0x5f9e48, 0x77b552, 0x4f8a3d],
  bamboo: 0x9ccf5e,
  bambooNode: 0x6f9e3a,
  rock: 0xa9a49a,
  wood: 0xb07a4a,
  woodDark: 0x80552f,
};

const mats = new Map<number, MeshLambertMaterial>();
function mat(color: number) {
  let m = mats.get(color);
  if (!m) {
    m = new MeshLambertMaterial({ color, flatShading: true });
    mats.set(color, m);
  }
  return m;
}

const smoothMats = new Map<number, MeshLambertMaterial>();
function smoothMat(color: number) {
  let m = smoothMats.get(color);
  if (!m) {
    m = new MeshLambertMaterial({ color });
    smoothMats.set(color, m);
  }
  return m;
}

function smooth(geo: BufferGeometry, color: number, shadow = true) {
  const m = new Mesh(geo, smoothMat(color));
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function mesh(geo: BufferGeometry, color: number, shadow = true) {
  const m = new Mesh(geo, mat(color));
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

/* ---------------- Red panda ---------------- */

function buildPanda() {
  const root = new Group(); // moved along x, rotated to face
  const body = new Group(); // bobs while walking
  root.add(body);

  const torso = smooth(new SphereGeometry(0.5, 24, 16), PALETTE.fur);
  torso.scale.set(1.4, 0.7, 0.68);
  torso.position.y = 0.78;
  body.add(torso);

  const belly = smooth(new SphereGeometry(0.5, 24, 16), PALETTE.dark);
  belly.scale.set(1.15, 0.45, 0.58);
  belly.position.y = 0.62;
  body.add(belly);

  // Head
  const head = new Group();
  head.position.set(0.74, 1.16, 0);
  head.scale.setScalar(1.1);
  body.add(head);

  const skull = smooth(new SphereGeometry(0.42, 24, 16), PALETTE.fur);
  skull.scale.set(0.95, 0.88, 1.08);
  head.add(skull);

  const muzzle = smooth(new SphereGeometry(0.19, 24, 16), PALETTE.white);
  muzzle.scale.set(1.1, 0.78, 1.15);
  muzzle.position.set(0.32, -0.12, 0);
  head.add(muzzle);

  const nose = smooth(new SphereGeometry(0.065, 24, 16), PALETTE.eye, false);
  nose.position.set(0.52, -0.06, 0);
  head.add(nose);

  const eyes: Mesh[] = [];
  for (const s of [-1, 1]) {
    const cheek = smooth(new SphereGeometry(0.15, 24, 16), PALETTE.white, false);
    cheek.scale.set(0.8, 0.75, 0.6);
    cheek.position.set(0.2, -0.14, 0.27 * s);
    head.add(cheek);

    const brow = smooth(new SphereGeometry(0.07, 24, 16), PALETTE.white, false);
    brow.scale.set(0.8, 0.6, 1.2);
    brow.position.set(0.3, 0.15, 0.17 * s);
    head.add(brow);

    const tear = smooth(new SphereGeometry(0.06, 24, 16), PALETTE.dark, false);
    tear.scale.set(0.6, 1.6, 0.6);
    tear.position.set(0.33, -0.08, 0.22 * s);
    tear.rotation.z = 0.5;
    head.add(tear);

    const eye = smooth(new SphereGeometry(0.058, 8, 6), PALETTE.eye, false);
    eye.position.set(0.345, 0.03, 0.165 * s);
    head.add(eye);
    eyes.push(eye);

    const shine = new Mesh(new SphereGeometry(0.018, 6, 4), new MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(0.04, 0.02, 0.01 * s + 0.02);
    eye.add(shine);

    const ear = new Group();
    ear.position.set(-0.06, 0.32, 0.25 * s);
    ear.rotation.x = -0.45 * s;
    const outer = smooth(new ConeGeometry(0.14, 0.26, 16), PALETTE.white);
    const inner = smooth(new ConeGeometry(0.095, 0.2, 16), PALETTE.dark, false);
    inner.position.set(0.045, -0.02, 0);
    ear.add(outer, inner);
    head.add(ear);
  }

  // Legs, pivoting at the hip/shoulder
  const legs: Group[] = [];
  for (const [x, z] of [
    [0.44, 0.17],
    [0.44, -0.17],
    [-0.44, 0.17],
    [-0.44, -0.17],
  ]) {
    const pivot = new Group();
    pivot.position.set(x, 0.64, z);
    const geo = new CylinderGeometry(0.075, 0.062, 0.62, 12);
    geo.translate(0, -0.31, 0);
    const leg = smooth(geo, PALETTE.dark);
    const paw = smooth(new SphereGeometry(0.1, 24, 16), PALETTE.dark);
    paw.scale.set(0.95, 0.45, 0.75);
    paw.position.set(0.04, -0.6, 0);
    pivot.add(leg, paw);
    body.add(pivot);
    legs.push(pivot);
  }

  // Tail: a chain of chunky rings that curls up and sways
  const tail: Mesh[] = [];
  const tailCount = 11;
  for (let i = 0; i < tailCount; i++) {
    const r = 0.15 + Math.sin((i / (tailCount - 1)) * Math.PI) * 0.06 - i * 0.006;
    const seg = smooth(new SphereGeometry(r, 24, 16), Math.floor(i / 2) % 2 ? PALETTE.tailRing : PALETTE.furLight);
    body.add(seg);
    tail.push(seg);
  }
  tail[tailCount - 1].material = smoothMat(PALETTE.dark);

  root.traverse((o) => ((o as Mesh).isMesh ? ((o as Mesh).castShadow = true) : null));

  return { root, body, head, legs, tail, eyes };
}

/* ---------------- Scenery ---------------- */

function buildTree(rand: () => number) {
  const g = new Group();
  const h = 1.2 + rand() * 0.8;
  const trunk = smooth(new CylinderGeometry(0.1, 0.16, h, 10), PALETTE.trunk);
  trunk.position.y = h / 2;
  g.add(trunk);
  const blobs = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < blobs; i++) {
    const r = 0.7 - i * 0.12 + rand() * 0.2;
    const leaf = smooth(new IcosahedronGeometry(r, 3), PALETTE.leaf[Math.floor(rand() * 3)]);
    leaf.position.set((rand() - 0.5) * 0.5, h + i * 0.55, (rand() - 0.5) * 0.4);
    leaf.rotation.set(rand() * 3, rand() * 3, 0);
    g.add(leaf);
  }
  return g;
}

function buildBamboo(rand: () => number) {
  const g = new Group();
  const stalks = 3 + Math.floor(rand() * 3);
  for (let s = 0; s < stalks; s++) {
    const stalk = new Group();
    const h = 1.8 + rand() * 1.6;
    const seg = 0.45;
    for (let y = 0; y < h; y += seg) {
      const piece = mesh(new CylinderGeometry(0.055, 0.06, seg - 0.04, 5), PALETTE.bamboo);
      piece.position.y = y + seg / 2;
      const node = mesh(new CylinderGeometry(0.072, 0.072, 0.05, 5), PALETTE.bambooNode, false);
      node.position.y = y + seg;
      stalk.add(piece, node);
    }
    for (let k = 0; k < 3; k++) {
      const leaf = mesh(new ConeGeometry(0.06, 0.45, 3), PALETTE.leaf[k % 3], false);
      leaf.position.set(0.15 * (k % 2 ? 1 : -1), h - k * 0.35, 0);
      leaf.rotation.z = (k % 2 ? -1 : 1) * 1.1;
      stalk.add(leaf);
    }
    stalk.position.set((rand() - 0.5) * 0.7, 0, (rand() - 0.5) * 0.5);
    stalk.rotation.z = (rand() - 0.5) * 0.12;
    g.add(stalk);
  }
  return g;
}

function buildRock(rand: () => number) {
  const r = mesh(new DodecahedronGeometry(0.2 + rand() * 0.28, 1), PALETTE.rock);
  r.scale.y = 0.6 + rand() * 0.3;
  r.rotation.set(rand(), rand() * 3, rand());
  return r;
}

function textTexture(label: string, dark: boolean) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = dark ? "#d9b583" : "#f3dcb4";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#3a2414";
  ctx.font = "700 76px Inter, ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, c.width / 2, c.height / 2 + 4);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildSign(label: string, dark: boolean) {
  const g = new Group();
  const post = mesh(new BoxGeometry(0.14, 1.5, 0.14), PALETTE.woodDark);
  post.position.set(0, 0.75, -0.14);
  const board = mesh(new BoxGeometry(1.7, 0.66, 0.12), PALETTE.wood);
  board.position.y = 1.45;
  const face = new Mesh(new PlaneGeometry(1.56, 0.54), new MeshBasicMaterial({ map: textTexture(label, dark) }));
  face.position.set(0, 1.45, 0.065);
  g.add(post, board, face);
  return g;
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
  const camera = new PerspectiveCamera(32, 2, 0.1, 80);

  const hemi = new HemisphereLight(0xfff4e0, 0x7a6a50, 1.6);
  scene.add(hemi);
  const sun = new DirectionalLight(0xfff0d6, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -6;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  function applyTheme() {
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#fafaf7";
    const c = new Color(bg);
    scene.background = c;
    scene.fog = new Fog(c, 16, 34);
    const dark = darkQuery.matches;
    hemi.intensity = dark ? 0.9 : 1.6;
    sun.intensity = dark ? 1.3 : 2.2;
  }
  applyTheme();
  darkQuery.addEventListener("change", applyTheme);

  // World layout along x
  // Each section is a "spot" the panda hops between; its sign stands just behind.
  const GAP = 5.5;
  const spotXs = signs.map((_, i) => i * GAP);
  const MIN_X = -5;
  const MAX_X = spotXs[spotXs.length - 1] + 5;
  const islandW = MAX_X - MIN_X + 4;
  const islandCx = (MIN_X + MAX_X) / 2;

  // Ground: a chunky diorama slab
  const dirt = mesh(new BoxGeometry(islandW, 1.4, 7.5), PALETTE.dirt, false);
  dirt.position.set(islandCx, -0.85, -1.2);
  const grass = mesh(new BoxGeometry(islandW + 0.1, 0.3, 7.6), PALETTE.grass, false);
  grass.position.set(islandCx, -0.15, -1.2);
  const path = mesh(new BoxGeometry(islandW + 0.12, 0.3, 1.3), PALETTE.path, false);
  path.position.set(islandCx, -0.14, 0);
  scene.add(dirt, grass, path);

  const rand = rng(7);
  for (let x = MIN_X - 1; x < MAX_X + 1; x += 1.6 + rand() * 1.6) {
    const pick = rand();
    const back = -2.2 - rand() * 2.6;
    if (pick < 0.45) {
      const t = buildTree(rand);
      t.position.set(x, 0, back);
      scene.add(t);
    } else if (pick < 0.8) {
      const b = buildBamboo(rand);
      b.position.set(x, 0, back + 0.6);
      scene.add(b);
    }
    if (rand() < 0.5) {
      const r = buildRock(rand);
      r.position.set(x + rand(), 0.05, 1.2 + rand() * 0.8);
      scene.add(r);
    }
    for (let k = 0; k < 2; k++) {
      const tuft = mesh(new ConeGeometry(0.08, 0.28, 3), PALETTE.grassDark, false);
      tuft.position.set(x + rand() * 1.5, 0.12, (rand() < 0.5 ? -1 : 1) * (0.9 + rand() * 1.2));
      scene.add(tuft);
    }
  }

  const signGroups = signs.map((s, i) => {
    const g = buildSign(s.label, darkQuery.matches);
    g.position.set(spotXs[i] + 1.3, 0, -1.4);
    scene.add(g);
    return g;
  });

  const panda = buildPanda();
  scene.add(panda.root);

  /* ---- State & input ---- */
  const HOP_TIME = 0.55; // seconds in the air between spots
  const CROUCH = 0.09; // wind-up before take-off
  const state = {
    spot: 0,
    x: reduceMotion ? spotXs[0] : MIN_X - 1,
    y: 0,
    facing: 1,
    yaw: 0,
    squash: 0,
    nextBlink: 2,
    blinkUntil: 0,
    hop: null as null | { from: number; to: number; t: number; height: number },
    queued: 0,
    shownPrompt: -2,
  };

  let hovering = false;
  let inView = true;

  function hopTo(x: number, height = 1.4) {
    state.facing = x === state.x ? state.facing : Math.sign(x - state.x);
    state.hop = { from: state.x, to: x, t: -CROUCH, height };
  }

  function step(dir: number) {
    if (state.hop) {
      state.queued = dir; // remember one press made mid-hop
      return;
    }
    const next = Math.max(0, Math.min(spotXs.length - 1, state.spot + dir));
    if (next === state.spot) {
      hopTo(state.x, 0.5); // bump at the ends
      state.facing = dir;
      return;
    }
    state.spot = next;
    hopTo(spotXs[next], 1.1 + Math.abs(spotXs[next] - state.x) * 0.06);
  }

  // Intro: hop in from the left to the first sign
  if (!reduceMotion) setTimeout(() => hopTo(spotXs[0], 1.3), 350);

  const openSign = (i: number) => {
    const target = document.querySelector(signs[i].href);
    target?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

  const typing = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  };

  const keydown = (e: KeyboardEvent) => {
    if (!inView || typing(e) || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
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
    const rect = canvas.getBoundingClientRect();
    screenPos.set(state.x, 0.9, 0).project(camera);
    const px = ((screenPos.x + 1) / 2) * rect.width;
    const dx = e.clientX - rect.left - px;
    if (Math.abs(dx) < Math.max(40, rect.width * 0.06)) {
      if (!state.hop) hopTo(state.x, 0.8); // a happy hop on the spot
    } else step(Math.sign(dx));
  });

  const promptBtn = prompt.querySelector("button");
  promptBtn?.addEventListener("click", () => openSign(state.spot));

  /* ---- Layout ---- */
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.userData.dist = w < 640 ? 13 : 10;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  /* ---- Animation ---- */
  let last = performance.now();
  let time = 0;
  let raf = 0;
  const camX = { v: reduceMotion ? spotXs[0] : spotXs[0] - 1 };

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
    let air = 0; // 0 on the ground, up to 1 mid-flight
    let rising = 0;

    const hop = state.hop;
    if (hop) {
      hop.t += dt;
      if (hop.t < 0) {
        state.squash = 0.7 * (1 + hop.t / CROUCH); // crouch before take-off
      } else {
        const p = Math.min(1, hop.t / HOP_TIME);
        state.x = hop.from + (hop.to - hop.from) * ease(p);
        state.y = Math.sin(Math.PI * p) * hop.height;
        air = Math.sin(Math.PI * p);
        rising = Math.cos(Math.PI * p); // +1 going up, -1 coming down
        if (p >= 1) {
          state.x = hop.to;
          state.y = 0;
          state.hop = null;
          state.squash = 1; // land
          if (state.queued) {
            const q = state.queued;
            state.queued = 0;
            setTimeout(() => step(q), 70);
          }
        }
      }
    }
    if (!state.hop || state.hop.t >= 0) state.squash = Math.max(0, state.squash - dt * 6);

    // Facing: profile while hopping, turned toward the camera when resting
    const turnIn = state.hop ? 0 : 0.5;
    const targetYaw = state.facing > 0 ? -turnIn : -Math.PI + turnIn;
    state.yaw += (targetYaw - state.yaw) * Math.min(1, dt * 9);

    root.position.set(state.x, state.y, 0);
    root.rotation.y = state.yaw;

    // Pose: legs stretch back on take-off, reach forward to land
    const crouching = state.hop && state.hop.t < 0;
    const reach = air > 0 ? rising * 0.9 : 0;
    legs[0].rotation.z = legs[1].rotation.z = crouching ? 0.35 : -reach * 0.8 + (air ? 0.3 : 0);
    legs[2].rotation.z = legs[3].rotation.z = crouching ? -0.35 : reach * 0.9 - (air ? 0.2 : 0);
    body.rotation.z = air > 0 ? rising * 0.28 : 0;

    const breathe = Math.sin(time * 2.2) * 0.01;
    const sq = state.squash * 0.2;
    body.scale.set(1 + sq * 0.8 - air * 0.06, 1 - sq + air * 0.08, 1 + sq * 0.5);
    body.position.y = breathe - sq * 0.12;

    head.rotation.y += ((state.hop ? 0 : -0.35) - head.rotation.y) * Math.min(1, dt * 6);
    head.rotation.z = air > 0 ? -rising * 0.15 : Math.sin(time * 1.3) * 0.03;

    // Blink
    if (time > state.nextBlink) {
      state.blinkUntil = time + 0.12;
      state.nextBlink = time + 2.5 + Math.random() * 3;
    }
    for (const e of eyes) e.scale.y = time < state.blinkUntil ? 0.15 : 1;

    // Tail: streams out behind in the air, curls and sways at rest
    let tx = -0.6;
    let ty = 0.84;
    let a = -0.25 - rising * 0.35 * air;
    const sway = reduceMotion ? 0 : 1;
    for (let i = 0; i < tail.length; i++) {
      const seg = tail[i];
      seg.position.set(tx, ty, Math.sin(time * 2.4 - i * 0.5) * 0.035 * i * sway * (1 - air));
      const stepLen = 0.15 - i * 0.004;
      a += (0.07 + Math.sin(time * 3 - i * 0.5) * 0.04 * sway) * (1 - air * 0.6);
      tx -= Math.cos(a) * stepLen;
      ty += Math.sin(a) * stepLen * 0.85;
    }

    // Camera glides after the panda on x only
    const dist = camera.userData.dist as number;
    const focus = Math.max(MIN_X + 3, Math.min(MAX_X - 3, state.x + 0.6));
    camX.v += (focus - camX.v) * Math.min(1, dt * 4);
    camera.position.set(camX.v + 1.2, 2.9 + dist * 0.12, dist);
    camera.lookAt(camX.v, 0.95, 0);
    sun.position.set(camX.v - 5, 10, 7);
    sun.target.position.set(camX.v, 0, 0);

    // The sign of the current spot wiggles and its button shows while resting
    const resting = !state.hop && Math.abs(state.x - spotXs[state.spot]) < 0.01;
    signGroups.forEach((g, i) => {
      g.rotation.z = resting && i === state.spot ? Math.sin(time * 5) * 0.015 : 0;
    });
    setPrompt(resting ? state.spot : -1);

    renderer.render(scene, camera);
  }

  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!inView && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }, { threshold: 0.15 });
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

