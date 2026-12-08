// A faint ripple trailing the cursor: soft rings that expand and fade where the pointer has been.
// One fixed, click-through canvas; the loop only runs while rings are visible.
// Off on touch screens and for people who prefer reduced motion.

type Ring = { x: number; y: number; t: number };

const LIFE = 0.8; // seconds a ring lasts
const MAX_R = 26; // px radius it grows to
const SPACING = 26; // px of movement between rings
const MAX_RINGS = 24;

export function initCursorRipple(): void {
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!fine.matches || reduce.matches) return;

  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  Object.assign(cv.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "50",
    mixBlendMode: "difference", // light over the dark-ish scene, dark over the light page
  });
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d")!;
  let dpr = 1;
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
  };
  size();
  addEventListener("resize", size, { passive: true });

  const rings: Ring[] = [];
  let lastX = -1e4;
  let lastY = -1e4;
  let raf = 0;
  let prev = 0;

  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" || reduce.matches) return;
      const d = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (d < SPACING) return;
      lastX = e.clientX;
      lastY = e.clientY;
      rings.push({ x: e.clientX, y: e.clientY, t: 0 });
      if (rings.length > MAX_RINGS) rings.shift();
      if (!raf) {
        prev = performance.now();
        raf = requestAnimationFrame(tick);
      }
    },
    { passive: true },
  );

  function tick(now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000)); // rAF time can precede performance.now()
    prev = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineWidth = 1;
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.t += dt / LIFE;
      if (r.t >= 1) {
        rings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - r.t, 3);
      ctx.strokeStyle = `rgba(255,255,255,${(0.22 * (1 - r.t)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3 + ease * MAX_R, 0, Math.PI * 2);
      ctx.stroke();
    }
    raf = rings.length ? requestAnimationFrame(tick) : 0;
    if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
}
