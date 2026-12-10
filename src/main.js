import "./styles/main.css";

import { initSmoothScroll, initAnchors } from "./js/core/smooth-scroll.js";
import { initHeader } from "./js/sections/header.js";
import { initHero } from "./js/sections/hero.js";
import { runLoader } from "./js/sections/loader.js";
import { initImpact } from "./js/sections/impact.js";
import { initStory } from "./js/sections/story.js";
import { initCollection } from "./js/sections/collection.js";
import { initVoices } from "./js/sections/voices.js";
import { initJournal } from "./js/sections/journal.js";
import { initFooter } from "./js/sections/footer.js";
import { initNewPageBadge } from "./js/sections/new-page.js";

// Restore at top so the hero intro always plays from its first frame.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

const lenis = initSmoothScroll();
initAnchors(lenis);

// Below the fold: set up one section per task, so no single long task blocks
// the loader's first paint. The loader starts drawing once these are done,
// and measures layout (ScrollTrigger.refresh) before it opens.
const yieldTask = () => new Promise((r) => setTimeout(r, 0));
const sectionsReady = (async () => {
  for (const init of [
    () => initImpact({ lenis }),
    () => initStory(),
    () => initCollection({ lenis }),
    () => initVoices(),
    () => initJournal(),
    () => initFooter({ lenis }),
  ]) {
    await yieldTask();
    init();
  }
})();

// Deep links (e.g. /#products from the Vita Fresca page): the browser's own
// jump happens before the pins exist, so the loader re-targets it after layout.
const hashTarget = () => {
  try {
    return location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  } catch {
    return null;
  }
};

// The loader resolves as its curtain opens; the hero intro waits on it.
const loaderDone = runLoader({ lenis, ready: sectionsReady, startAt: hashTarget });

// Above the fold: set up now (pins are created in page order — hero first).
initHeader({ lenis });
initHero({ loaderDone });
initNewPageBadge();
