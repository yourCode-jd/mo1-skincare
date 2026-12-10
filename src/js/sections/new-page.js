/**
 * Floating link to the Vita Fresca 3D page.
 * - dismissal lasts for the session
 * - tucks away while the footer's bottom bar (copyright, socials) is on screen
 */
const KEY = "mo1-np-dismissed";

export function initNewPageBadge() {
  const badge = document.querySelector("[data-np-badge]");
  if (!badge) return;
  try {
    if (sessionStorage.getItem(KEY)) return; // stays hidden
  } catch {}
  badge.hidden = false;

  const bar = document.querySelector(".footer__bar");
  const io = bar && "IntersectionObserver" in window
    ? new IntersectionObserver(([e]) => badge.classList.toggle("is-tucked", e.isIntersecting))
    : null;
  io?.observe(bar);

  badge.querySelector("[data-np-close]")?.addEventListener("click", () => {
    badge.hidden = true;
    io?.disconnect();
    try { sessionStorage.setItem(KEY, "1"); } catch {}
  });
}
