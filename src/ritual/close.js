import { gsap, MQ } from "../js/core/motion.js";

/**
 * 04 · Up close — exploded view with live callouts, then the finale.
 *
 * The bottle returns to studio light at centre and opens into an exploded
 * view; thin leader lines grow from its real parts (bulb, pipette, glass,
 * 50 ml line), following them as it turns. It closes, and the finale rises
 * behind it: name, size, price, Shop Now.
 *
 * Bottle: own offset layer (see hero.js), measured from where section 03
 * leaves it. Callout geometry → scene frame callback; reveals → this timeline.
 */
export function initClose({ bottle } = {}) {
  const root = document.querySelector("[data-r-close]");
  if (!root || !bottle) return; // no WebGL: CSS shows a static layout

  const q = gsap.utils.selector(root);
  const calls = q("[data-r-call]");
  const L = bottle.layer();
  let desktop = true;

  /* ---------- callouts follow the parts ---------- */
  const lastKey = new Map();
  let st = null; // callouts follow the bottle only while this section is pinned
  let W = window.innerWidth; // cached: reading layout every frame forces reflow
  window.addEventListener("resize", () => (W = window.innerWidth));
  bottle.onFrame(({ parts }) => {
    if (!st?.isActive) return;
    calls.forEach((el) => {
      const [ax, ay] = parts[el.dataset.rCall];
      const left = el.dataset.side === "left";
      const lx = desktop ? (left ? W * 0.27 : W * 0.73) : left ? W * 0.06 : W * 0.94;
      const key = `${ax | 0},${ay | 0},${lx | 0}`;
      if (lastKey.get(el) === key) return;
      lastKey.set(el, key);
      el.style.setProperty("--ax", `${Math.round(ax)}px`);
      el.style.setProperty("--ay", `${Math.round(ay)}px`);
      el.style.setProperty("--x0", `${Math.round(Math.min(ax, lx))}px`);
      el.style.setProperty("--w", `${Math.round(Math.abs(ax - lx))}px`);
      el.style.setProperty("--lx", `${Math.round(lx)}px`);
    });
  });

  const mm = gsap.matchMedia();
  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    desktop = ctx.conditions.desktop;
    const TURN = Math.PI * 4; // two full turns from the hero: logo faces front

    // where section 03 leaves the bottle (absolute)
    const base = {
      ...(desktop ? { fx: 0.31, fy: -0.1, scale: 1.08, tilt: -0.07 } : { fx: 0.27, fy: 0.12, scale: 0.6, tilt: -0.05 }),
      rot: Math.PI * 2 + 1.5, shadow: 0, warm: 1, cap: 0,
    };
    const off = (abs) => Object.fromEntries(Object.entries(abs).map(([k, v]) => [k, v - base[k]]));
    const FT = (from, to, dur, pos, ease) =>
      tl.fromTo(L, off(from), { ...off(to), duration: dur, ease, immediateRender: false }, pos);

    const studio = desktop ? { fx: 0, fy: -0.04, scale: 0.9 } : { fx: 0, fy: 0.02, scale: 0.6 };
    const exploded = desktop ? { fy: -0.1, scale: 0.72 } : { fy: -0.02, scale: 0.48 };
    const final = desktop ? { fy: 0.04, scale: 0.8 } : { fy: 0.04, scale: 0.64 };

    // callouts start hidden
    calls.forEach((el) => {
      gsap.set(el.querySelector(".r-call__line"), { scaleX: 0 });
      gsap.set(el.querySelector(".r-call__dot"), { scale: 0 });
      gsap.set(el.querySelector(".r-call__label"), { opacity: 0, y: 10 });
    });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: desktop ? "+=380%" : "+=340%",
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });

    st = tl.scrollTrigger;

    /* 1 · back to the studio: centre, front, neutral light */
    FT(base, { ...studio, tilt: 0, rot: TURN - 0.35, shadow: 1, warm: 0, cap: 0 }, 1.8, 0);
    tl.fromTo(q("[data-r-close-fade]"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, 0.6);

    /* 2 · exploded view: the dropper lifts to show pipette and oil */
    FT({ cap: 0, fy: studio.fy, scale: studio.scale }, { cap: 0.55, ...exploded }, 1.2, 1.6);
    FT({ rot: TURN - 0.35 }, { rot: TURN + 0.35 }, 4.2, 2.6, "none");

    /* 3 · callouts, one by one */
    calls.forEach((el, i) => {
      const at = 2.8 + i * 0.9;
      tl.to(el.querySelector(".r-call__dot"), { scale: 1, duration: 0.3, ease: "back.out(3)" }, at)
        .to(el.querySelector(".r-call__line"), { scaleX: 1, duration: 0.6, ease: "power3.out" }, at + 0.1)
        .to(el.querySelector(".r-call__label"), { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, at + 0.45);
    });
    tl.to(calls, { opacity: 0, duration: 0.6, ease: "power1.in" }, 6.7)
      .to(q("[data-r-close-fade]"), { opacity: 0, duration: 0.5 }, 6.9);

    /* 4 · closed, front, the finale rises behind it */
    FT({ cap: 0.55, ...exploded, rot: TURN + 0.35 }, { cap: 0, ...final, rot: TURN }, 1.3, 7);
    tl.from(q(".r-finale__name .in"), { yPercent: 105, duration: 1.4, stagger: 0.15, ease: "power4.out" }, 7.9)
      .from(q(".r-finale__title .in"), { yPercent: 105, duration: 1, ease: "power4.out" }, 8.5)
      .from(q("[data-r-fin-fade]"), { opacity: 0, y: 16, duration: 0.8, stagger: 0.15, ease: "power2.out" }, 8.7)
      .to({}, { duration: 0.6 }); // hold

    return () => calls.forEach((el) => gsap.set(el, { clearProps: "opacity" }));
  });
}
