# How I Think rewrite: handoff

Context for picking up PR [#263](https://github.com/TedGoas/Dante/pull/263) (branch `how-i-think`) in another agent. Written 2026-11-29 at the end of a Claude Code session.

## Why

The live `/how-i-think/` page was tuned for a Head of Design role. Ted's story now is an experienced designer who builds in code, has led teams as a player-coach, and has a clear point of view on AI. A separate claude.ai chat ("How I think", Career project) compared the page against Ted's interview debriefs and recommended the following. Section names in parentheses are the h2s now on the page.

- Lead with the designer, not the manager.
- Add a section on Ted's current AI design process ("My design process").
- Add beliefs that landed in interviews: slow down to go fast, one-way vs two-way doors, and "Evidence beats opinions".
- Add a section on what AI should and shouldn't automate ("Designing AI that people trust").
- Cut "How I lead" to about a third of its old length.
- Add two or three minimal diagrams.

## What's done (5 commits on `how-i-think`)

| Commit | What |
|--------|------|
| `ac78e57` | First full rewrite plus three diagram partials and their CSS |
| `fb646dc` | All diagram boxes use solid borders; the shared Prototype box gets a panel background so the dashed lane line doesn't show through |
| `be02ba4` | Ted's manual copy edits |
| `1d1147e` | ted-voice cleanup: fixed the broken Intercom link, typos, and a comma splice; rewrote the Dialpad paragraph; dropped the rhetorical questions in the trust section |
| `9ff4da3` | Glue work line tied back to the Dialpad story; removed the "regardless of direct reports" intro in How I lead |

### Page structure (`src/how-i-think.njk`)

1. Opener: "Good design makes people feel like they're in control…", plus 25 years and player-coach.
2. **My design process**: intro line, then the process diagram, then a closer about which steps Ted spends his time on.
3. **What I believe**: decision-making, slow down to go fast (links Sean Good's article), rough over beautiful, evidence beats opinions, process is a tool, one-way doors. The doors diagram follows the list.
4. **Designing AI that people trust**: cost of a mistake, the DoorDash vs payroll example, the spectrum diagram, then "So I don't put an LLM everywhere…".
5. **How I work across teams**: Dialpad feature-factory story ending with glue work, customer-facing teams, and three bullets (bring PMs and engineers in early, "yes, and here's what it costs", teaching).
6. **How I lead**: the coaching arc, then three bullets (clear feedback, product people not production artists, managers should be in the work).

### Diagrams

| Partial | Figure | Width |
|---------|--------|-------|
| `src/_includes/components/think-process.njk` | Two swim lanes ("Me + team" / "AI"), six numbered steps (Define, Research, Judge, Prototype, Refine, Ship). Prototype spans both lanes. A low-to-high fidelity axis runs along the bottom. | Wide |
| `src/_includes/components/think-spectrum.njk` | Three columns (Low stakes / The messy middle / High stakes) with examples, and a "Cheap mistakes → Costly mistakes" axis along the bottom | Wide |
| `src/_includes/components/think-doors.njk` | Two-up cards: two-way door vs one-way door | Reading column |

**Markup:**
- Each diagram is a `<figure>` whose first child is a `<figcaption>` holding a bold title (`.think-figure__heading`) and an optional summary (`.think-figure__summary`).
- Steps and columns are real `<ol>` / `<ul>` lists, so screen readers get them in order.
- Arrows are CSS (`.think-figure__arrow`), `aria-hidden`, with a visually-hidden "to" between the axis labels.

**Styles:** in `src/assets/css/styles.css`, in the block that starts `How I Think diagrams`, just after `.how-i-think-section`.
- Tinted panel (`--think-panel`), 1px solid boxes, 3px radius, and no accent color.
- Small uppercase kickers, with the title and summary at the top.
- The dashed line between the two lanes and the dashed rule inside each spectrum column are intentional. Ted likes the lane divider.
- Wide figures use `width: 100cqi`, with `container-type: inline-size` set on `.content-flow:has(.think-figure--wide)`. This lines their right edge up with the nav's right edge and avoids horizontal scroll from scrollbar width.
- Breakpoints: the process diagram stacks into a vertical list below 56rem, with a "/ Me + team" tag on each step. The spectrum stacks below 48rem, and the doors cards stack below 30rem.
- `!important` appears on list resets inside `.think-figure`, because the site-wide `.content-flow` list rule chains ten `:not()` classes (specificity 0,11,0). A comment in the CSS explains this.

### Deliberate exceptions to the design docs (approved by Ted in chat)

- **Monospace in diagrams.** `DESIGN.md` and `docs/visual-design-language.md` lock the site to two fonts (Redaction and Geist) with no mono. Ted asked for a mono look to match the style reference. The diagrams use a system mono stack via `--think-font`, with no new font files. To revert, set `--think-font: var(--font-sans)`.
- **Small type.** Diagram text is about 11 to 14px, below the site's 1.125rem type floor, to match the reference style.
- **Style reference:** the diagrams on marshallnorman.com/case-studies/dialpad-ai-platform. That means minimal schematic boxes, a tinted panel, mono labels, and no color.

## Decisions Ted made along the way

- Full rewrite, not an additive pass. HTML/CSS diagrams, not SVG.
- Remove all color from the diagrams (amber accents removed), drop the thick top borders and large radii, and make every box border solid.
- Remove "Fig. 0X" labels. Put the caption at the top as a bold title plus summary, because readers who've seen the summary first understand the diagram faster.
- Move the spectrum's "Cheap / Costly mistakes" axis to the bottom, to match the process diagram.
- The first and third diagrams (process and spectrum) go full width. The doors figure stays at text width.
- Copy follows the `ted-voice` skill (`.agents/skills/ted-voice/`): no em dashes, sentence-case headings, Oxford comma, few "X, not Y" lines, no paragraph-ending morals. The h1 "How I Think" stays Title Case to match the nav.
- Keep out of the page: interviewer names and companies from Ted's debriefs.

## Open items / next steps

1. **Review the PR** on the Netlify deploy preview at desktop and phone widths. Since the top-caption restyle, the mobile layout has only been checked through the CSS breakpoints, not visually.
2. **Fact checks only Ted can do.**
   - "Summarizing a long ticket thread" in the spectrum's low-stakes column is a placeholder example. Swap in a real one if he has it.
   - The Dialpad paragraph ("The product looked like our org chart… teams started solving problems together") is partly agent-written. Confirm it's accurate.
   - "Most of my time goes to deciding what the problem is, deciding what's good, and getting it shipped" is inferred. Confirm it.
3. **Doors figure:** decide whether it stays at text width, goes wide like the other two, or gets cut.
4. **Dashed rule inside the spectrum columns:** Ted hasn't said whether it should be solid like the box borders.
5. **Design docs:** if the mono exception sticks, add a short note to `DESIGN.md` / `docs/visual-design-language.md`, scoped to How I Think diagrams, so future agents don't "fix" it.
6. **Polish one visual variable per turn** (see `AGENTS.md`, *Working with agents*). Verify in `src/` (never `dist/`) and check http://localhost:8080/how-i-think/ before claiming a fix.

## Working norms for this repo

- `npm start` serves on http://localhost:8080 with live reload. `npm run build` produces the production build.
- Commit only when Ted asks, using the `commit` skill (title-only Conventional Commits). Never commit on `main`.
- Skills live in `.agents/skills/`. Relevant ones: `ted-voice`, `commit`, `push`, `pr-create`, `component-pattern`.
