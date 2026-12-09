/**
 * Minimal word splitter (no GSAP SplitText dependency).
 * The visible words are aria-hidden; a visually-hidden copy of the whole
 * sentence keeps it readable for screen readers (aria-label is not allowed
 * on plain <p> elements).
 */
export function splitWords(el) {
  if (!el || el.dataset.split) return [...el.querySelectorAll(".word")];

  const text = el.textContent.trim().replace(/\s+/g, " ");
  el.textContent = "";

  const sr = document.createElement("span");
  sr.className = "visually-hidden";
  sr.textContent = text;
  el.appendChild(sr);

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
