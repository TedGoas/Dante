---
name: code-health
description: >-
  Dante-specific code hygiene sweep — orphaned JS bundles in src/misc/, scripts
  loaded on the wrong layout, unused theme tokens, legacy lazy-loading, broken
  ARIA references, and orphaned assets. Use when the user asks for a code
  sweep, cleanup, dead-code or orphan audit, or after a large feature lands.
  For general refactor/simplify of a diff, use your tool's own simplify or
  code-review feature, if it has one.
---

# Code health sweep

Report findings first; fix only what Ted approves. Run from the repo root on a feature branch.

## Dead code

- **Orphaned bundles** — every `src/misc/*.js.njk` output must be referenced by a template:
  ```bash
  for f in src/misc/*.js.njk; do out=$(grep -m1 -oE 'permalink:[^\n]+' "$f" | awk '{print $2}' | tr -d "\"'"); [ -n "$out" ] && ! grep -rqF "$out" src/_includes src/*.njk && echo "orphan: $f -> $out"; done
  ```
- **Unloaded JS** — each file in `src/assets/js/` should be included by a `src/misc/*.js.njk` bundle or a `<script>` tag.
- **Layout scope** — gallery scripts (`click-to-play`, `prototype-embed`, `thumb-prototype`, `work-html-embed`, `work-card-fan`) load from `src/_includes/layouts/work.njk` `footerScripts` only, never the default layout.
- **Legacy lazy loading** — `grep -rn 'class="lazy"' src/` should return nothing (native `loading="lazy"` only).
- **Orphaned assets** — images under `src/assets/img/`, `src/work/img/`, `src/posts/img/` that no template, Markdown, CSS, or `src/_data/` file references.

## CSS

- **Unused tokens** — custom properties defined in `themes/*.css` or `styles.css` but never read via `var()`:
  ```bash
  grep -rhoE -- '--[a-z0-9-]+:' themes src/assets/css | tr -d ':' | sort -u > /tmp/defined.txt
  grep -rhoE -- 'var\(--[a-z0-9-]+' themes src/assets/css src/_includes src/*.njk | sed 's/var(//' | sort -u > /tmp/used.txt
  comm -23 /tmp/defined.txt /tmp/used.txt
  ```
  Check JS (`style.setProperty`) before deleting anything this flags.
- **Hardcoded colors** in component CSS outside `themes/` (`grep -nE '#[0-9a-fA-F]{3,6}\b|rgb\(' src/assets/css/styles.css`).
- **Legacy plumbing** — atmosphere backdrop rules (see work-gallery-figures) and any `--font-mono` call sites that could use the Geist token directly.

## Markup

- **ARIA references resolve** (uses `find`, no globstar needed):
  ```bash
  find src -name '*.njk' -o -name '*.md' | xargs grep -ohE 'aria-(labelledby|describedby)="[^"]+"' | sed -E 's/.*="([^"]+)"/\1/' | tr ' ' '\n' | sort -u | while read id; do grep -rqF "id=\"$id\"" src || echo "missing id: $id"; done
  ```
  IDs built with Nunjucks variables show as false positives — check by hand.
- **Below-fold images** without `loading="lazy"`: `grep -rn '<img ' src/ | grep -v 'loading='`.

## After

- `npm run build` must succeed.
- Spot-check homepage, `/work/`, one case study, `/labs/`, `/blog/` at desktop and ~390px (see [dev-verify](../dev-verify/SKILL.md)).
- Commit with a `chore:` prefix (see [commit](../commit/SKILL.md)).
