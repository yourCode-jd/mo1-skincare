import "./ritual.css";

import { initSmoothScroll } from "../js/core/smooth-scroll.js";
import { initRitualHero } from "./hero.js";
import { initFarm } from "./farm.js";
import { initGlow } from "./glow.js";
import { initClose } from "./close.js";

// Vita Fresca — standalone 3D product story. Shares brand tokens and core
// modules with the main page but none of its sections.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);

const lenis = initSmoothScroll();
// Sections are created in page order so their pins stack correctly.
initRitualHero({ lenis }).then((bottle) => {
  initFarm({ bottle });
  initGlow({ bottle });
  initClose({ bottle });
});
