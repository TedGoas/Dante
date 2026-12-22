---
name: layout-shift
description: >-
  Find and fix layout shift (CLS) on the Dante site — content that jumps when
  fonts, images, posters, or iframes arrive, and shifts after interaction
  (nav open, click-to-play, prototype activation, label changes). Loads pages
  throttled and cold at phone and desktop widths, records each shift with the
  element that moved, and fixes the cause, never the symptom. Use when asked to
  audit or fix CLS, jumpy or janky loading, "the page jumped", flicker on load,
  or when checking the homepage performance budget (CLS < 0.1).
---

# Layout shift

Find content that moves when the viewer didn't move it, trace each move to its
cause, fix the cause, and show it's gone. Budget: **CLS < 0.1** on the homepage
(AGENTS.md › Performance budget). Treat the budget as the floor; a visible jump
on any page is a bug even when the score passes.

Not this skill: motion that feels wrong ([`motion`](../motion/SKILL.md)),
image weight ([`optimize-images`](../optimize-images/SKILL.md)), running the
server and proving a change landed ([`dev-verify`](../dev-verify/SKILL.md)).

## Rules

1. **Throttled, cold, two widths, every time.** Fast 4G + 4× CPU (the budget
   profile), cache disabled, at **390px** and **1440px**. A warm, fast load
   proves nothing.
2. **Fix the cause, not the symptom.** Every fix makes the final size known
   before the content arrives: `width`/`height` or `aspect-ratio`, a reserved
   slot, matched font metrics, `tabular-nums`, a poster the same size as the
   video. Never hide, fade, or delay content to mask a shift. A fade on content
   that moves is a slower jump.
3. **Expected movement isn't a shift.** If the viewer asked for it, right as
   they asked (opening the nav, expanding something), it's the UI responding.
   It's a shift when nothing they did explains it, or the response lands late.
4. **Don't stop at load.** Check after interaction too (see Phase 2).
5. **Measure, then look.** The Layout Instability API misses transforms,
   content inside iframes (every prototype bundle), and off-screen elements.
   Watch the page load as well as reading the numbers.

## Phase 1 — Measure on load

Start or reuse the dev server per `dev-verify`. Pages to cover: `/`, `/work/dialpad-team/`
(prototypes + click-to-play), `/labs/`, one blog post. Scope down if Ted named a page.

With a browser tool, set the viewport, throttle (DevTools › Network: Fast 4G,
Disable cache; Performance: 4× CPU), then install the observer **before**
reload: DevTools › Sources › Snippets, or paste it, reload, and read
`__shifts` after ~3s of idle:

```js
window.__shifts = [];
new PerformanceObserver((list) => {
  for (const e of list.getEntries()) {
    window.__shifts.push({
      t: Math.round(e.startTime),
      value: +e.value.toFixed(4),
      afterInput: e.hadRecentInput,
      sources: e.sources.map((s) => ({
        node: s.node && (s.node.tagName + (s.node.id ? '#' + s.node.id : '') +
          (s.node.className && typeof s.node.className === 'string'
            ? '.' + s.node.className.trim().split(/\s+/).slice(0, 3).join('.') : '')),
        from: s.previousRect, to: s.currentRect,
      })),
    });
  }
}).observe({ type: 'layout-shift', buffered: true });
```

`buffered: true` picks up shifts from before the script ran, so running it
right after load also works. Also turn on DevTools › Rendering › **Layout Shift
Regions** to see what flashes.

Without a browser: reason from the code using the causes below, and say which
findings were measured and which were inferred.

## Phase 2 — Measure after interaction

Each of these is a shift viewers hit after load. Check every surface that has it:

- Open and close the site nav (`site-nav.js`). Does the page behind jump when
  the scrollbar disappears? (Fix: `scrollbar-gutter: stable`, not padding hacks.)
- Click-to-play: poster → MP4 swap (`click-to-play-video.js`). Same box before
  and after?
- `prototypeEmbed` scroll-gated activation and `thumbPrototype` iframe preload:
  does the frame resize when the iframe loads?
- Homepage work thumbs on hover/focus (`home-work-thumb.js`) and the card fan
  (`work-card-fan.js`).
- Annotate paint-in (`text-annotate.js`): does the marked word or its line
  reflow?
- Any label that changes text (Replay, Play, counters): does it resize its
  button or push neighbors? (Fix: `tabular-nums`, reserved width.)
- Hover on links and nav items: does anything get bold or grow a border?

## Phase 3 — Diagnose and fix

The report says *what* moved; the cause is usually the thing above or beside it
that changed size. Group shifts by cause — six shifted figures are often one
shortcode missing dimensions, and one fix. Dante causes to check first:

| Cause | Where | Fix |
|-------|-------|-----|
| Font swap | `src/assets/css/site-fonts.css` (only Redaction has a metric-matched fallback; Geist has none) | Add a metric-adjusted fallback `@font-face` (`size-adjust`, `ascent-override`, `descent-override`) for the face that swaps |
| `<img>` without dimensions | Case-study Markdown figures, post images | `width`/`height` attributes from the real asset |
| Shortcode frame sized late | `lib/shortcodes/clickToPlayVideo.js`, `prototypeEmbed.js`, `thumbPrototype.js` | Box sized from the W/H args via `aspect-ratio` before the media loads |
| Proportional digits | Counters, metrics, timestamps | `font-variant-numeric: tabular-nums` |
| Scrollbar removed | Nav open, overlays | `scrollbar-gutter: stable` on `html` |
| Viewport units | `min-height: 100vh` | `100svh` for first screens (stable as the URL bar moves) |

Fix at the source: the shortcode or shared CSS rule, not each page. Follow
CSS conventions in AGENTS.md (tokens, no inline styles).

## Phase 4 — Prove it

Re-run Phase 1 and 2 on the same pages, same throttling, same widths. The
fixed shift is gone from `__shifts` and no new one appeared. If Ted wants to
see it, record the throttled load before and after (DevTools › Performance
screenshots or a browser-tool GIF).

## Output

One row per cause, worst first. Severity: **Mis-tap** (something clickable
moved while clickable), **Jump** (visible content moved with no cause the
viewer gave), **Jitter** (small or repeated: digits changing width, a 1px
border on hover).

| # | Severity | Where | What moved | Cause | Fix | Measured? |
|---|----------|-------|------------|-------|-----|-----------|
| 1 | Jump | `/work/…/` 390px | Figure below the hero, 180px at 1.2s | Poster loads without a sized box | `aspect-ratio` from W/H (`lib/shortcodes/clickToPlayVideo.js:NN`) | yes |

Every row has a `file:line`. Then one short paragraph per fix (what, why it
removes the cause, any trade-off), anything that can't be fixed here
(third-party embeds), and before/after CLS per page.

Variants: **audit only** → Phases 1–3 and the report, no edits; Ted picks.
**fix 1, 3** → apply named rows from the last report, then Phase 4.

## References

- Adapted from `fix-layout-shift` in [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) ·
  [aiforui.dev/skills/fix-layout-shift](https://aiforui.dev/skills/fix-layout-shift).
  Dante drops the Playwright + ffmpeg harness (no new deps) and uses the budget's throttle profile.
