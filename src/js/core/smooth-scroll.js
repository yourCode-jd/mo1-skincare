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

/**
 * In-page links: "#id" glides to its section (through Lenis when active);
 * a bare "#" is a placeholder for a page that doesn't exist yet, and must
 * not throw the reader back to the top. Skip links keep native behaviour
 * so focus moves with them.
 */
export function initAnchors(lenis) {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || a.classList.contains("skip-link")) return;
    const id = a.getAttribute("href");
    if (id === "#") return e.preventDefault();
    const el = document.getElementById(id.slice(1));
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView();
  });
}
