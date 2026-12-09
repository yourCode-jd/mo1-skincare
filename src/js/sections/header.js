import { ScrollTrigger } from "../core/motion.js";

/**
 * Header behaviour:
 *  - glass background + collapsed promo strip once scrolled
 *  - hides on scroll-down, returns on scroll-up
 *  - mobile burger menu (locks Lenis while open)
 */
export function initHeader({ lenis }) {
  const header = document.querySelector("[data-header]");
  const burger = header?.querySelector("[data-burger]");
  if (!header) return;

  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate(self) {
      const y = self.scroll();
      header.classList.toggle("is-scrolled", y > 24);
      if (header.classList.contains("is-open")) return;
      header.classList.toggle("is-hidden", self.direction === 1 && y > window.innerHeight * 0.6);
    },
  });

  const setOpen = (open) => {
    header.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (lenis) open ? lenis.stop() : lenis.start();
  };

  burger?.addEventListener("click", () => setOpen(!header.classList.contains("is-open")));
  header.querySelectorAll(".nav__link").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("is-open")) setOpen(false);
  });
}
