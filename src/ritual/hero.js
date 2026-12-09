import { gsap, MQ, prefersReducedMotion } from "../js/core/motion.js";

/**
 * Vita Fresca — hero + first scroll transition ("One drop").
 *
 * State ownership (the scene sums these every frame):
 *   intro   → load entrance (time based, plays once)
 *   scroll  → pinned, scrubbed story
 *   pointer → hover parallax (desktop, fine pointer)
 *
 * DOM ownership:
 *   .in wrappers           → intro (line reveals, fades)
 *   [data-r-out] wrappers  → scroll exit
 *   ripple fill / rings    → scroll (scale), position from CSS vars set by the scene
 */
/**
 * Cheap GPU check before downloading Three.js: no WebGL, or a software
 * rasteriser (SwiftShader, llvmpipe, Microsoft Basic Render) → image fallback.
 */
function hasGpu() {
  try {
    const c = document.createElement("canvas");
    const opts = { failIfMajorPerformanceCaveat: true };
    const gl = c.getContext("webgl2", opts) || c.getContext("webgl", opts);
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}

export async function initRitualHero({ lenis } = {}) {
  const root = document.querySelector("[data-r-hero]");
  if (!root) return;
  const html = document.documentElement;
  const q = gsap.utils.selector(root);

  const canvas = document.querySelector("[data-gl]");
  const ripple = q("[data-r-ripple]")[0];

  const intro = { y: -7, rot: -2.4, scale: 0.86, shadow: 0, idle: 0 };
  const scroll = { fx: 0, fy: -0.015, scale: 1, rot: 0, tilt: 0, cap: 0, capOut: 0, capDown: 0, drop: 0, fall: 0, shadow: 1, idle: 1,
    oil: 20, bot: 0, orbit: 0, absorb: 0, warm: 0 }; // ml / later sections
  const pointer = { x: 0, y: 0 };
  const frameListeners = new Set();

  // Later sections never write the hero's state. Each adds a layer of
  // *offsets* (0 = no change); the scene reads base + every layer. A section
  // at progress 0 therefore contributes nothing, and scrubbing back up can
  // never leave its values behind.
  const layers = [];
  const eff = { ...scroll };
  const compose = () => {
    for (const k in scroll) {
      let v = scroll[k];
      for (const l of layers) v += l[k] || 0;
      eff[k] = v;
    }
  };
  compose();

  /* ---------- Text is CSS-driven (ritual.css "Hero load intro"); only the 3D waits ---------- */
  const allowSoftware = new URLSearchParams(location.search).get("gl") === "force"; // testing only
  const sceneReady = prefersReducedMotion() || (!allowSoftware && !hasGpu()) ? Promise.resolve(null) : loadScene();

  /* ---------- 3D (lazy chunk) — fall back to the product image ---------- */
  async function loadScene() {
    try {
      const { createBottleScene } = await import("./scene.js");
      const sc = createBottleScene(canvas, {
        intro,
        scroll: eff,
        pointer,
        allowSoftware,
        onFrame(b) {
          frameListeners.forEach((f) => f(b));
        },
        onLanding(x, y) {
          ripple.style.setProperty("--lx", `${x}px`);
          ripple.style.setProperty("--ly", `${y}px`);
        },
      });
      if (sc) await sc.warmup(); // compile shaders off the critical path
      return sc;
    } catch (e) {
      console.warn("[ritual] WebGL unavailable, using image fallback", e);
      return null;
    }
  }

  const scene = await sceneReady;
  if (!scene) {
    html.classList.add("no-gl");
    return null;
  }

  /* ---------- Render loop: full rate while things move, 30 fps at rest ---------- */
  let busyUntil = performance.now() + 4000; // intro
  const busy = () => (busyUntil = performance.now() + 1200); // covers scrub lag
  let frame = 0;
  const tick = (time) => {
    frame++;
    if (performance.now() > busyUntil && frame % 2) return; // idle float only
    compose();
    scene.render(time);
  };
  gsap.ticker.add(tick);
  window.addEventListener("scroll", busy, { passive: true });
  lenis?.on?.("scroll", busy);
  const onResize = () => {
    busy();
    scene.resize();
  };
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", () => (document.hidden ? gsap.ticker.remove(tick) : gsap.ticker.add(tick)));

  /* ---------- Bottle intro ---------- */
  gsap
    .timeline({ defaults: { ease: "power3.out" } })
    .to(intro, { y: 0, rot: 0, scale: 1, duration: 2.1, ease: "expo.out" }, 0.1)
    .to(intro, { shadow: 1, duration: 1.4, ease: "sine.out" }, 0.6)
    .to(intro, { idle: 1, duration: 2, ease: "sine.inOut" }, 1.2);

  /* ---------- Pointer parallax ---------- */
  if (window.matchMedia(MQ.finePointer).matches) {
    const px = gsap.quickTo(pointer, "x", { duration: 1.2, ease: "power3.out" });
    const py = gsap.quickTo(pointer, "y", { duration: 1.2, ease: "power3.out" });
    window.addEventListener("pointermove", (e) => {
      busy();
      px((e.clientX / window.innerWidth) * 2 - 1);
      py((e.clientY / window.innerHeight) * 2 - 1);
    });
  }

  /* ---------- Scroll story: open → drop → ripple → close ---------- */
  const mm = gsap.matchMedia();
  mm.add({ desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const { desktop } = ctx.conditions;
    // where the bottle rests once section 02 has arrived (dropper held beside it)
    const rest = desktop ? { fx: 0.22, fy: -0.07, scale: 0.74 } : { fx: 0, fy: 0.1, scale: 0.6 };

    // phones: bottle sits a little higher so the second line clears it
    gsap.set(scroll, { fy: desktop ? -0.015 : 0.04 });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: desktop ? "+=260%" : "+=220%",
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });

    tl
      // 1 · hero copy steps back, the bottle turns to the light
      .to(q("[data-r-out='a']"), { yPercent: -60, opacity: 0, duration: 2, stagger: 0.15 }, 0)
      .to(q("[data-r-out='b']"), { y: -40, opacity: 0, duration: 1.4, stagger: 0.08 }, 0)
      .to(q("[data-r-out='ring']"), { scale: 1.35, opacity: 0, duration: 2.4 }, 0)
      .to(scroll, { rot: 0.55, duration: 2.4 }, 0)
      // 2 · the dropper rises out of the neck; the camera eases back to keep it in frame
      .to(scroll, { cap: 1, duration: 2.4 }, 1.4)
      .to(scroll, { scale: 0.6, fy: -0.1, fx: desktop ? -0.06 : -0.12, idle: 0.25, duration: 2.4 }, 1.2)
      // …moves aside and is lowered beside the bottle
      .to(scroll, { capOut: 1, tilt: 0.04, duration: 1.5 }, 3.7)
      .to(scroll, { capDown: 1, duration: 1.4 }, 4.6)
      .to(scroll, { scale: desktop ? 0.8 : 0.66, fy: -0.04, duration: 1.6 }, 4.5)
      .fromTo(q("[data-r-caption]"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }, 4.4)
      // 3 · one drop forms on the tip…
      .to(scroll, { drop: 1, duration: 1.1, ease: "back.out(2.2)" }, 6)
      // …and falls (gravity is applied in the scene)
      .to(scroll, { fall: 1, duration: 1, ease: "none" }, 7.1)
      .to(q("[data-r-caption]"), { opacity: 0, y: -12, duration: 0.8 }, 7.2)
      // 4 · where it lands, a ripple becomes the next section
      .fromTo(q(".r-ripple__wave"), { scale: 0, opacity: 0.9 }, { scale: 1, opacity: 0, duration: 1.8, stagger: 0.25, ease: "power2.out" }, 8.1)
      .fromTo(q(".r-ripple__fill"), { scale: 0 }, { scale: 1, duration: 2.2, ease: "power2.in" }, 8.15)
      // 5 · bottle and dropper settle beside the new section
      .to(scroll, { ...rest, tilt: 0, rot: -0.35, idle: 1, duration: 2.4 }, 8.6)
      .fromTo(q("[data-r-next] .in"), { yPercent: 105 }, { yPercent: 0, duration: 1.4, stagger: 0.12, ease: "power4.out" }, 9.8)
      .fromTo(q("[data-r-next-fade]"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }, 10.3)
      .to({}, { duration: 0.6 }); // short hold before the page moves on
    // CSS hides this block until GSAP has applied its start state (no pre-JS flash)
    gsap.set(q("[data-r-next]"), { visibility: "visible" });

    return () => {};
  });

  lenis?.resize?.();

  // shared with later sections: same bottle, same state
  return {
    /** add an offset layer; returns it (all keys start at 0) */
    layer() {
      const l = Object.fromEntries(Object.keys(scroll).map((k) => [k, 0]));
      layers.push(l);
      return l;
    },
    onFrame(f) {
      frameListeners.add(f);
      return () => frameListeners.delete(f);
    },
  };
}
