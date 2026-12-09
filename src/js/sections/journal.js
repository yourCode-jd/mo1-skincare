import { gsap, MQ } from "../core/motion.js";

/**
 * Section 06 — "Blog Posts"
 *
 * Element ownership:
 *   .journal__slot  → scroll fan-out (desktop) / fade-up (mobile)
 *   .journal__link  → CSS hover lift
 *   cursor bubble   → pointer follow (desktop, fine pointer)
 *   [data-j-in], [data-j-fade] → entrance (once)
 */
export function initJournal() {
  const root = document.querySelector("[data-journal]");
  if (!root) return;

  const q = gsap.utils.selector(root);
  const deck = q("[data-j-deck]")[0];
  const slots = q("[data-j-slot]");
  const ins = q("[data-j-in]");
  const fades = q("[data-j-fade]");
  const cursor = q("[data-j-cursor]")[0];

  const mm = gsap.matchMedia();

  mm.add({ reduce: MQ.reduce, desktop: MQ.desktop, mobile: MQ.mobile, fine: MQ.finePointer }, (ctx) => {
    const { reduce, desktop, fine } = ctx.conditions;
    if (reduce) return;

    /* ---------- Heading entrance ---------- */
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

    if (desktop) {
      /* ---------- Deck fans out (scrubbed) ---------- */
      // Distance from each card's resting column to the centre column.
      // offsetLeft ignores transforms, so it stays correct on refresh.
      const toCentre = (i) => () => slots[1].offsetLeft - slots[i].offsetLeft;
      const tilt = [-9, 0, 9];
      const turn = [22, 0, -22];

      gsap
        .timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: { trigger: deck, start: "top 92%", end: "top 30%", scrub: true, invalidateOnRefresh: true },
        })
        .fromTo(
          slots,
          {
            x: (i) => toCentre(i)(),
            y: (i) => (i === 1 ? 60 : 110),
            z: (i) => (i === 1 ? 0 : -160),
            rotation: (i) => tilt[i],
            rotationY: (i) => turn[i],
            scale: 0.9,
          },
          { x: 0, y: 0, z: 0, rotation: 0, rotationY: 0, scale: 1, stagger: 0 }
        );
    } else {
      /* ---------- Mobile: cards rise one by one ---------- */
      slots.forEach((el) =>
        gsap.from(el, {
          y: 60,
          opacity: 0,
          duration: 1.1,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        })
      );
    }

    /* ---------- "Read" cursor bubble ---------- */
    if (desktop && fine) {
      deck.classList.add("has-cursor");
      const xTo = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3.out" });
      const yTo = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3.out" });
      const move = (e) => {
        xTo(e.clientX);
        yTo(e.clientY);
      };
      const show = (e) => {
        gsap.set(cursor, { x: e.clientX, y: e.clientY });
        gsap.to(cursor, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)", overwrite: "auto" });
      };
      const hide = () => gsap.to(cursor, { opacity: 0, scale: 0.3, duration: 0.3, ease: "power2.in", overwrite: "auto" });

      const links = q("[data-j-card]");
      links.forEach((a) => {
        a.addEventListener("pointerenter", show);
        a.addEventListener("pointerleave", hide);
      });
      window.addEventListener("pointermove", move);

      return () => {
        deck.classList.remove("has-cursor");
        links.forEach((a) => {
          a.removeEventListener("pointerenter", show);
          a.removeEventListener("pointerleave", hide);
        });
        window.removeEventListener("pointermove", move);
      };
    }
  });
}
