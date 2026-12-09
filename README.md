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
| 00 | Loader: MO1 monogram draw, real asset progress, curtain reveal | logo | ✅ built, in review |
| 01 | Hero "The Origin": pinned 3D stage | banner + header | ✅ built, in review |
| 02 | An Ongoing Impact: pinned 3D pillar ring | 4 pillars + icons | ✅ built, in review |
| 03 | Who We Are: layered parallax story (not pinned) | story copy + 3 images | ✅ built, in review |
| 04 | Featured Products: pinned 3D product stage | 4 products, prices, volumes | ✅ built, in review |
| 05 | Client Testimonials: cinematic window + floating quote (not pinned) | quote + spa image | ✅ built, in review |
| 06 | Blog Posts / Journal | 3 posts — deck fans out on scroll, "Read" cursor | ✅ built, in review |
| 07 | Footer | newsletter form, menus, social; parallax reveal + giant MO1 mark drawn on scroll | ✅ built, in review |

## Section 01: how it works

The depth stack is `stage (perspective) › tilt (pointer) › scene (scroll) › layer[data-z] › float (idle)`.
Each layer of transforms has its own element, so the pointer, scroll and idle animations never compete for the same properties.

1. **Intro on load**: the header drops in, the halo blooms, and the collection rises while turning in from −40°. The botanicals fly in from deep Z and the headline reveals line by line.
2. **Idle**: the botanicals bob on their own; on desktop with a mouse, the stage tilts toward the pointer.
3. **Scroll (pinned 170% desktop / 120% mobile)**: the copy recedes and the collection turns to face the camera and moves to centre. The botanicals then rush past the camera, the brand watermark grows, and *"Performance-driven, nutritional skincare…"* resolves word by word as the hand-off to section 02.

The page also handles these cases:
- **Reduced motion**: no pin, no Lenis, static composition.
- **Performance**: transform/opacity only, idle tweens pause off-screen, the hero image is preloaded with high fetch priority, and fonts are self-hosted.
