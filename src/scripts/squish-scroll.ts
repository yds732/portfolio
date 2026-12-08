// Viscous hand-off between the hero scene and the content "sheet" below it.
//
// Purely visual: everything is driven by transforms / an SVG path recomputed
// from window.scrollY, so native scrolling, keyboard, scrollbars and #anchor
// links are never blocked or altered (the layout itself never moves).
//
//  1. Resistance: just after leaving the top, the sheet is pushed down a little
//     (rubber band), so the content lags the scroll, then it catches up.
//  2. Flood: the sheet's top edge is an SVG membrane drawn as a thick liquid.
//     While the hero is being covered, a big gooey blob wells up from the middle
//     of the edge and floods up over the hero (driven by scroll *position*),
//     with scroll velocity pushing it further. A soft, slightly under-damped
//     spring makes it lag, stretch and overshoot like syrup; two smaller side
//     lobes follow the main blob on slower springs so it wobbles. Scrolling back
//     up lets the blob slump / drip back down at the same viscous pace.
//     Once the sheet reaches the top of the viewport the edge settles flat.

/** Height of the bg-coloured strip that overlaps the bottom of the hero at rest (px). */
const OVERLAP = 24; // keep in sync with --sheet-overlap in global.css
/** Scroll distance (px) over which the rubber band acts. */
const BAND = 200; // peak lag = LAG*BAND*4/27 ≈ 18px, kept below OVERLAP
/** Fraction of the scroll that the sheet lags by at the very start. */
const LAG = 0.6;
/** Peak flood height as a fraction of the viewport height. */
const FLOOD = 0.5;
/** Extra bulge per px/frame of scroll velocity (fraction of the viewport). */
const VEL_GAIN = 0.006;
/** Main blob spring: soft and only slightly under-damped (ζ ≈ 0.6) -> syrupy, small overshoot. */
const STIFFNESS = 55;
const DAMPING = 9;
/** Side lobes: softer, less damped -> they trail the main blob and wobble. */
const LOBE_K = 32;
const LOBE_C = 4.2;
/** Sideways sway of the blob's crest (viewBox units) from a velocity-driven spring. */
const SWAY_K = 24;
const SWAY_C = 3.2;
/** Samples along the edge (viewBox is 1000 units wide). */
const N = 120;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function initSquishScroll(): void {
  const sheet = document.querySelector<HTMLElement>(".sheet");
  const edge = sheet?.querySelector<SVGSVGElement>(".sheet-edge");
  const path = edge?.querySelector("path");
  const hero = document.querySelector<HTMLElement>(".panda-world");
  const header = document.querySelector<HTMLElement>("body > header");
  const footer = document.querySelector<HTMLElement>("body > footer");
  if (!sheet || !edge || !path) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const H = edge.viewBox.baseVal.height; // svg user units == px (height set in CSS)
  const rest = H - OVERLAP; // y of the flat edge at rest

  // Layout metrics, cached (read only on init / resize / load, never per frame).
  let sheetTop = 0; // document y of the sheet's top
  let heroH = 1;
  let headerH = 0;
  let vh = window.innerHeight;
  const measure = () => {
    const prev = sheet.style.transform;
    sheet.style.transform = "";
    sheetTop = sheet.getBoundingClientRect().top + window.scrollY;
    sheet.style.transform = prev;
    heroH = Math.max(1, hero?.offsetHeight ?? sheetTop);
    headerH = header?.offsetHeight ?? 0;
    vh = window.innerHeight;
  };

  let lastY = window.scrollY;
  let lastT = 0; // last rAF timestamp (0 = first frame of a burst)
  let vel = 0; // smoothed scroll velocity, px per 60Hz frame
  let bulge = 0, bv = 0; // main blob height (px) + its velocity
  let l1 = 0, l1v = 0, l2 = 0, l2v = 0; // side lobes
  let sway = 0, sv = 0; // crest x offset (viewBox units)
  let raf = 0;

  /** Rubber-band offset: starts at LAG*s, peaks, then eases back to 0 by s = BAND. */
  const band = (s: number): number => {
    if (s <= 0 || s >= BAND) return 0;
    const k = 1 - s / BAND;
    return LAG * s * k * k;
  };

  /** Room above the flat edge (px) before the blob would hit the header / viewport top. */
  const room = (s: number) => Math.max(0, sheetTop - s - headerH - 8);

  /** Where the blob wants to be for this scroll position (and velocity). */
  const target = (s: number): number => {
    if (reduce.matches) return 0;
    const p = s / heroH; // 0 at top, 1 once the hero has scrolled away
    if (p <= 0 || p >= 1.15) return 0;
    // Wells up fast, stays full while the hero is covered, drains as the edge nears the top.
    const env = smooth(0, 0.28, p) * (1 - smooth(0.72, 1.05, p));
    let t = FLOOD * vh * env + clamp(vel * VEL_GAIN * vh, -0.12 * vh, 0.22 * vh) * (env > 0 ? 1 : 0.4);
    // Soft cap: flood right up to (but not past) the header.
    const r = room(s);
    if (t > r * 0.7) t = r * 0.7 + (t - r * 0.7) * 0.35;
    return clamp(t, -OVERLAP + 4, r + 30);
  };

  const draw = () => {
    const s = window.scrollY;
    const d = reduce.matches ? 0 : band(s);
    const y = `translate3d(0, ${d.toFixed(2)}px, 0)`;
    sheet.style.transform = d ? y : "";
    if (footer) footer.style.transform = d ? y : "";

    const b = reduce.matches ? 0 : bulge;
    const a1 = reduce.matches ? 0 : l1;
    const a2 = reduce.matches ? 0 : l2;
    let dpath: string;
    if (Math.abs(b) < 0.05 && Math.abs(a1) < 0.05 && Math.abs(a2) < 0.05) {
      dpath = `M0,${H} L0,${rest} L1000,${rest} L1000,${H} Z`;
    } else {
      // Gooey profile: a rounded super-gaussian dome whose base widens as it
      // rises (liquid spreading), plus two trailing lobes on the shoulders.
      const pxPerUnit = Math.max(0.3, (edge.clientWidth || window.innerWidth) / 1000);
      const bu = Math.abs(b) / pxPerUnit; // height in x-units, for aspect
      const w = clamp(140 + bu * 0.48, 140, 440); // half-width (units)
      const cx = 500 + (reduce.matches ? 0 : sway);
      const pts: string[] = [];
      for (let i = 0; i <= N; i++) {
        const x = (i / N) * 1000;
        const u = Math.abs(x - cx) / w;
        const dome = Math.exp(-Math.pow(u, 2.8));
        const lob1 = Math.exp(-Math.pow((x - (cx - w * 0.95)) / (w * 0.42), 2));
        const lob2 = Math.exp(-Math.pow((x - (cx + w * 0.95)) / (w * 0.42), 2));
        const yy = rest - b * dome - a1 * lob1 - a2 * lob2;
        pts.push(`${x.toFixed(1)},${Math.min(H, yy).toFixed(1)}`);
      }
      dpath = `M0,${H} L${pts.join(" L")} L1000,${H} Z`;
    }
    path.setAttribute("d", dpath);

    // Hero eases back slightly (2%) as the sheet covers it (cheap: compositor-only).
    if (hero) {
      const p = clamp(s / heroH, 0, 1);
      hero.style.transform = p > 0 && !reduce.matches ? `scale(${(1 - 0.02 * p).toFixed(4)})` : "";
    }
  };

  const tick = (now: number) => {
    // rAF timestamps can precede performance.now() taken in wake(); guard dt.
    const dt = lastT ? Math.min(0.05, Math.max(0.004, (now - lastT) / 1000)) : 1 / 60;
    lastT = now;
    const y = window.scrollY;
    const frameVel = (y - lastY) / dt / 60; // px per 60Hz frame
    lastY = y;
    vel += (frameVel - vel) * 0.3;

    const tg = target(y);
    // Semi-implicit Euler in two half-steps for stability with soft springs.
    for (let k = 0; k < 2; k++) {
      const h = dt / 2;
      bv += (STIFFNESS * (tg - bulge) - DAMPING * bv) * h;
      bulge += bv * h;
      // Lobes chase ~30% of the main blob and get kicked by its motion.
      l1v += (LOBE_K * (bulge * 0.3 - l1) - LOBE_C * l1v - bv * 0.6) * h;
      l1 += l1v * h;
      l2v += (LOBE_K * (bulge * 0.26 - l2) - LOBE_C * l2v - bv * 0.45) * h;
      l2 += l2v * h;
      // Crest sways against sudden velocity changes.
      sv += (SWAY_K * (clamp(-vel * 1.2, -60, 60) - sway) - SWAY_C * sv) * h;
      sway += sv * h;
    }
    // Lobes may sag a little (drips back down), but never below the overlap strip.
    l1 = Math.max(l1, -OVERLAP + 6);
    l2 = Math.max(l2, -OVERLAP + 6);
    draw();

    const settled =
      Math.abs(vel) < 0.05 &&
      Math.abs(bulge - tg) < 0.2 && Math.abs(bv) < 0.5 &&
      Math.abs(l1v) < 0.5 && Math.abs(l2v) < 0.5 && Math.abs(sv) < 0.5 && Math.abs(sway) < 0.5;
    if (settled) {
      vel = bv = l1v = l2v = sv = sway = 0;
      bulge = tg;
      draw();
      raf = 0;
    } else {
      raf = requestAnimationFrame(tick);
    }
  };

  const wake = () => {
    if (raf) return;
    lastT = 0;
    lastY = window.scrollY;
    raf = requestAnimationFrame(tick);
  };

  const onResize = () => {
    measure();
    wake();
  };

  sheet.classList.add("squishy");
  measure();
  bulge = target(window.scrollY); // e.g. page restored mid-scroll
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("load", onResize, { once: true });
  reduce.addEventListener?.("change", () => {
    bulge = target(window.scrollY);
    bv = l1 = l2 = l1v = l2v = sway = sv = 0;
    draw();
  });
  draw();
}
