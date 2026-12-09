import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

gsap.defaults({ ease: "power3.out", duration: 1 });

ScrollTrigger.config({ ignoreMobileResize: true });

export const MQ = {
  desktop: "(min-width: 901px)",
  mobile: "(max-width: 900px)",
  reduce: "(prefers-reduced-motion: reduce)",
  finePointer: "(hover: hover) and (pointer: fine)",
};

export const prefersReducedMotion = () => window.matchMedia(MQ.reduce).matches;

export { gsap, ScrollTrigger };
