---
name: click-to-play
description: >-
  Work gallery video figures — clickToPlayVideo shortcode for a static poster
  that lazy-loads a muted MP4 on demand, with optional wallpaper background or
  object-view-box crop. Use when adding, sizing, or debugging a video figure on
  a case study page.
---

# Click-to-play video

Use when a work case study figure should show a **static poster** first and **lazy-load** an MP4 on demand. Native `<video>` controls appear after the first play; audio stays **muted**. For live interactive demos use [prototype-embed](../prototype-embed/SKILL.md) instead.

## Authoring (Markdown work pages)

```njk
{% clickToPlayVideo "/path/to/poster.svg", "/path/to/video.mp4", "Descriptive alt text.", WIDTH, HEIGHT %}
```

Optional sixth argument, one of:

- A CSS `object-view-box` for the poster when the SVG export includes extra canvas (e.g. Launchpad: `"xywh(92px 8px 1440px 900px)"`).
- A background image path (e.g. `.jpg`). **Do not** pass an empty string before it — Eleventy drops empty shortcode args.

Poster and video must match the same artboard (`WIDTH` × `HEIGHT` px). Wrap the figure in `work-gallery__item--media-native` for native width.

**With a background image:** the frame is **1440px max width** and **32px + `HEIGHT` + 32px** tall (derived from the overlay, not the wallpaper file). The JPG fills the frame (`object-fit: cover`); the poster sits centered on top with a visible play affordance; the video stays at native `WIDTH` × `HEIGHT` with `--radius-work-gallery-image` corners.

## Implementation map

| Piece | Location |
|-------|----------|
| Shortcode | [`lib/shortcodes/clickToPlayVideo.js`](../../../lib/shortcodes/clickToPlayVideo.js) |
| Partial | [`src/_includes/components/click-to-play-video.njk`](../../../src/_includes/components/click-to-play-video.njk) |
| Expansion before Markdown | [`lib/preprocessors/expandClickToPlayVideo.js`](../../../lib/preprocessors/expandClickToPlayVideo.js) (wired in `.eleventy.js`) |
| Gallery DOM | [`lib/transforms/workGalleryDivider.js`](../../../lib/transforms/workGalleryDivider.js) keeps media outside `.work-gallery__intro` |
| Script | [`src/assets/js/click-to-play-video.js`](../../../src/assets/js/click-to-play-video.js) via [`src/misc/click-to-play.js.njk`](../../../src/misc/click-to-play.js.njk) |
| Load scope | [`src/_includes/layouts/work.njk`](../../../src/_includes/layouts/work.njk) `footerScripts` only |
| Styles | `styles.css` — `.click-to-play`, `.writing .work-gallery__item > .work-gallery__media.click-to-play` |
| Radius token | `--radius-work-gallery-image` (8px) in [`themes/tokens-base.css`](../../../themes/tokens-base.css); `--radius-click-to-play` aliases it |

## UX

- Hover or keyboard focus on the wallpaper reveals a centered play affordance.
- `prefers-reduced-motion: reduce`: poster only — no video, no start control.

## Do not

- Widen `.work-body` or load the script on the default layout for a single figure.
- Unmute or autoplay.
