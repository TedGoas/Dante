---
name: motion
description: >-
  Motion and interaction craft for Dante — homepage thumbs, work-gallery
  embeds, site chrome, and future subtle UI motion. Purpose/frequency gates,
  two speeds, strong ease-out craft, interruptible transitions, soft exits,
  staged demo entrances, tip groups, choreography, reduced-motion, and
  vanilla-only constraints. Use when adding or polishing animation,
  transitions, hover demos, play/reset sequences, tooltips with motion, or
  when the user mentions motion, animation, interaction polish, easing, or
  prefers-reduced-motion.
---

# Motion & interaction

Quiet, purposeful motion. Confidence comes from timing and restraint — not
ornament. Every motion has a cause; simplify to what the viewer needs; the
resting/poster frame must tell the story alone.

Vanilla CSS/JS only; no motion libraries unless Ted explicitly approves.

**Related wiring skills (do not duplicate):**  
[`thumb-prototype`](../thumb-prototype/SKILL.md) · [`prototype-embed`](../prototype-embed/SKILL.md) · [`html-embed`](../html-embed/SKILL.md)  
Homepage host: [`src/assets/js/home-work-thumb.js`](../../../src/assets/js/home-work-thumb.js) (`dante-home-thumb-play` / `reset`).

**Reference bundles (motion already at this bar):**  
[`analyticsgpt-thumb`](../../../src/work/img/dialpad-team/prototypes/analyticsgpt-thumb/) · [`visits-chart`](../../../src/work/img/canfield/prototypes/visits-chart/) · [`overview-thumb`](../../../src/work/img/stackoverflow/prototypes/overview-thumb/)

Existing thumb CSS may still use the older ease-out curve. New motion uses the
tokens below. Retokening live CSS is a separate visual pass.

## When to use

- Polishing or authoring animated thumbs, prototype demos, or site transitions
- Play → hold → reset sequences; tooltip / marker entrance; crossfades
- User asks for motion/interaction upgrades or “make it feel smoother”

## Decide

Run these in order. If the motion fails the gate, write no animation.

1. **Frequency gate**
   - **100+/day or keyboard** (shortcuts, command-style jumps, arrow-key
     selection): **no animation. Ever.**
   - **Tens/day** (hover, list paths, frequent toggles): near-imperceptible
     only — opacity or color at ~0–100ms, or nothing.
   - **Occasional** site chrome (nav, markers, tips, small UI): standard
     animation.
   - **Rare / first-time / storytelling** thumbs and demos: the delight and
     explanation budget lives here.
2. **Purpose first** — Name one purpose before building: **feedback**,
   **spatial consistency**, **state indication**, **preventing a jarring
   change**, **explanation**, or **delight**. Delight only at the rare tier.
   “It looks cool” on a frequently seen control is a reason to skip. Functional
   data the viewer is reading should not move for style, except when a thumb
   is explaining a change.
3. **Two speeds** — Site chrome / press feedback stays **under ~300ms**.
   Storytelling thumbs/demos may run longer (e.g. chart draw ~700ms) but stay
   front-loaded via ease-out; don’t slow feedback to match story timing.

| Element | Duration |
|---------|----------|
| Press feedback | 100–160ms |
| Tooltips, small popovers | 125–200ms |
| Dropdowns, selects | 150–250ms |
| Storytelling thumbs / demos | Can be longer |

## Craft

1. **Soft swaps** — Never hard-cut finished → empty in one paint. Fade/scale
   out (~140–180ms), settle, then build. Keep elements mounted through exit
   when a transition is visible. Exit along the same path as enter. Exits can
   be a bit faster than enters, and they happen together — no reverse stagger.
2. **Stage before content** — Storytelling thumbs: short chrome/card enter
   (opacity + small `translateY` / `scale`), then the chart or demo motion.
   Site chrome: **one entrance per container**. If the panel enters, its
   contents are already there.
3. **Transform & opacity only** — Prefer `transform` / `opacity`. `clip-path`
   is allowed for reveals. Measured `height` is allowed for accordions.
   Otherwise avoid layout (`width`, `height`, `top`/`left`, `margin`). Prefer
   `translateY(100%)` over hardcoded pixel travel when the element’s own size
   is the distance. Never `transition: all` — name the properties.
4. **Curves** — Never ease-in on UI. Built-in CSS easings are often too soft.
   Default tokens for **new** motion:

   ```css
   --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
   --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
   ```

   Enter/exit: `--ease-out`. Movement already on screen: `--ease-in-out`.
   Hover/color: `ease`. Constant motion (progress, marquee): `linear`. Keep
   one family per composition. In JS, sample the same cubic-bezier rather than
   a weaker built-in ease.
5. **Enter from scale ≥ ~0.9** — Don’t animate from `scale(0)`; ~0.93–0.97
   feels natural. Press feedback on site chrome: `:active` `scale(0.97)` with
   ~160ms `--ease-out` when it fits (not required inside every product-mock
   iframe). Asymmetric timing: slow while the person is deciding, snappy when
   the system responds.
6. **Origin-aware** — Popovers/menus/tips scale from the trigger
   (`transform-origin` toward the opener), not default center. Modals stay
   centered.
7. **Tips are soft** — Opacity + slight scale (~120–160ms). Fade out before
   `hidden`. Gate tips until the entrance finishes; on unlock, activate under
   `:hover` / `:focus` if the pointer is parked. Position tips with CSS vars,
   but do not animate a parent custom property to drive child transforms. Set
   `transform` on the moving element.
8. **Tooltip groups** — First tip in a group may delay slightly; once one is
   open, subsequent tips in the same group open **instantly with no enter
   animation**.
9. **Blur last resort** — `filter: blur(2px)` on a crossfade only when opacity
   alone still feels harsh. Keep animated blur under 20px. Never as default
   decoration.
10. **Interruptible** — Rapidly toggled chrome and hover play/reset use CSS
    transitions, not keyframes. Transitions retarget from the current value;
    keyframes restart from zero. Prefer CSS for predetermined motion. Use
    WAAPI (`element.animate()`) when JS needs control without a library.
    Never make the viewer wait for motion: state changes on the action.
    Mid-flight hover-out or reset must not jump, restart, or stick.
11. **Hover gating** — Gate hover motion with
    `@media (hover: hover) and (pointer: fine)`. Touch fires false hovers on
    tap.

## Choreograph

1. **Centralize beats** — Named `*_MS` constants + a short beat comment at the
   top of the demo/script. Drive CSS durations from custom properties when JS
   waits on them (no magic `0.55s` vs `580` drift). CSS and JS share one set
   of named constants.
2. **Cause** — Every move has a cause. Leave/reset may snap while hidden or use
   a short settle (~200ms); never play a story **backwards** in view (soft exit
   → rebuild, not reverse rewind).
3. **Beats with a payoff** — Demos: about 3–5 beats max; cut motion that doesn’t
   clarify. Overlap related responses; stagger demo groups ~40–80ms in reading
   order. Occasional group entrances: 30–80ms, non-uniform, never blocking
   clicks. No stagger on high-frequency or keyboard UI.
4. **Change only what changed** — Prefer updating the digits or state that
   changed; avoid full-string thrash when cheap. Reserve width for counting
   metrics so siblings don’t slide.
5. **Payoff holds** — After the climax, hold. Homepage thumbs: play once, hold —
   don’t invent loops by default.

```text
play → soft exit finished → staged chrome enter → content build → tips ready → hold
```

Site chrome (nav, markers, small UI) usually only needs soft enter/exit +
reduced-motion — not a full play sequence.

## Ship

1. **Token-safe play/reset** — Bump a run token; clear timers/RAF; strip
   transition classes. Mid-leave reset must not leave stuck dual states.
   Interrupt from the current frame, not from the last animation’s end.
2. **Reduced motion** — Thumbs and demos: `prefers-reduced-motion: reduce` →
   jump to the calm resting/final frame; kill typewriter, fades, draws, and
   new transitions in CSS `@media`. Host may skip play entirely (homepage
   thumbs already do). Site chrome: prefer gentler opacity/color over
   movement. Do not change the sitewide `0.01ms` kill switch in
   [`src/assets/css/styles.css`](../../../src/assets/css/styles.css) unless
   Ted asks.
3. **Resting frame = final** — First paint, poster, and reset target match the
   hold state (no blank flash, no layout jump). The still must tell the story
   alone.
4. **Feel-check** — When a crossfade or origin is hard to judge from code,
   slow the motion 2–5× or step it in DevTools. `will-change` only after a
   visible 1px shift or measured jank.

### Host message contracts

| Context | Play | Reset |
|---------|------|-------|
| Homepage work thumbs | `dante-home-thumb-play` | `dante-home-thumb-reset` |
| Work gallery thumbs | `dante-thumb-prototype-play` | `dante-thumb-prototype-reset` |
| Hero prototypes | scroll gate + `autostart`; Replay via `dante-prototype-*` | see prototype-embed |

Do not mix message types across hosts.

### QA checklist

- No vertical jump or hard blank flash on play
- Soft exit → stage → build → tips (or calm chrome-only fade)
- Leave/reset mid-sequence: no stuck classes or dual views; interrupt from the current frame
- Tips only after ready; parked hover still tips when unlocked; tip groups instant after first
- `prefers-reduced-motion`: final/resting frame only
- Verify **source** files (not `dist/`); give the exact local URL

## Don't

- Add npm motion libraries (`motion`, GSAP, Framer, Stageshow kit, etc.) without asking
- Import Stageshow React/`film.mjs`/faux cursors as a default for Dante thumbs
- Use marketing “hero loop 10–16s” as a homepage rule — play once on hover, hold
- Animate layout properties or use `!important` to force transitions
- Use `transition: all`
- Ease-in for enter/exit, or animate from `scale(0)`
- Delay keyboard selection or high-frequency hover with motion
- Make the viewer wait for an animation to finish before the next action
- Invent a third mobile/host strategy when an existing embed skill already defines one
- Duplicate host/shortcode docs here — link the wiring skill instead

## References

- [Emil Kowalski — You Don’t Need Animations](https://emilkowal.ski/ui/you-dont-need-animations)
- [Emil Kowalski — 7 Practical Animation Tips](https://emilkowal.ski/ui/7-practical-animation-tips)
- [emilkowalski/skills](https://github.com/emilkowalski/skills) — source notes for animate, choreograph, interrupt, and review standards; do not install those skills
- [Benji Taylor — Stageshow](https://benji.org/stageshow#for-now)
- [benjitaylor/skills — stageshow](https://github.com/benjitaylor/skills/tree/main/stageshow)
