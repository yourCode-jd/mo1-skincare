# MO1 — Immersive Landing Page

Vite + vanilla JS + GSAP/ScrollTrigger + Lenis. No framework, no Tailwind.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # → dist/
```

## Source of truth

Figma `moi` › page *19-07-2023* › frame **home-2** (`44:38`). Figma provides the **content, assets, colours and type**.
The layout and motion are new and do not copy the Figma composition. A reference render is in `docs/figma-reference-home.png`.

## Structure

```
index.html                  page shell (header + sections, semantic HTML)
vite.config.js
public/assets/              all Figma exports, grouped by where they're used
  brand/   logo.svg
  icons/   search, profile, cart, arrows, chevrons, user, clock, btn-dot
  hero/    product-cluster.png, mint/olives/aloe.png (alpha cut-outs), halo.svg
  products/ purifica, nutriente, luce-dorata, vita-fresca (.png cut-outs)
  story/   model.jpg, dropper-bottles.png, detail.png
  impact/  eco-friendly, organic, vegan, cruelty-free (.svg)
  testimonials/ spa.png, quote.svg
  blog/    inner-glow.jpg, dark-circles.png, healthier-skin.png
src/
  main.js                   boot: Lenis → header → sections
  styles/
    tokens.css              design tokens (colour, type scale, space, motion, z)
    base.css                reset, utilities, line-mask, reduced-motion
    components/button.css   brand "dot" CTA
    sections/*.css          one file per section
  js/
    core/motion.js          GSAP + ScrollTrigger registration, media queries
    core/smooth-scroll.js   Lenis driven by the GSAP ticker
    core/split.js           accessible word splitter
    data/content.js         every piece of Figma copy/product data, verbatim
    sections/*.js           one module per section (initX())
```

## Design tokens (from Figma)

| Token | Value | Used for |
|---|---|---|
| `--c-sage` | `#8cad82` | accent, "100% Organic", promo bar, CTAs |
| `--c-sand` | `#e4e0d5` | button dot, testimonial panel |
| `--c-taupe` | `#b7a497` | volume pills, social icons |
| `--c-bark` | `#433932` | button label/arrow |
| `--c-ink` / `--c-text` | `#222` / `#444` | headings / body |
| `--c-canvas` | `#f6f6f6` | page background |
| Type | Work Sans 300–700 | all UI (self-hosted via @fontsource) |
| Script | High Summit → *Mrs Saint Delafield* stand-in | "Get your best" |

## Section plan

| # | Section | Figma content | Status |
|---|---|---|---|
| 00 | Loader: MO1 monogram draw, real asset progress, curtain reveal | logo | ✅ built |
| 01 | Hero "The Origin": pinned 3D stage | banner + header | ✅ built |
| 02 | An Ongoing Impact: pinned 3D pillar ring | 4 pillars + icons | ✅ built |
| 03 | Who We Are: layered parallax story (not pinned) | story copy + 3 images | ✅ built |
| 04 | Featured Products: pinned 3D product stage | 4 products, prices, volumes | ✅ built |
| 05 | Client Testimonials: cinematic window + floating quote (not pinned) | quote + spa image | ✅ built |
| 06 | Blog Posts / Journal | 3 posts — deck fans out on scroll, "Read" cursor | ✅ built |
| 07 | Footer | newsletter form, menus, social; parallax reveal + giant MO1 mark drawn on scroll | ✅ built |

## Section 01: how it works

The depth stack is `stage (perspective) › tilt (pointer) › scene (scroll) › layer[data-z] › float (idle)`.
Each layer of transforms has its own element, so the pointer, scroll and idle animations never compete for the same properties.

1. **Intro on load**: the header drops in, the halo blooms, and the collection rises while turning in from −40°. The botanicals fly in from deep Z and the headline reveals line by line.
2. **Idle**: the botanicals bob on their own; on desktop with a mouse, the stage tilts toward the pointer.
3. **Scroll (pinned 170% desktop / 120% mobile)**: the copy recedes and the collection turns to face the camera and moves to centre. The botanicals then rush past the camera, the brand watermark grows, and *"Performance-driven, nutritional skincare…"* resolves word by word as the hand-off to section 02.

The page also handles these cases:
- **Reduced motion**: no pin, no Lenis, static composition.
- **Performance**: transform/opacity only, idle tweens pause off-screen, the hero image is preloaded with high fetch priority, and fonts are self-hosted.

## Quality pass (Lighthouse, production build)

| | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Desktop | 100 | 96 | 100 | 100 |
| Mobile (throttled) | 94 | 96 | 100 | 100 |

- **Start-up:** the header and hero set up immediately. The sections below the fold set up one per task (`src/main.js`), and the loader waits for all of them before it draws. Mobile Total Blocking Time went from 240 ms to 70–160 ms.
- **Veil:** an inline `<head>` script and style hide the hero until the loader opens, so it never flashes before the CSS loads. A 10s failsafe removes the veil if the loader never runs.
- **Images:** `srcset` variants (`*-480/360/560.webp`) for the story and blog images. Product images are lazy-loaded. The original PNG/JPG files in `public/assets` aren't used by the page and can be moved out of `public/` before deploying.
- **Accessibility:** split text keeps a visually-hidden copy instead of `aria-label` on `<p>`. `--c-faint` and `--c-subtle` were darkened to meet AA. `--c-sage-ink` is used for small accent text. Button names now include their visible text.
- **Known and accepted:** words not yet revealed by the scroll animation are dim on purpose and fail Lighthouse's contrast check. Screen readers get the full sentence from the hidden copy.
- **SEO:** `robots.txt`, a robots meta tag, Open Graph and Twitter tags. These need the production domain: `<link rel="canonical">`, `og:url`, `og:image` (absolute URLs), `sitemap.xml` and Organization JSON-LD.

## Page 2: Vita Fresca, "One drop" (`/vita-fresca/`)

The main page links here through a floating "New · Vita Fresca in 3D" badge (bottom right). Its markup sits just before `<main>` in `index.html`, styles in `src/styles/components/new-page.css`, and logic in `src/js/sections/new-page.js`. The badge appears once the loader finishes, and if dismissed it stays hidden for the browser session.

A standalone 3D product story. It's a separate entry in `vite.config.js` and shares only the tokens, base styles, fonts and core modules with the main page. The main page's files are untouched.

| # | Section | Status |
|---|---|---|
| 01 | Hero + first scroll transition (open, drop, ripple) | ✅ built |
| 02 | Inside every drop: 0 km, farm → lab → bottle (botanicals orbit and are absorbed, oil fills to 50 ml, bottle closes and turns) | ✅ built |
| 03 | The glow: an arch portrait opens to full bleed, the bottle steps forward under warm backlight, the Figma statement lights up word by word, link to the journal | ✅ built |
| 04 | Up close: exploded view with callouts drawn from the real parts (bulb, pipette, glass, 50 ml), then the finale (name, 50 ml, $48 USD, Shop Now, copyright) | ✅ built |

- `vita-fresca/index.html`: markup.
- `src/ritual/scene.js`: the Three.js bottle, modelled from lathe profiles measured from `products/vita-fresca.png`. The label is the MO1 logo drawn onto a canvas texture. Three.js loads as its own deferred chunk.
- `src/ritual/hero.js`: three state objects (`intro`, `scroll`, `pointer`), summed by the scene every frame. The pinned, scrubbed timeline drives the open → drop → ripple → settle sequence.
- `src/ritual/farm.js`: section 02. It moves the bottle through its own *offset layer* (`bottle.layer()`). The offsets are 0 at the section's start, so scrubbing back up always returns the bottle to the hero's state. The oil level is a shader uniform in ml, and the botanicals are textured planes orbiting in 3D.
- `src/ritual/glow.js`: section 03. Its own offset layer, an arch `clip-path` opening to full bleed, a halo that follows the bottle, `warm` lighting (golden backlight in the scene), and the header switching to white (`html.r-on-dark`) while the portrait is behind it.
- `src/ritual/close.js`: section 04. The scene reports part anchors each frame (`parts`), and the callout lines and labels follow them as the bottle turns. The finale ends the page.
- Fallback: with reduced motion or no WebGL, the product image is shown and nothing pins.

### Quality pass (page 2)

Lighthouse 12 results, measured on the production build (`npm run build && npm run preview`):

| | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Desktop | 100 | 100 | 100 | 100 | 0.5 s | 10 ms | 0.007 |
| Mobile | 93 | 100 | 100 | 100 | 2.2 s | 230 ms | 0 |

Before the pass, desktop scored 51 and mobile scored 35. What changed:

- **GPU guard.** Three.js only loads when there is a real GPU. A software renderer (SwiftShader, llvmpipe and similar) gets the static fallback (`html.no-gl`) instead of a slow 3D scene. Lighthouse runs on a software renderer, so the scores above measure that fallback. Add `?gl=force` to the URL to test the 3D path on such machines.
- **Hero text.** The hero intro is pure CSS keyframes, so the LCP text doesn't wait for the JS bundle. Section 02's opening lines are hidden by CSS until GSAP takes them over, so they don't flash on load.
- **Rendering cost.** Rendering runs at full rate while scrolling or moving the pointer and drops to 30 fps when idle. It pauses when the tab is hidden. Shaders are compiled ahead of time (`compileAsync`). DOM followers (ruler, halo, callouts) update only while their section is active.
- **Images.** The poster image loads eagerly because it is the LCP element. The arch portrait has a responsive `srcset` (`model-720`, `1000`, `1440` and `1920`).
- **Accessibility.**
  - Contrast fixes: the sage "fresher", the mist background (`--r-mist` changed to #e3e9db) and the copyright line.
  - One `h1`, a skip link, and decorative layers marked `aria-hidden` with empty `alt`.
- **SEO.**
  - Title and meta description, Open Graph and Twitter tags, and `robots`.
  - `Product` JSON-LD with name, brand, 50 ml, and a $48 USD offer.
  - **Still to add before launch:** `<link rel="canonical">`, `og:url` and `og:image`. They need the production domain. The main page doesn't have them either.
