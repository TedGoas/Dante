---
name: text-annotate
description: Hand-drawn text annotations — amber highlights and red double underlines on single words via the annotate shortcode. Use when adding, editing, or debugging annotated words (currently homepage only) or the text-annotate paint-in script.
---

# Text annotations

Hand-drawn amber highlights and red double underlines on single words. Authoring: `{% annotate "word", "highlight" %}` or `{% annotate "word", "underline-double" %}`. Unknown variants throw at build time.

- Color is fixed per variant (highlight = `--color-text-marker`, underline = `--color-swiss-accent`), not per call site.
- Wrapper is `nowrap`, so annotate **single words**. Marks are `aria-hidden`.
- Stroke scales with the word; check new large-type uses in a browser.
- Used on the homepage only (`src/index.njk`). Code: `lib/shortcodes/textAnnotate.js`, partials `src/_includes/components/text-annotate*.njk` (filter defs included once in `layouts/default.njk`), `.text-annotate` in `styles.css`, paint-in script `src/assets/js/text-annotate.js` (sitewide; no-ops without marks). Without JS or under reduced motion, marks render fully drawn.
