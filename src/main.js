import "./styles/main.css";

import { initSmoothScroll } from "./js/core/smooth-scroll.js";
import { initHeader } from "./js/sections/header.js";
import { initHero } from "./js/sections/hero.js";
import { runLoader } from "./js/sections/loader.js";
import { initImpact } from "./js/sections/impact.js";
import { initStory } from "./js/sections/story.js";
import { initCollection } from "./js/sections/collection.js";
import { initVoices } from "./js/sections/voices.js";
import { initJournal } from "./js/sections/journal.js";
import { initFooter } from "./js/sections/footer.js";

// Restore at top so the hero intro always plays from its first frame.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

const lenis = initSmoothScroll();

// The loader resolves as its curtain opens; the hero intro waits on it.
const loaderDone = runLoader({ lenis });

initHeader({ lenis });
initHero({ loaderDone });
initImpact({ lenis });
initStory();
initCollection({ lenis });
initVoices();
// Next sections register here once approved, in page order:
initJournal();
initFooter({ lenis });

