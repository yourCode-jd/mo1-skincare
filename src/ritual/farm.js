import { gsap, MQ } from "../js/core/motion.js";

/**
 * 02 · Inside every drop — farm → lab → bottle ("0 km").
 *
 * Drives the same bottle as the hero through its own offset layer (see
 * hero.js): targets are written as absolute values for readability and
 * converted to offsets from where the hero leaves the bottle. At progress 0
 * every offset is 0, so the hero alone controls the bottle above this section.
 *
 *   01 The farm   botanicals orbit the open bottle, then spiral into the neck (oil rises)
 *   02 The lab    a measuring scale attaches to the bottle; oil fills to 50 ml; dropper goes back in
 *   03 The bottle the closed bottle turns once; brand pillars arrive
 *
 * DOM ownership: .in wrappers → this timeline; ruler position → scene frame callback.
 */
export function initFarm({ bottle } = {}) {
  const root = document.querySelector("[data-r-farm]");
  if (!root || !bottle) return; // no WebGL: CSS shows a static layout

  const L = bottle.layer();
  const q = gsap.utils.selector(root);
  const stops = q("[data-r-stop]");
  const routes = q("[data-r-route]");
  const ruler = q("[data-r-ruler]")[0];

  /* ---------- ruler follows the bottle on screen ---------- */
  let last = "";
  let st = null; // this section's ScrollTrigger — DOM follows the bottle only while pinned
  bottle.onFrame(({ x, y0, y50, half }) => {
    if (!st?.isActive) return;
    const key = `${x | 0},${y0 | 0},${y50 | 0}`;
    if (key === last) return;
    last = key;
    ruler.style.setProperty("--x", `${Math.round(x - half - 28)}px`);
    ruler.style.setProperty("--y0", `${Math.round(y0)}px`);
    ruler.style.setProperty("--y50", `${Math.round(y50)}px`);
  });

  const stopParts = (el) => ({
    title: el.querySelectorAll(".r-stop__title .in"),
    rest: el.querySelectorAll(".r-stop__num .in, .r-stop__body .in"),
    pillars: el.querySelectorAll(".r-pillars .in"),
  });
  const parts = stops.map(stopParts);

  const mm = gsap.matchMedia();
  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const { desktop } = ctx.conditions;

    // where the hero left the bottle (see hero.js `rest`)
    const from = desktop
      ? { fx: 0.22, fy: -0.07, scale: 0.74, rot: -0.35 }
      : { fx: 0, fy: 0.1, scale: 0.6, rot: -0.35 };
    const place = desktop ? { fx: 0.2, fy: -0.05, scale: 0.66 } : { fx: 0, fy: -0.02, scale: 0.62 };
    // the hero's end state — offsets are measured from here
    const base = { ...from, tilt: 0, cap: 1, capOut: 1, capDown: 1, oil: 20, bot: 0, orbit: 0, absorb: 0 };
    const off = (abs) => Object.fromEntries(Object.entries(abs).map(([k, v]) => [k, v - base[k]]));
    const closing = desktop ? { fy: -0.11, scale: 0.58 } : { fy: -0.06, scale: 0.52 };
    const final = desktop ? { fy: -0.03, scale: 0.78 } : { fy: 0, scale: 0.66 };

    // stops 2 and 3 wait off-stage
    parts.slice(1).forEach((p) => {
      gsap.set(p.title, { yPercent: 105 });
      gsap.set([...p.rest, ...p.pillars], { opacity: 0, y: 18 });
    });
    gsap.set(parts[0].title, { yPercent: 105 });
    gsap.set(parts[0].rest, { opacity: 0, y: 18 });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: desktop ? "+=400%" : "+=360%",
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate(self) {
          const p = self.progress;
          const active = p < 0.43 ? 0 : p < 0.77 ? 1 : 2;
          routes.forEach((r, i) => r.classList.toggle("is-on", i <= active));
        },
      },
    });

    // FT: absolute from → to, applied as offsets on this section's layer
    const FT = (fromVars, toVars, dur, pos, ease) =>
      tl.fromTo(L, off(fromVars), { ...off(toVars), duration: dur, ease, immediateRender: false }, pos);

    const stopIn = (p, at) =>
      tl
        .to(p.title, { yPercent: 0, duration: 1.1, ease: "power4.out" }, at)
        .to(p.rest, { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: "power2.out" }, at + 0.25);
    const stopOut = (p, at) =>
      tl
        .to(p.title, { yPercent: -105, duration: 0.8, ease: "power2.in" }, at)
        .to([...p.rest, ...p.pillars], { opacity: 0, y: -14, duration: 0.6, ease: "power2.in" }, at);

    st = tl.scrollTrigger;

    /* --- head: "0 km" --- */
    tl.from(q(".r-km .in"), { yPercent: 105, duration: 1.2, stagger: 0.1, ease: "power4.out" }, 0)
      .from(q(".r-farm__head .r-fade .in, .r-route__line"), { opacity: 0, y: 16, duration: 0.9, stagger: 0.06, ease: "power2.out" }, 0.4);

    /* --- 01 · the farm --- */
    FT({ ...from }, { ...place, rot: 0 }, 1.6, 0);
    stopIn(parts[0], 0.8);
    FT({ bot: 0 }, { bot: 1 }, 1.6, 0.6, "power2.out");
    FT({ orbit: 0 }, { orbit: 1 }, 4.4, 0.6, "none");
    FT({ absorb: 0 }, { absorb: 1 }, 2, 4.4, "power1.inOut");
    FT({ oil: 20 }, { oil: 30 }, 1.8, 4.8, "power1.inOut");

    /* --- 02 · the lab --- */
    stopOut(parts[0], 6.2);
    tl.fromTo(q("[data-r-route-fill]"), { scaleX: 0 }, { scaleX: 0.5, duration: 1 }, 6.2);
    stopIn(parts[1], 6.8);
    tl.fromTo(ruler, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 6.8)
      .fromTo(q(".r-ruler__tick"), { scaleX: 0 }, { scaleX: 1, duration: 0.8, stagger: 0.08, ease: "power2.out" }, 6.8);
    FT({ oil: 30 }, { oil: 50 }, 2.2, 7.2, "power1.inOut");
    // dropper goes home: up, over, down
    FT({ capDown: 1, fy: place.fy, scale: place.scale }, { capDown: 0, ...closing }, 0.9, 9.4);
    FT({ capOut: 1, tilt: 0 }, { capOut: 0, tilt: 0 }, 0.8, 10);
    FT({ cap: 1 }, { cap: 0 }, 1, 10.6, "power2.in");
    tl.to(ruler, { opacity: 0, duration: 0.6 }, 10.4);

    /* --- 03 · the bottle --- */
    stopOut(parts[1], 11.4);
    tl.fromTo(q("[data-r-route-fill]"), { scaleX: 0.5 }, { scaleX: 1, duration: 0.8, immediateRender: false }, 11.4);
    stopIn(parts[2], 12);
    tl.to(parts[2].pillars, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: "power2.out" }, 12.5);
    FT({ rot: 0, ...closing }, { rot: Math.PI * 2, ...final }, 2.6, 11.8);
    tl.to({}, { duration: 0.6 }); // hold
  });
}
