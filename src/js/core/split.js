/**
 * Minimal word splitter (no GSAP SplitText dependency).
 * Keeps the original string on aria-label so screen readers read it whole.
 */
export function splitWords(el) {
  if (!el || el.dataset.split) return [...el.querySelectorAll(".word")];

  const text = el.textContent.trim().replace(/\s+/g, " ");
  el.setAttribute("aria-label", text);
  el.textContent = "";

  const words = text.split(" ").map((w, i, arr) => {
    const span = document.createElement("span");
    span.className = "word";
    span.setAttribute("aria-hidden", "true");
    span.textContent = w;
    el.appendChild(span);
    if (i < arr.length - 1) el.appendChild(document.createTextNode(" "));
    return span;
  });

  el.dataset.split = "true";
  return words;
}
