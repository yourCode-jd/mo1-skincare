import { gsap, ScrollTrigger, MQ } from "../core/motion.js";
import { splitWords } from "../core/split.js";

/**
 * Section 03 — "Who We Are"
 *
 * Element ownership (no two systems animate the same element):
 *   .story__frame          → scroll parallax (y / 3D tilt)
 *   .story__reveal, .pop   → entrance reveal (once)
 *   img                    → scroll scale (counter-parallax inside the mask)
 *   [data-story-in]        → heading entrance (once)
 *   lead .word             → scroll "read" reveal
 */
export function initStory() {
  const root = document.querySelector("[data-story]");
  if (!root) return;

  const q = gsap.utils.selector(root);
  const visual = q("[data-story-visual]")[0];
  const frame = (n) => q(`[data-story-frame="${n}"]`)[0];
  const model = frame("model");
  const bottles = frame("bottles");
  const detail = frame("detail");
  const [modelImg, bottlesImg] = q("[data-story-img]");
  const reveals = q("[data-story-reveal]");
  const pop = q("[data-story-pop]")[0];
  const ring = q("[data-story-ring]")[0];
  const ins = q("[data-story-in]");
  const lead = q("[data-story-lead]")[0];
  const fades = q("[data-story-fade]");
  const words = splitWords(lead);

  const mm = gsap.matchMedia();

  mm.add({ reduce: MQ.reduce, desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const { reduce, desktop } = ctx.conditions;

    if (reduce) {
      gsap.set(words, { opacity: 1 });
      return;
    }

    const k = desktop ? 1 : 0.6; // parallax amplitude
    const vh = (f) => () => window.innerHeight * f * k;

    /* ---------- Heading entrance ---------- */
    gsap.from(ins, {
      yPercent: 110,
      duration: 1.3,
      stagger: 0.1,
      ease: "power4.out",
      scrollTrigger: { trigger: root.querySelector(".story__intro"), start: "top 82%", once: true },
    });

    /* ---------- Photo reveal: curtains lift, inset pops ---------- */
    const reveal = gsap.timeline({
      paused: true,
      scrollTrigger: { trigger: visual, start: "top 72%", once: true, onEnter: () => reveal.play() },
    });
    reveal
      .from(reveals, { yPercent: 101, duration: 1.5, stagger: 0.22, ease: "power4.inOut" })
      .from(pop, { scale: 0, rotation: -35, duration: 1.1, ease: "back.out(1.7)" }, 0.95);

    /* ---------- Supporting copy ---------- */
    fades.forEach((el) =>
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 1.1,
        ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      })
    );

    /* ---------- Layered parallax across the section's passage ---------- */
    gsap
      .timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: visual, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true },
      })
      .fromTo(model, { y: vh(0.06) }, { y: vh(-0.06) }, 0)
      .fromTo(modelImg, { scale: 1.2 }, { scale: 1.02 }, 0)
      .fromTo(bottles, { y: vh(0.18), rotationY: -18, rotationX: 5 }, { y: vh(-0.14), rotationY: 8, rotationX: -3 }, 0)
      .fromTo(bottlesImg, { scale: 1.14 }, { scale: 1 }, 0)
      .fromTo(detail, { y: vh(0.3), rotation: -12 }, { y: vh(-0.26), rotation: 10 }, 0)
      .fromTo(ring, { y: vh(0.12), rotation: 0 }, { y: vh(-0.12), rotation: 180 }, 0);

    /* ---------- Lead paragraph lights up as you read ---------- */
    gsap.to(words, {
      opacity: 1,
      ease: "none",
      stagger: 0.1,
      scrollTrigger: { trigger: lead, start: "top 80%", end: "bottom 50%", scrub: true },
    });
  });

  // Lazy images change nothing in layout (fixed boxes), but refresh once
  // they're in so end positions are exact.
  root.querySelectorAll("img").forEach((img) => img.addEventListener("load", () => ScrollTrigger.refresh(), { once: true }));
}
