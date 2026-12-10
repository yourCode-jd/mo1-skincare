import { gsap, ScrollTrigger, prefersReducedMotion } from "../core/motion.js";

/**
 * Premium loader.
 *  1. The MO1 monogram strokes draw in (m → o → 1), then fill.
 *  2. A counter + hairline track real progress: hero/header images are
 *     downloaded AND decoded, webfonts loaded, window load fired.
 *  3. While still covered, layout is measured (ScrollTrigger.refresh) so no
 *     heavy work lands on the reveal frames.
 *  4. Glyphs lift out, then the canvas panel and the sage curtain slide up
 *     (transform-only → runs on the compositor, no full-screen repaints).
 *
 * Returns a promise that resolves while the curtain is opening, so the hero
 * intro overlaps the reveal.
 *
 * `startAt()` may return an element (e.g. a URL #hash target): once layout is
 * measured, the page jumps there while still covered, so the curtain opens on it.
 */
export function runLoader({ lenis, ready = Promise.resolve(), startAt } = {}) {
  const root = document.querySelector("[data-loader]");
  if (!root) return Promise.resolve();

  const html = document.documentElement;
  const panel = root.querySelector(".loader__panel");
  const curtain = root.querySelector(".loader__curtain");
  const glyphs = [...root.querySelectorAll(".loader__glyph")];
  const tag = root.querySelector(".loader__tag span");
  const rail = root.querySelector(".loader__rail");
  const fill = root.querySelector(".loader__line-fill");
  const count = root.querySelector(".loader__count");

  html.classList.add("is-loading", "is-veiled");
  window.scrollTo(0, 0);
  lenis?.stop();
  const scrollLock = lockScroll();

  // after layout is measured: jump (still covered) to the deep-link target
  const jumpToStart = () => {
    const target = startAt?.();
    if (!target) return;
    const y = Math.round((target.closest(".pin-spacer") || target).getBoundingClientRect().top + window.scrollY);
    scrollLock.holdAt(y);
    lenis?.scrollTo(y, { immediate: true, force: true });
    ScrollTrigger.update();
  };

  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Real progress: download + decode critical images, fonts, load ---------- */
  const imgs = [...document.querySelectorAll(".site-header img, [data-hero] img")];
  const loaded = (img) =>
    img.complete
      ? Promise.resolve()
      : new Promise((res) => {
          img.addEventListener("load", res, { once: true });
          img.addEventListener("error", res, { once: true });
        });
  const tasks = [
    // decode() moves image decoding off the reveal frames
    ...imgs.map((img) => loaded(img).then(() => img.decode?.().catch(() => {}))),
    document.fonts ? document.fonts.ready : Promise.resolve(),
    document.readyState === "complete" ? Promise.resolve() : new Promise((r) => window.addEventListener("load", r, { once: true })),
  ];

  let done = 0;
  const total = tasks.length;
  const shown = { p: 0 };
  let lastPct = -1;
  const render = () => {
    const pct = Math.round(shown.p * 100);
    if (pct !== lastPct) {
      count.textContent = String(pct).padStart(3, "0");
      lastPct = pct;
    }
    fill.style.transform = `scaleX(${shown.p})`;
  };
  // Displayed progress glides toward the real value; it never jumps.
  const chase = (target) =>
    gsap.to(shown, { p: target, duration: 1.1, ease: "power2.out", overwrite: true, onUpdate: render });

  tasks.forEach((t) => t.then(() => chase((++done / total) * 0.9)));

  // Never hang on slow networks.
  const assetsReady = Promise.race([Promise.all(tasks), wait(7000)]);

  /* ---------- Reduced motion: short, calm fade ---------- */
  if (prefersReducedMotion()) {
    gsap.set(glyphs, { fillOpacity: 1, strokeOpacity: 0 });
    return Promise.all([assetsReady, ready]).then(
      () =>
        new Promise((resolve) => {
          ScrollTrigger.refresh();
          jumpToStart();
          gsap.to(root, { opacity: 0, duration: 0.4, onStart: resolve, onComplete: finish });
        })
    );
  }

  /* ---------- 1 · Monogram draw (starts once the page has settled) ---------- */
  glyphs.forEach((g) => {
    const len = g.getTotalLength();
    gsap.set(g, { strokeDasharray: len, strokeDashoffset: len });
  });
  gsap.set(rail, { opacity: 0 });

  const draw = gsap.timeline({ paused: true });
  draw
    .to(rail, { opacity: 1, duration: 0.9, ease: "sine.out" }, 0)
    .to(glyphs, { strokeDashoffset: 0, duration: 1.6, stagger: 0.2, ease: "power2.inOut" }, 0.1)
    .to(glyphs, { fillOpacity: 1, duration: 0.9, stagger: 0.12, ease: "sine.inOut" }, 1.3)
    .to(glyphs, { strokeOpacity: 0, duration: 0.6, ease: "sine.inOut" }, 1.8)
    .from(tag, { yPercent: 110, duration: 1.1, ease: "power3.out" }, 1.5);

  const drawDone = new Promise((r) => draw.eventCallback("onComplete", r));

  // Let the first heavy frames (module eval, style, first paint) pass on a
  // still screen; then start drawing so the stroke animation never stutters.
  // `ready` = below-the-fold sections finished setting up (in short tasks).
  Promise.all([nextFrame(), ready])
    .then(() => wait(180))
    .then(() => draw.play());

  /* ---------- 2 · Exit once both are ready ---------- */
  return Promise.all([assetsReady, drawDone, ready])
    .then(() => {
      // While still covered: unveil the hero (first raster of its layers) and
      // run layout measurement, then let a few still frames absorb that work
      // before anything moves.
      html.classList.remove("is-veiled");
      ScrollTrigger.refresh();
      jumpToStart();
      return nextFrame().then(() => wait(120));
    })
    .then(
      () =>
        new Promise((resolve) => {
          performance.mark("mo1:loader-exit");
          const exit = gsap.timeline({ onComplete: finish });

          exit
            .to(shown, { p: 1, duration: 0.7, ease: "power2.inOut", overwrite: true, onUpdate: render })
            .to(tag, { yPercent: -110, duration: 0.7, ease: "power3.inOut" }, "+=0.15")
            .to(glyphs, { yPercent: -110, duration: 0.8, stagger: 0.07, ease: "power3.inOut" }, "<0.05")
            .to(rail, { opacity: 0, duration: 0.5, ease: "sine.out" }, "<")
            .addLabel("open", "-=0.25")
            .to(panel, { yPercent: -100, duration: 1.25, ease: "power4.inOut" }, "open")
            .to(curtain, { yPercent: -100, duration: 1.25, ease: "power4.inOut" }, "open+=0.16")
            // Hand off to the hero as the sage curtain starts to clear.
            .call(resolve, null, "open+=0.75");
        })
    );

  function finish() {
    performance.mark("mo1:loader-done");
    root.remove();
    html.classList.remove("is-loading", "is-veiled");
    scrollLock.release();
    lenis?.start();
  }
}

/**
 * Blocks user scrolling without touching `overflow` (so the scrollbar — and
 * therefore the page width — never changes when the lock is released).
 */
function lockScroll() {
  const keys = new Set([" ", "PageUp", "PageDown", "End", "Home", "ArrowUp", "ArrowDown"]);
  const block = (e) => e.preventDefault();
  const onKey = (e) => keys.has(e.key) && e.preventDefault();
  let hold = 0; // the only scroll position allowed while locked
  const pin = () => window.scrollY !== hold && window.scrollTo(0, hold);
  const opts = { passive: false };

  window.addEventListener("wheel", block, opts);
  window.addEventListener("touchmove", block, opts);
  window.addEventListener("keydown", onKey);
  window.addEventListener("scroll", pin);

  return {
    holdAt(y) {
      hold = y;
      window.scrollTo(0, y);
    },
    release() {
      window.removeEventListener("wheel", block, opts);
      window.removeEventListener("touchmove", block, opts);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", pin);
    },
  };
}
