// Squishy hand-off between the hero scene and the content "sheet" below it.
//
// Purely visual: everything is driven by transforms that are recomputed from
// window.scrollY, so native scrolling, keyboard, scrollbars and #anchor links
// are never blocked or altered (the layout itself never moves).
//
//  1. Resistance: just after leaving the top, the sheet is pushed down a little
//     (rubber band), so the content lags the scroll, then it catches up.
//  2. Peel: the sheet's top edge is an SVG membrane. Scroll velocity feeds a
//     damped spring whose value is the height of a bulge in the middle of the
//     edge, so the middle blobs up first and the edges follow, overshooting a
//     touch before settling.

/** Height of the bg-coloured strip that overlaps the bottom of the hero at rest (px). */
const OVERLAP = 24; // keep in sync with --sheet-overlap in global.css
/** Scroll distance (px) over which the rubber band acts. */
const BAND = 200; // peak lag = LAG*BAND*4/27 ≈ 18px, kept below OVERLAP
/** Fraction of the scroll that the sheet lags by at the very start. */
const LAG = 0.6;
/** Max bulge height (px, smaller on narrow screens) and how strongly velocity (px/frame) feeds it. */
const MAX_BULGE = 64;
const maxBulge = (): number => Math.min(MAX_BULGE, window.innerWidth * 0.11);
const GAIN = 1.6;
/** Spring constants: under-damped so it overshoots slightly and settles in ~0.5s. */
const STIFFNESS = 260;
const DAMPING = 17;

export function initSquishScroll(): void {
  const sheet = document.querySelector<HTMLElement>(".sheet");
  const edge = sheet?.querySelector<SVGSVGElement>(".sheet-edge");
  const path = edge?.querySelector("path");
  const hero = document.querySelector<HTMLElement>(".panda-world");
  const footer = document.querySelector<HTMLElement>("body > footer");
  if (!sheet || !edge || !path) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const H = edge.viewBox.baseVal.height; // svg user units == px (height set in CSS)
  const rest = H - OVERLAP; // y of the flat edge at rest

  let lastY = window.scrollY;
  let lastT = 0; // last rAF timestamp (0 = first frame of a burst)
  let vel = 0; // smoothed scroll velocity, px per 16ms frame
  let bulge = 0; // spring position (px, + = middle up)
  let bv = 0; // spring velocity
  let raf = 0;

  /** Rubber-band offset: starts at LAG*s, peaks, then eases back to 0 by s = BAND. */
  const band = (s: number): number => {
    if (s <= 0 || s >= BAND) return 0;
    const k = 1 - s / BAND;
    return LAG * s * k * k;
  };

  const draw = () => {
    const s = window.scrollY;
    const d = reduce.matches ? 0 : band(s);
    const y = `translate3d(0, ${d.toFixed(2)}px, 0)`;
    sheet.style.transform = d ? y : "";
    if (footer) footer.style.transform = d ? y : "";

    // Middle bump (b up) with soft shoulders; slight negative = a sag.
    const b = Math.max(-OVERLAP + 4, Math.min(maxBulge(), bulge));
    const top = rest - b;
    path.setAttribute(
      "d",
      `M0,${H} L0,${rest} C220,${rest} 300,${top} 500,${top} C700,${top} 780,${rest} 1000,${rest} L1000,${H} Z`,
    );

    // Hero eases back slightly (2%) as the sheet covers it (cheap: compositor-only).
    if (hero) {
      const p = Math.min(1, Math.max(0, s / hero.offsetHeight));
      hero.style.transform = p > 0 && !reduce.matches ? `scale(${(1 - 0.02 * p).toFixed(4)})` : "";
    }
  };

  const tick = (now: number) => {
    // rAF timestamps can precede performance.now() taken in wake(); guard dt.
    const dt = lastT ? Math.min(0.05, Math.max(0.004, (now - lastT) / 1000)) : 1 / 60;
    lastT = now;
    const y = window.scrollY;
    const frameVel = ((y - lastY) / dt) / 60; // px per 60Hz frame
    lastY = y;
    vel += (frameVel - vel) * 0.35;

    // Only bulge while the sheet's edge is on screen near the hero.
    const r = sheet.getBoundingClientRect();
    const visible = r.top > -40 && r.top < window.innerHeight + 40;
    const target = visible && !reduce.matches ? Math.max(-12, Math.min(maxBulge(), vel * GAIN)) : 0;

    bv += (STIFFNESS * (target - bulge) - DAMPING * bv) * dt;
    bulge += bv * dt;
    draw();

    const settled = Math.abs(vel) < 0.05 && Math.abs(bulge) < 0.1 && Math.abs(bv) < 0.5;
    if (settled) {
      bulge = bv = vel = 0;
      draw();
      raf = 0;
    } else {
      raf = requestAnimationFrame(tick);
    }
  };

  const wake = () => {
    if (raf) return;
    lastT = 0;
    raf = requestAnimationFrame(tick);
  };

  sheet.classList.add("squishy");
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", draw, { passive: true });
  reduce.addEventListener?.("change", draw);
  draw();
}
