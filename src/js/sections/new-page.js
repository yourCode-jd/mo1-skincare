/** Floating link to the Vita Fresca 3D page; dismissal lasts for the session. */
const KEY = "mo1-np-dismissed";

export function initNewPageBadge() {
  const badge = document.querySelector("[data-np-badge]");
  if (!badge) return;
  try {
    if (sessionStorage.getItem(KEY)) return; // stays hidden
  } catch {}
  badge.hidden = false;
  badge.querySelector("[data-np-close]")?.addEventListener("click", () => {
    badge.hidden = true;
    try { sessionStorage.setItem(KEY, "1"); } catch {}
  });
}
