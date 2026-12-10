---
name: labs
description: >-
  Add or update a Labs prototype at /labs/ — self-contained vanilla bundle in
  src/labs/{slug}/, Eleventy ignore/passthrough/watch wiring, index thumb, and a
  new entry prepended (newest first) to src/_data/labs.js. Use when the user
  wants a new lab, experiment, toy, or small prototype on the Labs page, or is
  fixing a lab that 404s or is missing from the index.
---

# Labs

`/labs/` is a curated thumb grid. It does **not** auto-discover folders and does **not** sort by date: [`src/labs.njk`](../../../src/labs.njk) loops [`src/_data/labs.js`](../../../src/_data/labs.js) in array order. **Placement in the array is the publish order — newest first.**

## Add a lab

1. **Bundle** — create `src/labs/{slug}/` with `index.html` plus its own CSS/JS/media. Vanilla HTML/CSS/JS; no npm dependencies without Ted's approval. Keep every asset the lab needs inside this folder (not `src/work/img/` or site-wide asset trees).
2. **Thumb** — add `th-{name}.webp` (or `.svg`) inside the lab folder. Run the [optimize-images](../optimize-images/SKILL.md) skill on it.
3. **Eleventy wiring** — in [`.eleventy.js`](../../../.eleventy.js), copy the three lines each existing lab has, grouped with their siblings:
   ```js
   config.ignores.add('src/labs/{slug}/**');
   config.addPassthroughCopy({ 'src/labs/{slug}': 'labs/{slug}' });
   config.addWatchTarget('src/labs/{slug}/');
   ```
   Without the ignore, Eleventy treats `index.html` as a template; without passthrough, the lab 404s.
4. **Index entry** — **prepend** (top of the array, never append):
   ```js
   {
     title: 'Lab Name',
     href: '/labs/{slug}/',
     image: '/labs/{slug}/th-{name}.webp',
     image_alt: 'Lab Name: one line on what it does.'
   },
   ```
5. **Lab-specific conventions** live in a README inside the lab folder (e.g. [`src/labs/ipod/README.md`](../../../src/labs/ipod/README.md) for audio + `songs.json`).

## Verify

- `npm start`, then open `http://localhost:8080/labs/` (new thumb first) and `http://localhost:8080/labs/{slug}/` (lab loads, no console errors, no 404s for assets).
- Check a narrow viewport and `prefers-reduced-motion` if the lab animates (see [motion](../motion/SKILL.md)).

## Do not

- Append to `labs.js` or add a date field and sort.
- Import site CSS/JS into the lab, or lab CSS into the site.
- Add a lab to the main nav; it's reached from `/labs/`.
