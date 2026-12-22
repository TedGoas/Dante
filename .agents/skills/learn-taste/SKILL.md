---
name: learn-taste
description: >-
  Turn Ted's design and workflow corrections from a session into durable repo
  rules, each with its why, so every harness (Claude Code, Codex, Cursor) stops
  repeating the mistake. Proposes rules and writes only the approved ones, to
  AGENTS.md, the matching skill, docs/visual-design-language.md, or a
  lib/checks/ check. Run only when Ted asks (/learn-taste, "learn from this
  session", "write down what I corrected"); never on your own initiative.
---

# Learn taste

Every correction Ted makes is taste the agent didn't have. Per-harness memory
only helps one tool; this skill writes the rule into the repo where every
agent reads it. It only writes rules. It never changes site code, and it never
adds a rule Ted didn't express.

## Rules

1. **Only Ted's taste.** Every rule traces back to something Ted said, edited,
   or confirmed. Never add a rule because it seems like good practice.
2. **Never invent a why.** If Ted gave no reason, propose one marked
   *inferred* and ask. A wrong why gets stretched to cases it doesn't fit.
3. **Propose, then stop.** Show every candidate; write only what Ted approves.
4. **A check beats a sentence.** If a violation can be found by matching code
   (a raw hex in component CSS, `transition: all`, a bare `/assets/` URL
   without `| assetUrl`), propose a `lib/checks/*.check.js` plus a one-line rule.
5. **Write for an agent that wasn't here.** No "like we discussed". Name the
   component class, value, token, and file.

## 1. Collect

Read the session from the first turn (and earlier transcripts if Ted names
them). Look for five signals:

| Signal | Example |
|--------|---------|
| Explicit correction | "No, subtler — not a solid fill" |
| Silent edit | Ted changed a value in a file you wrote (diff against what you wrote) |
| Repeated nudge | "Smaller." → "Still too big." → "OK" — record where it landed, not the steps |
| Revert or rejection | "Undo that", picking option B, deleting something you added |
| Confirmed non-obvious choice | "Yes, keep the caption outside the figure" |

Capture Ted's exact words (or the diff), what you did, and what he wanted.
Skip bugs, one-page content ("headline should say X"), and corrections to your
understanding of the task.

## 2. Filter

For each correction:

- Would a fresh agent working on a *different* component make the same
  mistake? **No** → skip (one-off).
- Does an existing rule already cover it? Check AGENTS.md, the relevant skill,
  `docs/visual-design-language.md`, PRODUCT.md, DESIGN.md.
  - Same rule exists → it failed. **Rewrite it stricter** (a number, a token,
    "never") instead of adding a duplicate.
  - Contradicts → **conflict**; show both, Ted picks.
- Checkable by matching code → **check candidate**.

## 3. Generalize

Pick the narrowest level that would have prevented the mistake next time:
not the instance ("the Labs card gets…"), not universal ("never use
borders"), but the class ("image cards on dark bands…"). Same correction on two
components is evidence for the class level. Write it strictly: real values and
token names, "always"/"never", softer only if Ted framed it as a preference.

Self-test: read only the rule and its why, picture the original task. Would an
agent that knows nothing else produce what Ted wanted? If not, add the value,
token, or exception.

## 4. Where it goes

| Kind of rule | Destination |
|--------------|-------------|
| Visual guardrail (color, type, layout, frozen regions) | `docs/visual-design-language.md` |
| Pattern-specific (gallery figures, motion, embeds, copy) | The matching `.agents/skills/{name}/SKILL.md` |
| Workflow or code convention across the repo | `AGENTS.md`, matching section — keep it lean |
| Checkable by code | New `lib/checks/{name}.check.js` (picked up by `npm run check`) + one-line rule above |

**Never write to DESIGN.md** — `/impeccable document` regenerates it. Never
write rules into harness adapters (`CLAUDE.md`, `.cursor/rules/`); AGENTS.md ›
Agent file layout.

Entry format — the comment keeps the date and Ted's words so a later conflict
shows which is newer:

```md
- **Buttons on dark bands use the ghost style, never a solid fill.**
  Why: solid fills read as high-contrast chrome and fight the editorial tone.
  <!-- 2026-12-22: "no, subtler — not a solid fill" -->
```

## 5. Report, then stop

| # | Ted said | Rule | Why | Where |
|---|----------|------|-----|-------|
| 1 | "…" | … | … (or *inferred:* …) | `docs/visual-design-language.md` › … |

Then: **Needs your answer** (each *inferred* why, ambiguous level — one line
each with a recommendation), **Conflicts**, **Make it a check** (exact check
code and what it flags today), **Skipped** (one line each, so Ted can
override). Close with: "Say `write all` or `write 1, 3`."

No corrections this session? Say so in one line. That's a good result.

## 6. Write on approval

Write only approved items and show the diff. For a check: add it, run
`npm run check`, and if it flags existing code, report the count and ask
whether to fix or relax — never fix site code without asking. Commit only when
Ted asks (`commit` skill).

**Prune variant** (`/learn-taste prune`): read the destinations above and
propose merges for duplicates, fixes for contradictions, and stricter wording
for vague rules. Same propose-then-stop rule.

## References

- Adapted from `learn-taste` in [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) ·
  [aiforui.dev/skills/learn-taste](https://aiforui.dev/skills/learn-taste).
  Dante routes rules to AGENTS.md, skills, and `lib/checks/` instead of DESIGN.md.
