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

### On a phone

DevTools device mode doesn't reproduce sticky hover after a tap, the tap
highlight flash, URL-bar effects on `vh`, iOS zoom on inputs under 16px, safe
areas, or the software keyboard. For touch or mobile fixes:

- `npm start` already listens on all interfaces. Open
  `http://<mac-LAN-IP>:8080/path/` on the phone (`ipconfig getifaddr en0`
  gives the IP).
- Inspect: iOS → Safari › Develop › the device; Android → `chrome://inspect`.
- Can't get to a phone? Say which parts you verified from code or emulation
  and which still need Ted to check on a real device. Don't call a touch fix
  "verified" from emulation.

## 4. "I still see…"

Stop design tweaks. Rule out delivery in this order: wrong file or selector → selector overridden (specificity, later rule) → wrong page/URL → server dead or on another port → wrong branch → local vs Netlify (production minifies HTML; see AGENTS.md). Only after all of that is ruled out, suggest a hard refresh.
