import { gsap, MQ } from "../core/motion.js";
import { splitWords } from "../core/split.js";

/**
 * Section 01 — Hero "The Origin"
 *
 * DOM depth stack (all preserve-3d):
 *   .hero__stage   perspective
 *   └ .hero__tilt  pointer-driven rotation (desktop, fine pointer)
 *     └ .hero__turn.in   load intro turn (CSS keyframes)
 *       └ .hero__scene   scroll-driven: slides to centre, turns to face camera
 *         └ .hero__layer[data-z]   each layer sits at its own Z depth
 *           └ .in                 load intro (CSS keyframes, see intro.css)
 *             └ .hero__float      idle bob
 *
 * Load intro is CSS-only (html.is-intro). GSAP here only drives pointer,
 * idle and scroll — always on different elements, so nothing conflicts.
 *
 * Scroll story (pinned): copy recedes → collection rotates to centre stage →
 * botanicals rush past the camera → the brand promise resolves word-by-word.
 */
export function initHero({ loaderDone = Promise.resolve() } = {}) {
  const root = document.querySelector("[data-hero]");
  if (!root) return;

  const q = gsap.utils.selector(root);
  const tilt = q("[data-hero-tilt]")[0];
  const scene = q("[data-hero-scene]")[0];
  const watermark = q("[data-hero-watermark]")[0];
  const layer = (name) => q(`[data-layer="${name}"]`)[0];
  const L = {
    halo: layer("halo"),
    floor: layer("floor"),
    product: layer("product"),
    mint: layer("mint"),
    olives: layer("olives"),
    aloe: layer("aloe"),
    mintBack: layer("mint-back"),
    olivesBack: layer("olives-back"),
  };
  const botanicals = [L.mint, L.olives, L.aloe];
  const backBotanicals = [L.mintBack, L.olivesBack];
  const floats = q(".hero__float");

  const copyItems = q("[data-copy]");
  const meta = q("[data-hero-meta]");
  const handoffWords = splitWords(q("[data-hero-handoff]")[0]);

  // Every layer starts at its authored depth.
  q("[data-z]").forEach((el) => gsap.set(el, { z: Number(el.dataset.z) }));

  const mm = gsap.matchMedia();

  mm.add(
    { desktop: MQ.desktop, mobile: MQ.mobile, reduce: MQ.reduce, fine: MQ.finePointer },
    (ctx) => {
      const { desktop, reduce, fine } = ctx.conditions;

      /* ---------- Reduced motion: static composition, no pin ---------- */
      if (reduce) {
        gsap.set(handoffWords, { opacity: 1 });
        gsap.set(q("[data-hero-handoff]"), { display: "none" });
        return;
      }

      /* ---------- Resting pose (shared by intro end + scroll start) ---------- */
      const restTurn = desktop ? -14 : -8;
      gsap.set(scene, { rotationY: restTurn });
      gsap.set(watermark, { opacity: 0.6 });

      /* ---------- Intro (on load) ---------- */
      /* ---------- Idle float — starts after the intro, paused off-screen ---------- */
      const floatY = [12, -10, 14, -12, 10];
      const floatR = [3, -2.5, 2, -3, 2.5];
      const idle = floats.map((el, i) =>
        gsap.to(el, {
          y: floatY[i % floatY.length],
          rotation: floatR[i % floatR.length],
          duration: 3.6 + i * 0.45,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          paused: true,
        })
      );
      let idleOn = false;
      let heroActive = true;
      function startIdle() {
        idleOn = true;
        if (heroActive) idle.forEach((t) => t.play());
      }

      /* ---------- Pointer tilt (desktop + fine pointer only) ---------- */
      let onMove;
      if (desktop && fine) {
        const rotY = gsap.quickTo(tilt, "rotationY", { duration: 1.2, ease: "power3.out" });
        const rotX = gsap.quickTo(tilt, "rotationX", { duration: 1.2, ease: "power3.out" });
        const wmX = gsap.quickTo(watermark, "x", { duration: 1.6, ease: "power3.out" });
        onMove = (e) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          rotY(nx * 10);
          rotX(-ny * 7);
          wmX(-nx * 30);
        };
        root.addEventListener("pointermove", onMove);
      }

      /* ---------- Scroll story (pinned) ---------- */
      // Horizontal distance from the scene's resting centre to the viewport centre.
      const toCentre = () => root.clientWidth / 2 - parseFloat(getComputedStyle(scene).left);

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: desktop ? "+=170%" : "+=120%",
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            heroActive = self.isActive;
            if (idleOn) idle.forEach((t) => (self.isActive ? t.play() : t.pause()));
          },
            },
      });

      // Every scroll tween is an explicit fromTo with immediateRender:false so it
      // never captures the intro's in-flight values as its starting point.
      const FT = (targets, from, to, pos) => tl.fromTo(targets, from, { ...to, immediateRender: false }, pos);
      const zOf = (el) => Number(el.dataset.z);

      // 1 · copy + meta recede
      FT(copyItems, { y: 0, opacity: 1 }, { y: -90, opacity: 0, stagger: 0.03, duration: 0.3, ease: "power2.in" }, 0);
      FT(meta, { y: 0, opacity: 1 }, { y: 20, opacity: 0, duration: 0.15 }, 0);

      // 2 · collection turns to face the camera and takes centre stage
      if (desktop) {
        FT(scene, { rotationY: restTurn, x: 0, y: 0, scale: 1 }, { rotationY: 0, x: toCentre, y: () => -window.innerHeight * 0.06, scale: 1.06, duration: 0.6, ease: "power2.inOut" }, 0);
      } else {
        FT(scene, { rotationY: restTurn, y: 0, scale: 1 }, { rotationY: 0, y: () => -window.innerHeight * 0.16, scale: 1.16, duration: 0.6, ease: "power2.inOut" }, 0);
      }

      // 3 · botanicals rush past the camera
      const spread = desktop ? 1 : 0.6;
      const vw = (f) => () => window.innerWidth * f;
      const vh = (f) => () => window.innerHeight * f;
      const flyBy = (el, to, pos) =>
        FT(el, { z: zOf(el), x: 0, y: 0, rotation: 0, opacity: 1 }, { ...to, ease: "power2.in" }, pos);

      flyBy(L.mint, { z: 1150, x: vw(-0.45 * spread), y: vh(0.25), rotation: -35, duration: 0.65 }, 0.05);
      flyBy(L.aloe, { z: 1050, x: vw(0.4 * spread), y: vh(0.2), rotation: 25, duration: 0.65 }, 0.08);
      flyBy(L.olives, { z: 1300, x: vw(0.05), y: vh(0.45), rotation: 40, duration: 0.6 }, 0.12);
      FT(botanicals, { opacity: 1 }, { opacity: 0, duration: 0.12 }, 0.58);
      flyBy(L.mintBack, { z: 300, x: vw(0.3 * spread), y: -120, opacity: 0, duration: 0.55 }, 0.05);
      flyBy(L.olivesBack, { z: 360, x: vw(-0.3 * spread), y: -80, opacity: 0, duration: 0.55 }, 0.05);

      // 4 · atmosphere expands
      FT(L.halo, { scale: 1, opacity: 1 }, { scale: 1.9, duration: 0.7, ease: "power1.inOut" }, 0);
      FT(watermark, { scale: 1, opacity: 0.6 }, { scale: 1.25, opacity: 1, duration: 0.7, ease: "power1.inOut" }, 0);
      FT(L.floor, { scaleX: 1, opacity: 1 }, { scaleX: 1.2, opacity: 0.7, duration: 0.6 }, 0);

      // 5 · brand promise resolves word by word
      FT(
        handoffWords,
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, stagger: 0.025, duration: 0.2, ease: "power2.out" },
        0.55
      );

      // short hold at the end so the final frame can breathe
      tl.to({}, { duration: 0.15 });

      /* ---------- Start intro when the loader opens ---------- */
      // The loader has already decoded imagery, loaded fonts and run
      // ScrollTrigger.refresh() while covered — nothing heavy happens here.
      loaderDone.then(() => {
        performance.mark("mo1:hero-intro");
        document.documentElement.classList.add("is-intro");
        // Longest CSS intro (botanicals: 0.85s delay + 2.2s) → then idle floats.
        setTimeout(() => {
          performance.mark("mo1:hero-intro-done");
          startIdle();
        }, 3100);
      });

      return () => {
        if (onMove) root.removeEventListener("pointermove", onMove);
      };
    }
  );
}
