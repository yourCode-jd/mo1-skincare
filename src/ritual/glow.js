import { gsap, ScrollTrigger, MQ } from "../js/core/motion.js";
import { splitWords } from "../js/core/split.js";

/**
 * 03 · The glow — skin, meet drop.
 *
 * An arch window (portrait) rises behind the bottle and opens to full bleed;
 * the bottle steps forward into a hero shot under warm backlight; the Figma
 * line "Embrace minimally tinted formulas…" lights up word by word.
 *
 * Bottle: own offset layer (see hero.js) measured from where section 02
 * leaves it, so scrubbing back always hands control back cleanly.
 * DOM ownership: arch clip-path + img scale + shade + words → this timeline;
 * halo position → scene frame callback.
 */
export function initGlow({ bottle } = {}) {
  const root = document.querySelector("[data-r-glow]");
  if (!root || !bottle) return; // no WebGL: CSS shows a static layout

  const q = gsap.utils.selector(root);
  const arch = q("[data-r-arch]")[0];
  const img = q("[data-r-arch-img]")[0];
  const halo = q("[data-r-halo]")[0];
  const words = splitWords(q("[data-r-statement]")[0]);
  const L = bottle.layer();

  /* halo sits behind the bottle wherever it is */
  let last = "";
  let st = null; // halo follows the bottle only while this section is pinned
  bottle.onFrame(({ x, y0, y50 }) => {
    if (!st?.isActive) return;
    const y = (y0 + y50) / 2;
    const key = `${x | 0},${y | 0},${(y0 - y50) | 0}`;
    if (key === last) return;
    last = key;
    halo.style.setProperty("--hx", `${Math.round(x)}px`);
    halo.style.setProperty("--hy", `${Math.round(y)}px`);
    halo.style.setProperty("--hs", `${Math.round((y0 - y50) * 2.2)}px`);
  });

  const mm = gsap.matchMedia();
  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    ctx.add(() => () => document.documentElement.classList.remove("r-on-dark"));
    const { desktop } = ctx.conditions;

    // where section 02 leaves the bottle (absolute)
    const base = {
      ...(desktop ? { fx: 0.2, fy: -0.03, scale: 0.78 } : { fx: 0, fy: 0, scale: 0.66 }),
      rot: Math.PI * 2, tilt: 0, shadow: 1, warm: 0,
    };
    const off = (abs) => Object.fromEntries(Object.entries(abs).map(([k, v]) => [k, v - base[k]]));
    const FT = (from, to, dur, pos, ease) =>
      tl.fromTo(L, off(from), { ...off(to), duration: dur, ease, immediateRender: false }, pos);

    const front = desktop ? { fx: 0, fy: -0.01, scale: 0.7 } : { fx: 0, fy: 0.02, scale: 0.6 };
    const hero = desktop ? { fx: 0.31, fy: -0.1, scale: 1.08 } : { fx: 0.27, fy: 0.12, scale: 0.6 };

    /* arch geometry (px), recomputed on refresh */
    const geo = () => {
      const W = root.clientWidth;
      const H = root.clientHeight;
      const aw = desktop ? Math.min(W * 0.28, 420) : W * 0.64;
      const ah = desktop ? H * 0.68 : H * 0.5;
      const l = (W - aw) / 2;
      const t = (H - ah) / 2 + (desktop ? H * 0.03 : 0);
      return { W, H, aw, ah, l, t };
    };
    const clip = (t, r, b, l, a, c) =>
      `inset(${t}px ${r}px ${b}px ${l}px round ${a}px ${a}px ${c}px ${c}px)`;
    const closed = () => { const g = geo(); return clip(g.H, g.l, 0, g.l, g.aw / 2, 0); };
    const archShape = () => { const g = geo(); return clip(g.t, g.l, g.H - g.t - g.ah, g.l, g.aw / 2, 18); };
    const full = () => clip(0, 0, 0, 0, 0, 0);

    gsap.set(arch, { clipPath: closed() });
    gsap.set(words, { opacity: 0.5 }); // dim, but still readable over the shade

    // header turns white while the portrait is behind it
    const html = document.documentElement;
    const dark = (on) => html.classList.toggle("r-on-dark", on);

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: desktop ? "+=320%" : "+=300%",
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => dark(self.progress > 0.44), // once the portrait reaches the header
        onLeaveBack: () => dark(false),
      },
    });

    st = tl.scrollTrigger;

    // after the pin, the portrait scrolls away under the header
    ScrollTrigger.create({
      trigger: root,
      start: () => `bottom top+=${Math.round(window.innerHeight * 0.06)}`,
      onEnter: () => dark(false),
      onLeaveBack: () => dark(true),
    });

    tl
      /* A · the arch rises behind the bottle, which steps to centre */
      .fromTo(arch, { clipPath: closed }, { clipPath: archShape, duration: 2.2, ease: "power3.out", immediateRender: false }, 0)
      .fromTo(img, { scale: 1.35, yPercent: 6 }, { scale: 1.18, yPercent: 0, duration: 2.2, ease: "none" }, 0);
    FT(base, { ...front, rot: Math.PI * 2 + 0.3, tilt: 0, shadow: 1, warm: 0.25 }, 2.2, 0);

    /* B · the window opens to full bleed; the bottle comes forward, backlit */
    tl.to(arch, { clipPath: full, duration: 2.4, ease: "power3.inOut" }, 2.4)
      .to(img, { scale: 1, duration: 2.4, ease: "power2.out" }, 2.4)
      .fromTo(q("[data-r-shade]"), { opacity: 0 }, { opacity: 1, duration: 1.8 }, 3)
      .fromTo(halo, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 2.2, ease: "power2.out" }, 2.8);
    FT(
      { ...front, rot: Math.PI * 2 + 0.3, tilt: 0, shadow: 1, warm: 0.25 },
      { ...hero, rot: Math.PI * 2 + 0.95, tilt: desktop ? -0.07 : -0.05, shadow: 0, warm: 1 },
      2.6,
      2.4
    );

    /* C · the statement lights up, word by word */
    tl.fromTo(q("[data-r-statement]"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }, 4)
      .fromTo(q("[data-r-glow-fade]"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, stagger: 4, ease: "power2.out" }, 4.4)
      .to(words, { opacity: 1, duration: 0.5, stagger: 0.28, ease: "none" }, 4.8);
    FT(
      { ...hero, rot: Math.PI * 2 + 0.95, tilt: desktop ? -0.07 : -0.05, shadow: 0, warm: 1 },
      { ...hero, rot: Math.PI * 2 + 1.5, tilt: desktop ? -0.07 : -0.05, shadow: 0, warm: 1 },
      4.4,
      4.6,
      "none"
    );
    tl.to({}, { duration: 0.6 }); // hold
  });
}
