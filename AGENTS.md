# Dante — agent guide

Personal site for Ted Goas (product designer, researcher, front-end developer): https://www.tedgoas.com/ · repo https://github.com/TedGoas/Dante

This file is the **single source of truth** for any AI coding agent. Workflow detail lives in skills under [`.agents/skills/`](.agents/skills/). See *Agent file layout* at the end before adding rules anywhere else.

**Golden rule:** when unsure about implementation details, ask before changing things.

## Commands

- `npm start` — Eleventy dev server, live reload, `http://localhost:8080`
- `npm run build` — production build to `dist/` (also builds `dist/sumble/`, `dist/loancrate/`)
- `npm run start:sumble` (:5174) / `npm run start:loancrate` (:5175) — standalone Vite + React + Tailwind prototypes, unlinked and `noindex`. Read [`sumble/AGENTS.md`](sumble/AGENTS.md) / [`loancrate/AGENTS.md`](loancrate/AGENTS.md) first. The no-framework rules below don't apply inside those folders.
- No lint step, no tests. Node 18+ (Eleventy 3); `package-lock.json` is gitignored.

## Don't touch

- **`dist/`** — generated and wiped every run. Edit `src/`, `themes/`, `lib/`, `.eleventy.js`. (Hook-enforced.)
- **`src/work/img/**/prototypes/`** bundles are prebuilt; sync them per the gallery skills, don't hand-edit hashed files.
- **Frozen homepage regions** — see [`docs/visual-design-language.md`](docs/visual-design-language.md).
- **`.impeccable/live/`, `.impeccable/critique/`** — ephemeral, gitignored.
- **New npm dependencies** — none without Ted's explicit approval.

## Site map

Homepage · Work (case studies, `src/work/`) · Labs (`/labs/`, `src/labs/`) · Bio · Blog (`src/posts/`, plus an RSS feed of all posts) · Newsletter · How I Think. Site data in `src/_data/`.

## Visual design

Read before any visual or UX work: [`PRODUCT.md`](PRODUCT.md) (register, users, anti-references), [`DESIGN.md`](DESIGN.md) (tokens, components, north star *The Editorial Lab*), [`.impeccable/design.json`](.impeccable/design.json), and [`docs/visual-design-language.md`](docs/visual-design-language.md) (guardrails, frozen regions). After major palette or component changes, re-run the impeccable skill's `document` command if it's installed; it isn't in this repo, so otherwise ask Ted.

- **Type — two roles:** Redaction for h1–h3 display; Geist for everything else (body, captions, labels, nav, footer). No monospace (`--font-mono` aliases Geist).
- **Color — single theme** in [`themes/theme.css`](themes/theme.css): Swiss light canvas `#f3f3f3`, near-black text `#141414`, dark bands for footer and homepage showcase, Swiss red `#c41230` for interactive chrome, deep amber for editorial moments only. No theme picker.
- **Buttons:** subtle; no high-contrast solid fills.
- **Logo:** reuse the existing one.

### Text annotations

Hand-drawn highlights and double underlines on single words (`{% annotate %}`, homepage only): [text-annotate skill](.agents/skills/text-annotate/SKILL.md).

## Code conventions

**Stack:** Eleventy 3, Nunjucks, Markdown, custom CSS, vanilla JS. No Tailwind, Bootstrap, React, or other framework.

**CSS** (not compiled; `src/assets/css/` and `themes/` are passthrough-copied)
- Tokens: colors, spacing, type sizes, radii come from custom properties in `themes/` (`theme.css`, `tokens-base.css`). Never hardcode color values in component CSS.
- Site styles live in [`src/assets/css/styles.css`](src/assets/css/styles.css). Components are a partial in `src/_includes/components/` plus BEM rules in `styles.css`. No `css/components/` tree, no per-component CSS entry points, no inline styles.
- `!important` only with a comment explaining why.
- Exclusions: `:not(:is(.a, .b))`, not chained `:not()`.
- Animate `transform`/`opacity`; prefer CSS over JS for visual behavior. Motion craft: [motion skill](.agents/skills/motion/SKILL.md).

**JS:** vanilla, progressive enhancement, `defer`/`async`. Before adding a `src/misc/*.js.njk` bundle, confirm a template loads its output. Gallery scripts load from the work layout's `footerScripts` only.

**HTML / content**
- Semantic elements (`nav`, `article`, …); minimal wrapper divs. Descriptive `alt` on all images; native `loading="lazy"` below the fold (no JS lazy loaders).
- No placeholder text, fake names, or dummy data.
- Blog posts and case studies are Markdown with front matter. Case studies may contain raw HTML figures and shortcodes; keep them Markdown.
- Navigation comes from collections/data, never hardcoded links.
- **Attributed quotes:** end the quoted line with `- [Author](url)` (hyphen or en dash) and Eleventy moves the link into `<footer>`. Or write `<footer>`/`<cite>` by hand.

**Images:** ship compressed final assets (slim SVG; resized raster/WebP). Don't wrap SVG thumbs in `<picture>`. After adding or changing assets, run the [optimize-images skill](.agents/skills/optimize-images/SKILL.md). Build-time `srcset` is only a proposal ([`docs/responsive-image-shortcode-proposal.md`](docs/responsive-image-shortcode-proposal.md)) and needs approval.

**Performance budget** (homepage, throttled phone: Fast 4G + 4× CPU, cold load): LCP < 2.5 s, CLS < 0.1, INP < 200 ms, transfer < 1 MB, first-party JS < 50 KB.
- Every first-party `<link>`/`<script>` for `/assets/css/`, `/assets/js/`, `/themes/` goes through `| assetUrl` (adds `?v=` hash). `netlify.toml` caches those paths `immutable`, so a bare URL ships stale code. Fonts stay bare (preloads must match `site-fonts.css`); a changed font needs a new filename.
- Internal links end in `/` (Netlify 301s the slashless form).
- Raster images: ~4× display size at q85. The audience is mostly Retina, so sharpness beats bytes. Never 10×.
- Images cache for a day (`stale-while-revalidate` a week). After editing a prototype bundle, hard-reload.

**Production HTML minify:** [`lib/transforms/minifyHtml.js`](lib/transforms/minifyHtml.js) runs only with `NODE_ENV=production`, so inline whitespace can differ on Netlify. Keep `conservativeCollapse: true`; don't patch with `&nbsp;`.

## Labs

`/labs/` order is the literal array order in [`src/_data/labs.js`](src/_data/labs.js): **prepend** new labs (newest first, no date sort). Each lab is a self-contained bundle in `src/labs/{slug}/` wired in `.eleventy.js`. Full checklist: [labs skill](.agents/skills/labs/SKILL.md).

## Work case study galleries

Figures are `<figure class="work-gallery__item">` blocks in case study Markdown; build transforms wrap caption and description into `.work-gallery__intro`. Pick the pattern, then follow its skill:

| Need | Authoring | Skill |
|------|-----------|-------|
| Multi-image layouts, follow-up copy, captioned thumbs, border/radius modifiers | BEM HTML in Markdown | [work-gallery-figures](.agents/skills/work-gallery-figures/SKILL.md) |
| Poster → lazy muted MP4 | `{% clickToPlayVideo poster, mp4, alt, W, H[, bg] %}` | [click-to-play](.agents/skills/click-to-play/SKILL.md) |
| Live hero prototype (scroll-gated, autostart, Replay) | `{% prototypeEmbed slug, title, W, H[, bg] %}` | [prototype-embed](.agents/skills/prototype-embed/SKILL.md) |
| Large fluid HTML mock ("Click around") | raw iframe HTML | [html-embed](.agents/skills/html-embed/SKILL.md) |
| Hover/focus demo inside a thumb ("Hover me!") | `{% thumbPrototype slug, title, W, H %}` | [thumb-prototype](.agents/skills/thumb-prototype/SKILL.md) |
| Figure copy (follow-up + thumb captions) | — | [case-study-copy](.agents/skills/case-study-copy/SKILL.md) |

Rules that apply to all of them:
- **Host contract:** focus, validation, or `scrollIntoView` inside an iframe must never scroll the parent page.
- **Mobile:** large fixed artboards letterbox/scale within the page's content margins. Ask before inventing another strategy.
- Bundles live in `src/work/img/{case}/prototypes/{slug}/` (served at `/assets/img/…`). `config.ignores` keeps `src/work/img/**` out of the template pipeline.
- Don't widen `.work-body` or load gallery scripts on the default layout for one figure.
- Atmosphere backdrops are legacy plumbing, hidden by CSS. Don't use them for new visuals.

## Working with agents

- **Branch first.** If a session starts on `main` and Ted hasn't named a branch, create a descriptive feature branch **before the first file edit**. Don't ask; tell Ted the branch name. (Hook-enforced: `git commit` on `main` is blocked in any tool; tools with the guard script also block edits.)
- **Commits are Ted's call.** Commit or push only when asked, using the [commit](.agents/skills/commit/SKILL.md), [push](.agents/skills/push/SKILL.md), and [pr-create](.agents/skills/pr-create/SKILL.md) skills. Stage only this task's paths and surface other agents' dirty files. Deploys are automatic from `main` via Netlify.
- **Plan, then one option.** For visual or exploratory UI, give a short plan or two concrete options, wait for a pick, then build one. Variant-picker chrome is throwaway.
- **One visual variable per polish turn**, then stop for review.
- **Fuzzy or repeated ask:** restate it in one line ("I'll change X on `/work/…`") or ask one question. A re-ask means you missed it, so confirm before redoing.
- **Prove it landed:** confirm the source file has the change, give the exact local URL, and check in a browser when one is available. Don't blame the cache until the source is verified. "I still see…" means stop and diagnose delivery. Use the [dev-verify skill](.agents/skills/dev-verify/SKILL.md).
- **Pivot after two fails:** name the abandon/pivot instead of inventing a third custom path.
- **Prefer existing skills** over re-explaining a pattern. Writing in Ted's voice: [ted-voice](.agents/skills/ted-voice/SKILL.md). Hygiene audits: [code-health](.agents/skills/code-health/SKILL.md).
- **Cloud → local port:** the PR diff plus chat transcript is the brief. Restate open decisions before coding.

## Agent file layout

One shared set for every AI tool. All guidance lives in this file and `.agents/`. Adapters only point a tool at the shared set and hold **no rules of their own**.

| Concern | Lives in | Adapters |
|---------|----------|----------|
| Rules | `AGENTS.md` | `CLAUDE.md` (one-line import) |
| Skills | `.agents/skills/{name}/SKILL.md` | `.claude/skills` (symlink) |
| Guards | [`.githooks/`](.githooks/) (any tool) and [`.agents/hooks/guard.mjs`](.agents/hooks/guard.mjs) (tools with pre-tool hooks) | `.claude/settings.json`, `.codex/hooks.json` |

- **New tool:** if it reads `AGENTS.md` and `.agents/skills/`, add nothing. If not, add only a pointer (import, symlink, or hook config), never a copy.
- **No skill support in your tool?** List `.agents/skills/`, open the matching `SKILL.md`, and follow it as plain instructions.
- **Skills:** create them in `.agents/skills/` with only `name` + `description` frontmatter. Write plain shell steps, not one tool's tool names.
- **Git hooks** block `git commit` on `main` and pushes to `main`, for every tool and for Ted. Cherry-picks, reverts, and clean merges on `main` still work locally; the push is what's stopped. `npm install` turns the hooks on, but a branch without `.githooks/` has none, so merge `main` into older branches first. Agents never use `--no-verify`; that bypass is Ted's.
- **Guard script** blocks the same things earlier, plus edits under `dist/` and file edits on `main`. It ignores files outside the repo. Some tools make you trust project hooks once (Codex: `/hooks`; Grok Build terminal: `/hooks-trust`).
- `npm run check` fails if common tool-specific rules, skills, or commands files appear. It doesn't know every tool.
- **Keep it lean:** rules here are only for what an agent can't infer from the code. Audit periodically (issue #265).
