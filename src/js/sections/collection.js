import { gsap, ScrollTrigger, MQ } from "../core/motion.js";

/**
 * Section 04 — "Featured Products"
 *
 * Pinned stage. Timeline time is measured in "products": time i = product i
 * fully on stage. Each swap i → i+1 runs from i + HOLD to i + 1 - HOLD.
 *
 * Element ownership:
 *   [data-col-item], giant, info, bg      → scroll swap timeline
 *   [data-col-rise], [data-col-in], rail, cta, pedestal → entrance (once)
 *   .collection__float                    → CSS idle float (paused off-screen)
 */
export function initCollection({ lenis } = {}) {
  const root = document.querySelector("[data-collection]");
  if (!root) return;

  const q = gsap.utils.selector(root);
  const items = q("[data-col-item]");
  const rises = q("[data-col-rise]");
  const giants = q("[data-col-giant]");
  const infos = q("[data-col-info]");
  const bgs = q("[data-col-bg]");
  const thumbs = q("[data-col-goto]");
  const ins = q("[data-col-in]");
  const rail = q("[data-col-rail]")[0];
  const cta = q("[data-col-cta]")[0];
  const pedestal = q("[data-col-pedestal]")[0];

  const N = items.length;
  const HOLD = 0.2;
  let st = null;

  // Idle float only while the section is on screen.
  ScrollTrigger.create({ trigger: root, start: "top bottom", end: "bottom top", toggleClass: "is-live" });

  const mm = gsap.matchMedia();

  mm.add({ reduce: MQ.reduce, desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const { reduce, desktop } = ctx.conditions;

    if (reduce) {
      root.classList.add("is-static");
      return () => root.classList.remove("is-static");
    }

    const vw = (f) => () => window.innerWidth * f * (desktop ? 1 : 0.8);

    /* ---------- Initial: only product 0 visible ---------- */
    gsap.set([...items.slice(1), ...giants.slice(1), ...infos.slice(1), ...bgs.slice(1)], { opacity: 0 });

    /* ---------- Entrance (once) ---------- */
    const enter = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
    enter
      .from(ins, { yPercent: 110, opacity: 0, duration: 1.2, stagger: 0.08, ease: "power4.out" }, 0)
      .from(pedestal, { scaleX: 0.3, opacity: 0, duration: 1.4 }, 0.1)
      .from(rises, { y: 160, opacity: 0, duration: 1.6, ease: "power4.out" }, 0.2)
      .from(rail.children, { x: 30, opacity: 0, duration: 1, stagger: 0.07 }, 0.4)
      .from(cta, { y: 20, opacity: 0, duration: 1 }, 0.6);

    ScrollTrigger.create({ trigger: root, start: "top 60%", once: true, onEnter: () => enter.play() });

    /* ---------- Swap timeline (pinned + scrubbed) ---------- */
    let active = -1;
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      thumbs.forEach((t, k) => t.classList.toggle("is-active", k === i));
    };

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: () => "+=" + window.innerHeight * (N - 1) * (desktop ? 1 : 0.85),
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: () => setActive(Math.min(N - 1, Math.floor(tl.time() + 0.5))),
      },
    });
    st = tl.scrollTrigger;

    const SWAP = 1 - HOLD * 2;
    for (let i = 0; i < N - 1; i++) {
      const at = i + HOLD;
      const a = i;
      const b = i + 1;

      // product: current turns away into depth, next swings in
      tl.to(items[a], { x: vw(-0.22), z: -520, rotationY: 42, opacity: 0, duration: SWAP * 0.75, ease: "power2.in" }, at)
        .fromTo(
          items[b],
          { x: vw(0.22), z: -520, rotationY: -42, opacity: 0 },
          { x: 0, z: 0, rotationY: 0, opacity: 1, duration: SWAP * 0.75, ease: "power2.out", immediateRender: false },
          at + SWAP * 0.25
        )
        // giant name slides through
        .to(giants[a], { xPercent: -10, opacity: 0, duration: SWAP * 0.5, ease: "power1.in" }, at)
        .fromTo(giants[b], { xPercent: 10, opacity: 0 }, { xPercent: 0, opacity: 1, duration: SWAP * 0.5, ease: "power1.out", immediateRender: false }, at + SWAP * 0.5)
        // info panel
        .to(infos[a], { y: -28, opacity: 0, duration: SWAP * 0.35, ease: "power2.in" }, at)
        .fromTo(infos[b], { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: SWAP * 0.4, ease: "power2.out", immediateRender: false }, at + SWAP * 0.55)
        // background tint (layers stack in order; the next one fades over)
        .fromTo(bgs[b], { opacity: 0 }, { opacity: 1, duration: SWAP, immediateRender: false }, at);
    }
    tl.to({}, { duration: HOLD }, N - 1 - HOLD); // final hold → total duration N-1

    setActive(0);
    return () => {
      st = null;
      active = -1;
    };
  });

  /* ---------- Rail click → scroll to product ---------- */
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-col-goto]");
    if (!btn || !st) return;
    const i = Number(btn.dataset.colGoto);
    const y = st.start + (st.end - st.start) * (i / (N - 1));
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  });
}
