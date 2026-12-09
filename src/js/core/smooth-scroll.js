import Lenis from "lenis";
import { gsap, ScrollTrigger, prefersReducedMotion } from "./motion.js";

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and
 * Lenis share a single rAF loop. Skipped entirely for reduced motion.
 */
export function initSmoothScroll() {
  if (prefersReducedMotion()) return null;

  const lenis = new Lenis({
    lerp: 0.09,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
  });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  // NOTE: GSAP's default lagSmoothing is kept on purpose: after a long frame
  // (decode, GC) animations resume smoothly instead of skipping ahead.

  return lenis;
}
