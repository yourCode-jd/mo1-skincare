import { gsap, MQ } from "../core/motion.js";

/**
 * Footer
 *
 * Element ownership:
 *   [data-f-inner]        → parallax reveal (scrub)
 *   [data-f-in] / fades   → entrance (once)
 *   [data-f-col]          → entrance (once)
 *   .footer__glyph        → stroke draw + fill (scrub)
 *   form / links          → CSS hover + submit handling
 */
export function initFooter({ lenis } = {}) {
  const root = document.querySelector("[data-footer]");
  if (!root) return;

  const q = gsap.utils.selector(root);
  const inner = q("[data-f-inner]")[0];
  const glyphs = q(".footer__glyph");

  // normalise path lengths so a dash of 1 covers each glyph
  glyphs.forEach((p) => p.setAttribute("pathLength", "1"));

  initForm(q("[data-f-form]")[0], q("[data-f-status]")[0]);
  initLinks(root, lenis);

  const mm = gsap.matchMedia();
  mm.add({ reduce: MQ.reduce, desktop: MQ.desktop, mobile: MQ.mobile }, (ctx) => {
    const { reduce, desktop } = ctx.conditions;
    if (reduce) return;

    /* ---------- Reveal from beneath ---------- */
    if (desktop) {
      gsap.fromTo(
        inner,
        { yPercent: -8 },
        {
          yPercent: 0,
          ease: "none",
          scrollTrigger: { trigger: root, start: "top bottom", end: "bottom bottom", scrub: true },
        }
      );
    }

    /* ---------- Entrances ---------- */
    gsap.from(q("[data-f-in]"), {
      yPercent: 110,
      duration: 1.3,
      stagger: 0.1,
      ease: "power4.out",
      scrollTrigger: { trigger: root, start: "top 70%", once: true },
    });
    gsap.from(q("[data-f-fade]"), {
      y: 20,
      opacity: 0,
      duration: 1.1,
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: { trigger: root, start: "top 65%", once: true },
    });
    gsap.from(q("[data-f-col]"), {
      y: 40,
      opacity: 0,
      duration: 1.1,
      stagger: 0.1,
      ease: "power3.out",
      scrollTrigger: { trigger: q(".footer__menus")[0], start: "top 88%", once: true },
    });

    /* ---------- Giant mark draws itself ---------- */
    gsap
      .timeline({
        scrollTrigger: {
          trigger: q(".footer__mark")[0],
          start: "top 95%",
          end: desktop ? "bottom bottom" : "bottom 95%",
          scrub: 0.6,
        },
      })
      .fromTo(
        glyphs,
        { yPercent: 35, strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 },
        { yPercent: 0, strokeDashoffset: 0, duration: 1, stagger: 0.15, ease: "power2.out" }
      )
      .to(glyphs, { fillOpacity: 1, duration: 0.5, stagger: 0.1, ease: "none" }, 0.7);
  });
}

/* Newsletter: there is no backend yet, so validate and confirm locally. */
function initForm(form, status) {
  if (!form) return;
  const input = form.querySelector("input");
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = EMAIL.test(input.value.trim());
    form.classList.toggle("is-error", !ok);
    input.setAttribute("aria-invalid", String(!ok));
    if (!ok) {
      status.textContent = "Please enter a valid email address.";
      input.focus();
      return;
    }
    status.textContent = "Thank you — you're on the list.";
    form.reset();
    gsap.fromTo(status, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" });
  });

  input.addEventListener("input", () => {
    if (!form.classList.contains("is-error")) return;
    form.classList.remove("is-error");
    input.removeAttribute("aria-invalid");
    status.textContent = "";
  });
}

/* In-page links and "Back to top" go through Lenis for a smooth glide. */
function initLinks(root, lenis) {
  const go = (target) => (lenis ? lenis.scrollTo(target, { duration: 1.6 }) : window.scrollTo({ top: 0 }));

  root.querySelector("[data-f-top]")?.addEventListener("click", () => go(0));

  root.querySelectorAll('a[href^="#"]').forEach((a) => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    a.addEventListener("click", (e) => {
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      go(el);
    });
  });
}
