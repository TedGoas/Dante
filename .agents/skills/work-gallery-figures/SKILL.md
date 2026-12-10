---
name: work-gallery-figures
description: >-
  Work case study gallery figures — multi-image layouts (hero-secondary, email-duo,
  sidebar-quad, integrations-stack, experiment-grid), post-hero follow-up copy,
  captioned thumbnail grids, and border/radius modifiers.
  Use when adding, editing, or styling work gallery figures in case study Markdown.
---

# Work gallery figures

Case studies use a `<section class="work-gallery">` of `<figure class="work-gallery__item">` blocks. Caption + description stay in the figure; build transforms wrap them in `.work-gallery__intro` and keep media outside. Optional follow-up paragraphs and captioned thumbnail grids sit **after** the hero.

**Canonical reference:** [reference.md](reference.md) (copy-paste HTML templates).  
**Styles:** [`src/assets/css/styles.css`](../../../src/assets/css/styles.css) (search `Reusable figure pattern` / `captioned thumbnail`).  
**Video figures:** [click-to-play](../click-to-play/SKILL.md). **Live demos:** [prototype-embed](../prototype-embed/SKILL.md) (hero), [html-embed](../html-embed/SKILL.md) (large mock), [thumb-prototype](../thumb-prototype/SKILL.md) (thumb).  
**Card fan tap toggle:** `data-card-fan` + [`src/assets/js/work-card-fan.js`](../../../src/assets/js/work-card-fan.js).

## Quick picker

| You need | Figure modifier | Media modifier | Extra |
|----------|-----------------|----------------|-------|
| Single full-width screenshot | *(none)* | `<img>` only | — |
| Desktop + mobile (email digest) | `work-gallery__item--hero-secondary` | `work-gallery__media--hero-secondary` | `work-gallery__media-main` + `work-gallery__media-secondary` |
| Two emails side by side | `…--hero-secondary` + `…--email-duo` | `…--hero-secondary` | Wider column mins (680px / 400px) |
| Email + tall mobile app | `…--hero-secondary` + `…--canfield-duo` | `…--hero-secondary` | Wider columns (640px / 768px) |
| Four panels in two columns | `work-gallery__item--sidebar-quad` | `work-gallery__media--sidebar-quad` | `.work-gallery__sidebar-quad` + `__col` |
| Three cascading cards | `work-gallery__item--integrations-stack` | `work-gallery__media--integrations-stack` | `__integrations-stack__stage` + `__back` / `__front` / `__bottom` |
| Wallpaper + hover/tap fan stack | *(usually after follow-up)* | `work-gallery__media--card-fan` | `__card-fan__bg` + `__stage` + `__card--1`…`--4`; see Dialpad cutting-room-floor |
| Tone hero + 3-column sidebar cards | `work-gallery__item--experiment-grid` | `work-gallery__media--experiment-grid` | `__experiment-grid__tone` + `__sidebar` + `__col` |
| Large native asset (e.g. MP4 frame) | `work-gallery__item--media-native` | per click-to-play, prototype embed, or img | — |
| No hairline border (keep 8px radius) | `work-gallery__item--borderless` | or `work-gallery__media--borderless` on one img | Dark / wallpaper exceptions |
| No border, no radius | `work-gallery__item--plain` | — | Floating logos |
| Process / outcome copy under hero | *(none)* | `p.work-gallery__followup` after media | Lead-column width (not breakout) |
| Two equal thumbs (~50%) | *(none)* | `work-gallery__thumbs--halves` | 2× `.work-gallery__thumb` |
| Three equal thumbs (~33%) | *(none)* | `work-gallery__thumbs--thirds` | 3× `.work-gallery__thumb` |
| Featured + secondary (~67% / ~33%) | *(none)* | `work-gallery__thumbs--wide-narrow` | 2× `.work-gallery__thumb` |
| Odd-shaped thumb in sibling-sized frame | *(none)* | `work-gallery__thumb-media--inset` | Centered, bottom-aligned; intrinsic size |
| Short card in sibling-matched matte | *(none)* | `…--inset` + `…--inset-card` | Full width, padded, white surface + shadow |

## Figure order (expanded)

1. `figcaption.work-gallery__caption` + `p.work-gallery__description` (+ optional `p.work-gallery__designers`) → wrapped into `.work-gallery__intro`
2. Hero: `<img>`, `prototypeEmbed`, click-to-play, or multi-image `.work-gallery__media`
3. Optional `p.work-gallery__followup` (one or more) — process / decision / outcome
4. Optional `div.work-gallery__thumbs` with a layout modifier — supporting screens that add something the hero does not already show

Thumbnails: swap `.work-gallery__thumb-media--placeholder` for `<img loading="lazy" …>` when artwork is ready. Captions go in `figcaption.work-gallery__thumb-caption`.

## Atmosphere backdrops (legacy — do not use)

Visually removed (`display: none`; palettes deleted). [`lib/transforms/workGalleryAtmosphere.js`](../../../lib/transforms/workGalleryAtmosphere.js) still injects `.work-gallery__backdrop` + `--atmosphere-*` classes after `workGalleryDivider` and hashes slug + figure index for stable output — leave it alone unless removing it entirely. Don't add atmosphere classes to new figures.

**Padding:** Multi-image frames use top/left/right padding tokens. `hero-secondary` uses **flush bottom** — images align to the frame’s bottom edge (`align-items: end` + zero bottom padding).

## Checklist for a new multi-image figure

1. Pick layout row from the table; copy the matching template from [reference.md](reference.md).
2. Set `width` / `height` on images; descriptive `alt`; `loading="lazy"`.
3. Add `aria-label` on the media `div` when multiple images need one summary.
4. Do not add atmosphere classes for new visual design (see legacy note above).
5. Build and check `/work/<slug>/` — spacing, bottom flush on hero-secondary, borders/radius.

## Do not

- Convert case study pages from Markdown to standalone HTML files just to host gallery HTML (HTML blocks inside Markdown are fine).
- Add npm packages or inline styles for gallery layout.
- Hardcode colors — use theme tokens.
- Rely on atmosphere backdrops for new visuals.
- Repeat the hero in the thumbnail row — thumbs should show something new (detail, other screens, process).
