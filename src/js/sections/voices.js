import { gsap, ScrollTrigger, MQ } from "../core/motion.js";
import { splitWords } from "../core/split.js";

/**
 * Section 05 — "Client Testimonials"
 *
 * Element ownership:
 *   window      → scroll scale (opens to full size)
 *   img         → scroll drift (inside the mask)
 *   card-wrap   → scroll parallax (rises faster than the window)
 *   card        → pointer tilt (desktop, fine pointer)
 *   card-in, [data-v-in], [data-v-fade] → entrance (once)
 *   quote .word → scroll read reveal
 */
export function initVoices() {
  const root = document.querySelector("[data-voices]");
  if (!root) return;

  const q = gsap.utils.selector(root);
  const win = q("[data-v-window]")[0];
  const img = q("[data-v-img]")[0];
  const cardWrap = q("[data-v-cardwrap]")[0];
  const card = q("[data-v-card]")[0];
  const cardIn = q("[data-v-cardin]")[0];
  const ins = q("[data-v-in]");
  const fades = q("[data-v-fade]");
  const quote = q("[data-v-quote]")[0];
  const words = splitWords(quote);

  const mm = gsap.matchMedia();

  mm.add({ reduce: MQ.reduce, desktop: MQ.desktop, mobile: MQ.mobile, fine: MQ.finePointer }, (ctx) => {
    const { reduce, desktop, fine } = ctx.conditions;

    if (reduce) {
      gsap.set(words, { opacity: 1 });
      return;
    }

    /* ---------- Entrances (once) ---------- */
    gsap.from(ins, {
      yPercent: 110,
      duration: 1.3,
      stagger: 0.1,
      ease: "power4.out",
      scrollTrigger: { trigger: root, start: "top 72%", once: true },
    });
    gsap.from(fades, {
      y: 20,
      opacity: 0,
      duration: 1.1,
      ease: "power3.out",
      scrollTrigger: { trigger: root, start: "top 65%", once: true },
    });
    gsap.from(cardIn, {
      y: 50,
      opacity: 0,
      duration: 1.3,
      ease: "power3.out",
      scrollTrigger: { trigger: cardWrap, start: "top 92%", once: true },
    });

    /* ---------- Window opens + image drifts ---------- */
    gsap
      .timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: win, start: "top bottom", end: "center 45%", scrub: true },
      })
      .fromTo(win, { scale: 0.86 }, { scale: 1 }, 0)
      .fromTo(img, { scale: 1.25 }, { scale: 1.05 }, 0);

    gsap.fromTo(
      img,
      { yPercent: -3 },
      {
        yPercent: 3,
        ease: "none",
        immediateRender: false,
        scrollTrigger: { trigger: win, start: "top bottom", end: "bottom top", scrub: true },
      }
    );

    /* ---------- Card rises faster than the image (depth) ---------- */
    const lift = desktop ? 0.16 : 0.08;
    gsap.fromTo(
      cardWrap,
      { y: () => window.innerHeight * lift },
      {
        y: () => -window.innerHeight * lift * 0.6,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true },
      }
    );

    /* ---------- Quote lights up as you read ---------- */
    gsap.to(words, {
      opacity: 1,
      ease: "none",
      stagger: 0.1,
      scrollTrigger: { trigger: quote, start: "top 82%", end: "bottom 55%", scrub: true },
    });

    /* ---------- Pointer tilt on the card ---------- */
    if (desktop && fine) {
      const rx = gsap.quickTo(card, "rotationX", { duration: 0.8, ease: "power3.out" });
      const ry = gsap.quickTo(card, "rotationY", { duration: 0.8, ease: "power3.out" });
      const onMove = (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        ry(nx * 8);
        rx(-ny * 8);
      };
      const onLeave = () => {
        rx(0);
        ry(0);
      };
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", onLeave);
      return () => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
      };
    }
  });

  img.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
}
