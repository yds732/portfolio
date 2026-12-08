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

  const torso = mesh(new IcosahedronGeometry(0.5, 1), PALETTE.fur);
  torso.scale.set(1.35, 0.82, 0.82);
  torso.position.y = 0.78;
  body.add(torso);

  const belly = mesh(new IcosahedronGeometry(0.5, 1), PALETTE.dark);
  belly.scale.set(1.12, 0.55, 0.7);
  belly.position.y = 0.62;
  body.add(belly);

  // Head
  const head = new Group();
  head.position.set(0.74, 1.16, 0);
  head.scale.setScalar(1.18);
  body.add(head);

  const skull = mesh(new IcosahedronGeometry(0.42, 1), PALETTE.fur);
  skull.scale.set(0.95, 0.88, 1.08);
  head.add(skull);

  const muzzle = mesh(new IcosahedronGeometry(0.19, 1), PALETTE.white);
  muzzle.scale.set(1.1, 0.78, 1.15);
  muzzle.position.set(0.32, -0.12, 0);
  head.add(muzzle);

  const nose = mesh(new IcosahedronGeometry(0.065, 0), PALETTE.eye, false);
  nose.position.set(0.52, -0.06, 0);
  head.add(nose);

  const eyes: Mesh[] = [];
  for (const s of [-1, 1]) {
    const cheek = mesh(new IcosahedronGeometry(0.15, 1), PALETTE.white, false);
    cheek.scale.set(0.8, 0.75, 0.6);
    cheek.position.set(0.2, -0.14, 0.27 * s);
    head.add(cheek);

    const brow = mesh(new IcosahedronGeometry(0.07, 0), PALETTE.white, false);
    brow.scale.set(0.8, 0.6, 1.2);
    brow.position.set(0.3, 0.15, 0.17 * s);
    head.add(brow);

    const tear = mesh(new IcosahedronGeometry(0.06, 0), PALETTE.dark, false);
    tear.scale.set(0.6, 1.6, 0.6);
    tear.position.set(0.33, -0.08, 0.22 * s);
    tear.rotation.z = 0.5;
    head.add(tear);

    const eye = mesh(new SphereGeometry(0.058, 8, 6), PALETTE.eye, false);
    eye.position.set(0.345, 0.03, 0.165 * s);
    head.add(eye);
    eyes.push(eye);

    const shine = new Mesh(new SphereGeometry(0.018, 6, 4), new MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(0.04, 0.02, 0.01 * s + 0.02);
    eye.add(shine);

    const ear = new Group();
    ear.position.set(-0.06, 0.32, 0.25 * s);
    ear.rotation.x = -0.45 * s;
    const outer = mesh(new ConeGeometry(0.16, 0.26, 4), PALETTE.white);
    const inner = mesh(new ConeGeometry(0.11, 0.2, 4), PALETTE.dark, false);
    inner.position.set(0.045, -0.02, 0);
    ear.add(outer, inner);
    head.add(ear);
  }

  // Legs, pivoting at the hip/shoulder
  const legs: Group[] = [];
  for (const [x, z] of [
    [0.42, 0.22],
    [0.42, -0.22],
    [-0.42, 0.22],
    [-0.42, -0.22],
  ]) {
    const pivot = new Group();
    pivot.position.set(x, 0.64, z);
    const geo = new CylinderGeometry(0.12, 0.1, 0.62, 6);
    geo.translate(0, -0.31, 0);
    const leg = mesh(geo, PALETTE.dark);
    const paw = mesh(new IcosahedronGeometry(0.1, 0), PALETTE.dark);
    paw.scale.set(1.3, 0.6, 1);
    paw.position.set(0.04, -0.6, 0);
    pivot.add(leg, paw);
    body.add(pivot);
    legs.push(pivot);
  }

  // Tail: a chain of chunky rings that curls up and sways
  const tail: Mesh[] = [];
  const tailCount = 8;
  for (let i = 0; i < tailCount; i++) {
    const r = 0.19 + Math.sin((i / (tailCount - 1)) * Math.PI) * 0.08 - i * 0.01;
    const seg = mesh(new IcosahedronGeometry(r, 1), i % 2 ? PALETTE.tailRing : PALETTE.furLight);
    body.add(seg);
    tail.push(seg);
  }
  tail[tailCount - 1].material = mat(PALETTE.dark);

  root.traverse((o) => ((o as Mesh).isMesh ? ((o as Mesh).castShadow = true) : null));

  return { root, body, head, legs, tail, eyes };
}

/* ---------------- Scenery ---------------- */

function buildTree(rand: () => number) {
  const g = new Group();
  const h = 1.2 + rand() * 0.8;
  const trunk = mesh(new CylinderGeometry(0.12, 0.2, h, 5), PALETTE.trunk);
  trunk.position.y = h / 2;
  g.add(trunk);
  const blobs = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < blobs; i++) {
    const r = 0.7 - i * 0.12 + rand() * 0.2;
    const leaf = mesh(new IcosahedronGeometry(r, 0), PALETTE.leaf[Math.floor(rand() * 3)]);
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
  const r = mesh(new DodecahedronGeometry(0.25 + rand() * 0.35, 0), PALETTE.rock);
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
  const START_X = -4;
  const signXs = signs.map((_, i) => 4 + i * 7);
  const MIN_X = -9;
  const MAX_X = signXs[signXs.length - 1] + 5;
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
    g.position.set(signXs[i], 0, -1.5);
    scene.add(g);
    return g;
  });

  const panda = buildPanda();
  scene.add(panda.root);

  /* ---- State & input ---- */
  const state = {
    x: reduceMotion ? START_X : START_X - 5,
    vx: 0,
    y: 0,
    vy: 0,
    facing: 1,
    yaw: 0,
    phase: 0,
    squash: 0,
    introUntil: reduceMotion ? 0 : 1.6,
    nextBlink: 2,
    blinkUntil: 0,
    nearSign: -1,
  };

  const keys = { left: false, right: false };
  let pointerDir = 0;
  let hovering = false;
  let inView = true;

  const jump = () => {
    if (state.y <= 0.001) state.vy = 5.2;
  };

  const openSign = (i: number) => {
    const target = document.querySelector(signs[i].href);
    target?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

  const typing = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  };

  const onKey = (e: KeyboardEvent, down: boolean) => {
    if (!inView || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") keys.left = down;
    else if (k === "arrowright" || k === "d") keys.right = down;
    else if (down && (k === " " || k === "arrowup" || k === "w")) {
      // Only take over space / up when the person is interacting with the scene,
      // so normal page scrolling keeps working.
      if (!hovering && document.activeElement !== container) return;
      e.preventDefault();
      jump();
      return;
    } else if (down && k === "enter" && state.nearSign >= 0 && (hovering || document.activeElement === container)) {
      openSign(state.nearSign);
      return;
    } else return;
    if (down) state.introUntil = 0;
  };
  const keydown = (e: KeyboardEvent) => onKey(e, true);
  const keyup = (e: KeyboardEvent) => onKey(e, false);
  addEventListener("keydown", keydown);
  addEventListener("keyup", keyup);
  addEventListener("blur", () => (keys.left = keys.right = false));

  const canvas = renderer.domElement;
  const screenPos = new Vector3();
  canvas.addEventListener("pointerenter", () => (hovering = true));
  canvas.addEventListener("pointerleave", () => {
    hovering = false;
    pointerDir = 0;
  });
  canvas.addEventListener("pointerdown", (e) => {
    state.introUntil = 0;
    const rect = canvas.getBoundingClientRect();
    screenPos.set(state.x, 0.9, 0).project(camera);
    const px = ((screenPos.x + 1) / 2) * rect.width;
    const dx = e.clientX - rect.left - px;
    if (Math.abs(dx) < Math.max(40, rect.width * 0.06)) {
      jump();
    } else {
      pointerDir = Math.sign(dx);
      canvas.setPointerCapture(e.pointerId);
    }
  });
  const stopPointer = () => (pointerDir = 0);
  canvas.addEventListener("pointerup", stopPointer);
  canvas.addEventListener("pointercancel", stopPointer);

  const promptBtn = prompt.querySelector("button");
  promptBtn?.addEventListener("click", () => state.nearSign >= 0 && openSign(state.nearSign));

  /* ---- Layout ---- */
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Pull the camera back on narrow screens so the panda and a sign still fit.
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
  const camX = { v: state.x };

  function setPrompt(i: number) {
    if (i === state.nearSign) return;
    state.nearSign = i;
    if (i < 0) {
      prompt.hidden = true;
    } else {
      prompt.hidden = false;
      const label = prompt.querySelector("[data-label]");
      if (label) label.textContent = signs[i].label;
    }
  }

  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    time += dt;

    // Input → target speed
    let dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) || pointerDir;
    if (time < state.introUntil) dir = state.x < START_X ? 1 : 0;
    const speed = 3.4;
    state.vx += (dir * speed - state.vx) * Math.min(1, dt * 8);
    state.x = Math.max(MIN_X, Math.min(MAX_X, state.x + state.vx * dt));
    if (dir !== 0) state.facing = dir;

    // Jump
    state.vy -= 16 * dt;
    state.y += state.vy * dt;
    if (state.y <= 0) {
      if (state.vy < -3) state.squash = 1;
      state.y = 0;
      state.vy = 0;
    }
    state.squash = Math.max(0, state.squash - dt * 5);

    // Facing: walking shows the profile, standing still turns a little toward camera
    const moving = Math.abs(state.vx) > 0.3;
    const turnIn = moving ? 0 : 0.45;
    const targetYaw = state.facing > 0 ? -turnIn : -Math.PI + turnIn;
    state.yaw += (targetYaw - state.yaw) * Math.min(1, dt * 7);

    const { root, body, head, legs, tail, eyes } = panda;
    root.position.set(state.x, state.y, 0);
    root.rotation.y = state.yaw;

    // Walk cycle
    state.phase += Math.abs(state.vx) * dt * 3.2;
    const amp = Math.min(1, Math.abs(state.vx) / speed);
    const swing = Math.sin(state.phase) * 0.75 * amp;
    const air = state.y > 0.01;
    legs[0].rotation.z = air ? -0.6 : swing;
    legs[3].rotation.z = air ? 0.6 : swing;
    legs[1].rotation.z = air ? -0.6 : -swing;
    legs[2].rotation.z = air ? 0.6 : -swing;
    const breathe = Math.sin(time * 2.2) * 0.012;
    body.position.y = Math.abs(Math.cos(state.phase)) * 0.07 * amp + breathe;
    const sq = state.squash * 0.18;
    body.scale.set(1 + sq, 1 - sq, 1 + sq);
    body.rotation.z = air ? Math.max(-0.3, Math.min(0.3, state.vy * 0.05)) : 0;

    // Head: gentle bob, looks at the camera when idle
    head.rotation.z = Math.sin(state.phase * 2) * 0.04 * amp;
    head.rotation.y += ((moving ? 0 : -0.35) - head.rotation.y) * Math.min(1, dt * 5);

    // Blink
    if (time > state.nextBlink) {
      state.blinkUntil = time + 0.12;
      state.nextBlink = time + 2.5 + Math.random() * 3;
    }
    for (const e of eyes) e.scale.y = time < state.blinkUntil ? 0.15 : 1;

    // Tail curl + sway
    let tx = -0.6;
    let ty = 0.86;
    let a = -0.2 + amp * 0.1;
    const sway = reduceMotion ? 0 : 1;
    for (let i = 0; i < tail.length; i++) {
      const seg = tail[i];
      seg.position.set(tx, ty, Math.sin(time * 2.4 - i * 0.55) * 0.05 * i * sway);
      const step = 0.21 - i * 0.008;
      a += 0.09 + Math.sin(time * 3 - i * 0.6) * 0.05 * sway;
      tx -= Math.cos(a) * step;
      ty += Math.sin(a) * step * 0.85;
    }

    // Camera follows on x only (the 2.5D look: one plane of motion, 3D everywhere)
    const dist = camera.userData.dist as number;
    camX.v += (Math.max(MIN_X + 3, Math.min(MAX_X - 3, state.x)) - camX.v) * Math.min(1, dt * 3);
    camera.position.set(camX.v + 1.2, 2.9 + dist * 0.12, dist);
    camera.lookAt(camX.v, 0.95, 0);

    sun.position.set(camX.v - 5, 10, 7);
    sun.target.position.set(camX.v, 0, 0);

    // Sign proximity
    let near = -1;
    signXs.forEach((sx, i) => {
      if (Math.abs(state.x - sx) < 1.6) near = i;
      signGroups[i].rotation.y = near === i ? Math.sin(time * 6) * 0.03 : 0;
    });
    setPrompt(near);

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
      keys.left = keys.right = false;
    }
  }, { threshold: 0.15 });
  io.observe(container);
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener("keydown", keydown);
    removeEventListener("keyup", keyup);
    renderer.dispose();
  };
}

