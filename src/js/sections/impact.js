import { gsap, ScrollTrigger, MQ } from "../core/motion.js";

/**
 * Section 02 — "An Ongoing Impact"
 *
 * Element ownership (no two systems animate the same element):
 *   [data-impact-in], list items, ring-wrap, foot → entrance (plays once)
 *   ring, disc, cards' opacity, list state/fills  → scroll scrub
 *
 * List rows are buttons: clicking one scrolls to that pillar.
 */
export function initImpact({ lenis } = {}) {
  const root = document.querySelector("[data-impact]");
  if (!root) return;

  const q = gsap.utils.selector(root);
  const ring = q("[data-impact-ring]")[0];
  const ringWrap = q("[data-impact-ringwrap]")[0];
  const cards = q("[data-impact-card]");
  const items = q("[data-impact-item]");
  const disc = q("[data-impact-disc]")[0];
  const ins = q("[data-impact-in]");
  const foot = q("[data-impact-foot]")[0];

  const N = cards.length;
  const step = 360 / N;
  const clamp01 = gsap.utils.clamp(0, 1);

  // Timeline layout (fractions of the pinned scroll): hold → turn → hold
  const TURN_START = 0.08;
  const TURN_LEN = 0.84;

  let st = null; // the pin's ScrollTrigger (for click-to-scroll)

  const mm = gsap.matchMedia();

  // NB: matchMedia only runs when at least one condition matches → list all.
  mm.add({ reduce: MQ.reduce, desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const { reduce, desktop } = ctx.conditions;

    if (reduce) {
      root.classList.add("is-static");
      items.forEach((el) => el.classList.add("is-active"));
      return () => {
        root.classList.remove("is-static");
        items.forEach((el, i) => el.classList.toggle("is-active", i === 0));
      };
    }

    /* ---------- Ring state → transforms, card facing, list ---------- */
    const state = { rot: 0 };
    const setRing = gsap.quickSetter(ring, "rotationY", "deg");
    let active = -1;

    const render = () => {
      setRing(state.rot);

      for (let i = 0; i < N; i++) {
        const a = ((i * step + state.rot) * Math.PI) / 180;
        const facing = Math.max(0, Math.cos(a));
        cards[i].style.opacity = (0.3 + 0.7 * facing).toFixed(3);
      }

      const pos = -state.rot / step; // 0 → N-1
      items.forEach((el, i) => el.style.setProperty("--fill", clamp01(pos - i + 1).toFixed(3)));

      const now = Math.round(pos);
      if (now !== active) {
        active = now;
        items.forEach((el, i) => el.classList.toggle("is-active", i === active));
      }
    };

    gsap.set(ringWrap, { rotationX: -7 });
    render();

    /* ---------- Entrance (once, as the section arrives) ---------- */
    const enter = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
    enter
      .from(ins, { yPercent: 110, duration: 1.3, stagger: 0.12, ease: "power4.out" }, 0)
      .from(items, { y: 30, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.25)
      .from(ringWrap, { y: () => window.innerHeight * 0.45, rotationX: 38, duration: 1.8 }, 0.1)
      .from(foot, { opacity: 0, duration: 1 }, 0.6);

    ScrollTrigger.create({
      trigger: root,
      start: "top 65%",
      once: true,
      onEnter: () => enter.play(),
    });

    /* ---------- Scroll story (pinned) ---------- */
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: () => "+=" + window.innerHeight * (desktop ? 2.6 : 2.1),
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
      },
    });
    st = tl.scrollTrigger;

    tl.to(state, { rot: -(N - 1) * step, duration: TURN_LEN, ease: "sine.inOut", onUpdate: render }, TURN_START)
      .fromTo(disc, { scale: 0.7 }, { scale: 1.08, duration: 1 }, 0)
      .to({}, { duration: 1 - TURN_START - TURN_LEN }, TURN_START + TURN_LEN);

    return () => {
      st = null;
    };
  });

  /* ---------- Click a pillar → scroll to it ---------- */
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-impact-goto]");
    if (!btn || !st) return;
    const i = Number(btn.dataset.impactGoto);
    // sine.inOut is symmetric, so pillar i sits at linear progress i/(N-1) of the turn.
    const progress = TURN_START + (i / (N - 1)) * TURN_LEN;
    const y = st.start + (st.end - st.start) * progress;
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  });
}
