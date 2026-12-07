---
name: prototype-embed
description: >-
  Work gallery interactive prototypes — sync static bundles into
  src/work/img/{case}/prototypes/{slug}/, wire prototypeEmbed shortcode, scroll-gated
  iframe activation, autostart demos, and Replay postMessage. Use when adding,
  updating, or debugging Dialpad prototype embeds on case study pages.
---

# Prototype embed

Use when a work case study figure should show a **live interactive prototype** (iframe) instead of a click-to-play video. Bundles stay in-repo under [`src/work/img/{case}/prototypes/{slug}/`](../../../src/work/img/) so prototype CSS/JS never collides with the main site and Netlify does not depend on remote github.io iframes.

**Host page script:** work layout only — [`src/_includes/layouts/work.njk`](../../../src/_includes/layouts/work.njk) `footerScripts`.

## Valid slugs

| Slug | Case folder | Poster (auto) |
|------|-------------|----------------|
| `analytics-gpt` | `dialpad-team` | `/assets/img/dialpad-team/dialpad-team-analyticsgpt.svg` |
| `launchpad` | `dialpad-team` | `/assets/img/dialpad-team/dialpad-team-launchpad.svg` |
| `ai-chatbot` | `dialpad-team` | `/assets/img/dialpad-team/dialpad-team-chatbot.svg` |
| `scorecards` | `dialpad` | `/assets/img/dialpad/dialpad-ic-scorecards.svg` |
| `scorecards-v1-mvp` | `scorecards` | `/assets/img/scorecards/scorecards-v1-mvp-poster.webp` |
| `scorecards-v1-ai-questions` | `scorecards` | `/assets/img/scorecards/scorecards-v1-ai-questions-poster.webp` |
| `scorecards-v3-llm-questions` | `scorecards` | `/assets/img/scorecards/scorecards-v3-llm-questions-poster.webp` |
| `scorecards-future` | `scorecards` | `/assets/img/scorecards/scorecards-future-poster.webp` |
| `ai-receptionist` | `dialpad` | `/assets/img/dialpad/dialpad-ic-receptionist.svg` |

Adding a new slug requires updating `VALID_SLUGS`, `CASE_BY_SLUG`, and `POSTER_BY_SLUG` in [`lib/shortcodes/prototypeEmbed.js`](../../../lib/shortcodes/prototypeEmbed.js) (and committing the new bundle). Ask before inventing a new slug.

## Authoring (Markdown work pages)

```njk
{% prototypeEmbed "analytics-gpt", "Dialpad AnalyticsGPT design.", 1440, 900 %}
{% prototypeEmbed "ai-chatbot", "Dialpad chatbot design.", 384, 600, "/assets/img/dialpad-team/dialpad-team-chatbot-bg.jpg" %}
```

Args: `slug`, `title` (iframe `title`), `width`, `height`, optional `background` image path (same wallpaper pattern as click-to-play). Do not pass an empty string before a background path — Eleventy drops empty shortcode args.

Wrap the figure with `work-gallery__item--media-native` when the embed should sit at native width (see work-gallery-figures).

## Update / sync workflow

1. Rebuild the embed bundle externally (or from a local [`.sizzle-reel/`](../../../.sizzle-reel/) checkout — gitignored, not a submodule).
2. Copy output into `src/work/img/{case}/prototypes/{slug}/` (`index.html` + hashed JS/CSS under `assets/`). Rewrite absolute script/CSS URLs in `index.html` to `/assets/img/{case}/prototypes/{slug}/…`. Remove stale hashed files from a previous build for that slug.
3. Keep everything in Dante — no remote iframe `src` to github.io or other hosts.
4. **Visual QA after large syncs:** Compare spacing, color, and type to the sizzle source, but **keep intentional Dante cuts** (trimmed screens, gallery framing). A dedicated UI pass after the port is worth it — workflow sync alone often leaves design drift.
5. Commit only the changed slug folder(s) plus any shortcode/poster wiring (see **commit** skill dirty-tree rules).

## Host-page behavior (do not reimplement ad hoc)

| Behavior | Detail |
|----------|--------|
| Scroll gate | ~35% visible, then **1s** delay before `data-src` → `src?autostart=1` |
| Cancel | Scrolling away before the delay clears the timer |
| Replay | Iframe posts `{ type: 'dante-prototype-demo-complete' }` → centered Replay button; click sends `{ type: 'dante-prototype-replay' }` via `postMessage` (no iframe reload) |
| Reduced motion | Skip activation JS; static poster + link to open prototype in a new tab |
| Host scroll | In-iframe focus / validation / `scrollIntoView` must **not** scroll the parent case-study page |
| Mobile | Large fixed artboards letterbox/scale within page content margins; ask before a different strategy |

## Implementation map

| Piece | Location |
|-------|----------|
| Bundles (committed) | `src/work/img/{case}/prototypes/{slug}/` — `index.html` + hashed JS/CSS |
| Shortcode | [`lib/shortcodes/prototypeEmbed.js`](../../../lib/shortcodes/prototypeEmbed.js) |
| Partial | [`src/_includes/components/prototype-embed.njk`](../../../src/_includes/components/prototype-embed.njk) |
| Expansion before Markdown | [`lib/preprocessors/expandPrototypeEmbed.js`](../../../lib/preprocessors/expandPrototypeEmbed.js) (wired in `.eleventy.js`) |
| Scroll-gate script | [`src/assets/js/prototype-embed.js`](../../../src/assets/js/prototype-embed.js) via [`src/misc/prototype-embed.js.njk`](../../../src/misc/prototype-embed.js.njk) |
| Styles | `styles.css` — `.prototype-embed` |
| Deploy output | `dist/assets/img/{case}/prototypes/{slug}/index.html` (passthrough from `src/work/img/`) |
| Template ignore | `config.ignores` in `.eleventy.js` — `src/work/img/**` is passthrough-only (keeps `work.11tydata.js` from rewriting permalinks). Not `.eleventyignore`, so `--serve` still live-reloads. |

## In-bundle demo conventions

When editing prototype bundle JS (cursor autoplay, multi-screen sequences):

- Honor `?autostart=1` (and ignore autoplay under reduced motion inside the iframe when feasible).
- On demo finish, `parent.postMessage({ type: 'dante-prototype-demo-complete' }, '*')`.
- Listen for `message` with `data.type === 'dante-prototype-replay'` and restart the sequence without a full navigation.
- Prefer scripted cursor: hover → click → pause → next screen; keep timing calm, not noisy.

## Checklist

1. Valid slug + matching poster path and case folder in shortcode maps.
2. Bundle committed under `src/work/img/{case}/prototypes/{slug}/`.
3. Shortcode on the Markdown work page with correct width/height (and background if needed).
4. Build; open `/work/<case-study>/`; scroll into view; confirm autostart, demo complete → Replay, reduced-motion poster path; after a sync, spot-check visual parity vs source (keeping intentional cuts); confirm iframe interactions do not scroll the host page.
5. Stage only prototype-related paths when committing.

## Do not

- Point the iframe at a remote demo host.
- Load `prototype-embed.js` on the default (non-work) layout for a one-off figure.
- Add npm packages for embed chrome — vanilla JS + existing CSS tokens only.
- Let iframe focus or validation scroll the parent page.
- Scoop unrelated dirty-tree files into the same commit.
