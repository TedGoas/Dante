---
name: dev-verify
description: >-
  Run the Dante site locally and prove a change landed before claiming it's
  fixed — start/reuse the Eleventy dev server on :8080, confirm the edit is in
  the src/ file (never dist/), open the exact URL, and check it in a browser.
  Use after any CSS, markup, or content edit; when the user says "I still
  see…" or "nothing changed"; or when asked to run, preview, or screenshot the site.
---

# Dev verify

## 1. Confirm the source change

- The edit must be in `src/`, `themes/`, `lib/`, or `.eleventy.js` — **never `dist/`** (regenerated every run; the guard hook blocks edits there).
- `grep` the source file for the new value/selector. If it's not there, the change didn't land — stop and fix that first.

## 2. Server

- Check for a running server before starting one: `lsof -iTCP:8080 -sTCP:LISTEN`.
- If none: `npm start` (Eleventy `--serve`, live reload, `http://localhost:8080`). Run it in the background.
- Passthrough edits under `src/work/img/` or `src/labs/` sometimes don't recopy; if the page is stale, `npm run build` once.
- Sumble (`npm run start:sumble`, :5174) and LoanCrate (`npm run start:loancrate`, :5175) are separate apps — see their own `AGENTS.md`.

## 3. Look at it

- Give the exact URL (e.g. `http://localhost:8080/work/stack-overflow/`), not "the page".
- With a browser tool: load the URL, check the element (computed style or screenshot) at desktop and ~390px width, and read the console for errors.
- Without one: `curl -s http://localhost:8080/path/ | grep <expected-markup>` for markup; say you couldn't check visuals.

## 4. "I still see…"

Stop design tweaks. Rule out delivery in this order: wrong file or selector → selector overridden (specificity, later rule) → wrong page/URL → server dead or on another port → wrong branch → local vs Netlify (production minifies HTML; see AGENTS.md). Only after all of that is ruled out, suggest a hard refresh.
