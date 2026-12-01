# LoanCrate prototype — agent notes

Read this before working in `loancrate/`. The root [`AGENTS.md`](../AGENTS.md) still applies to repo-wide rules (ask before new deps, Ted handles commits and merges, never edit `dist/`). Its rules about the main site's stack and visual design do **not** apply here.

## Goal

- A **standalone product prototype** for a design exercise for [LoanCrate](https://www.loancrate.com/), an AI-assisted mortgage Loan Origination System. AI reviews documents on arrival, auto-processes them, and generates conditions from extracted data.
- **Current build: the notifications inbox** (see *Inbox (D3 agent briefing)*). Alongside it, the toolkit: a style guide, a pipeline, and an example loan detail view (see *Exercise toolkit*).
- Ted has no product login, so the visual language comes from loancrate.com's marketing site and the product mockup on its homepage.
- It lives at **`tedgoas.com/loancrate`** and must stay **hidden**: nothing on the site links to it, it's not in the sitemap or RSS, and it's `noindex`.
- It must **not inherit anything from Dante**: no shared CSS, tokens, layouts, scripts, or Eleventy templates.

## Domain

**Read [`DOMAIN.md`](DOMAIN.md) before designing anything.** It covers the mortgage domain: the loan lifecycle, roles, the 1003, conditions, the large-deposit/LOX rule, post-closing QC, and what all of that means for design. Use its vocabulary in UI copy and seed data. The exercise may be mortgage-specific or a generic problem with parallels to it. Either way, frame decisions the way LoanCrate would: humans decide and AI prepares, show the evidence, exceptions first, and keep an audit trail.

## Stack

Same as `sumble/`: Vite + React 19 + TypeScript + Tailwind CSS v4 + shadcn-style components (Radix + `class-variance-authority` + `tailwind-merge`) + `lucide-react` + **TanStack Table v9**. loancrate.com itself is stock Tailwind v4, so tokens map onto Tailwind's default palette. Package set is identical to Sumble's (approved by Ted). Adding any further dependency needs approval. Select and radio are **native** elements styled with Tailwind, so no extra Radix packages.

TanStack Table v9 has a different API from v8. Read the notes in [`sumble/AGENTS.md`](../sumble/AGENTS.md#tanstack-table-v9-important) before touching tables.

## Commands (run from repo root)

| Command | What it does |
|---------|--------------|
| `npm install` | `postinstall` also installs `sumble/` and `loancrate/` |
| `npm run start:loancrate` | Vite dev server → **http://localhost:5175/loancrate/** |
| `npm run build:loancrate` | Type-check + build into `dist/loancrate/` |
| `npm run build` | Full production build (Eleventy, Sumble, LoanCrate) |

## How it's wired (and kept hidden)

| Piece | Location |
|-------|----------|
| App root | `loancrate/` (sibling of `src/`, so Eleventy never processes it) |
| Base path + output | `vite.config.ts`: `base: '/loancrate/'`, `outDir: ../dist/loancrate`, port 5175 |
| Root scripts | `package.json`: `postinstall`, `build:loancrate`, `start:loancrate`, `build` |
| noindex | `index.html` `<meta name="robots">` + `netlify.toml` `X-Robots-Tag` for `/loancrate/*` |
| Fonts | Google Fonts link in `index.html` (Inter, Instrument Serif). The site CSP already allows `fonts.googleapis.com` / `fonts.gstatic.com`. Don't add other CDNs without updating `netlify.toml` and asking |

Never link to `/loancrate` from `src/`, and never import from `src/`, `themes/`, or `lib/`.

## Design direction (from loancrate.com, Nov 2026)

Pulled from `https://www.loancrate.com/assets/css/main.css` and inline styles on the homepage product mockup. All tokens live in `src/index.css` (`@theme`). Change colors there, not in components.

| Area | Values |
|------|--------|
| Fonts | Inter for UI and headings. h1–h4 weight 500, letter-spacing −0.03em, `ss01` + `cv11`. **Instrument Serif** (`font-display`, often italic) for display accents only. Their CSS also loads EB Garamond, which isn't used here |
| Text | Headings gray-900 `#111827`, body gray-600, meta gray-500, placeholder gray-400 |
| Surfaces | White page, gray-50 table header and footer, gray-100 hover and code |
| Borders | gray-200 dividers and inputs, gray-300 checkbox and radio |
| Primary button | `#111827` fill, white text, 36px, `rounded-xl`, `shadow-button` (`0 6px 12px #2f01970a, 0 3px 6px #2f01970f, 0 1px 2px #2f019714`) |
| Secondary button | White, `#e0d8f0` border, `#26114a` text, same shadow |
| Accent | Indigo for AI and "New" (indigo-50 / indigo-500–600). Blue-600 links, blue-500 focus |
| Status | emerald (clear), amber (warning/flag), red-600 (error/destructive) |
| Radius | lg .5rem (small controls), xl .75rem (buttons, inputs), 2xl 1rem (cards), full (badges, chips) |
| Density | App body 14px/22px (their marketing body is 17px/1.8). Table rows about 44px |

Don't copy LoanCrate's logo or imagery. The kit uses a placeholder "L" mark. All loan data is made up.

## Code map

```
loancrate/src/
  App.tsx                      Top bar + hash routes: #/kit[/section], #/inbox[?item=], #/pipeline, #/loan/{id}. ToastProvider + InboxProvider + SteeringProvider + TooltipProvider
  index.css                    Tailwind + @theme tokens (incl. --color-ai*, paper, motion keyframes), dialog motion, reduced motion
  lib/
    utils.ts                   cn() = clsx + tailwind-merge
    seed.ts                    mulberry32 PRNG, FIXED_NOW (2026-11-23), daysFromNow/daysUntil/relativeTime, money formatters
    use-media-query.ts         useMediaQuery()
    motion.ts                  MOTION beats, usePrefersReducedMotion, useGlide, useFlip, useElapsed, useReveal
  data/                        All fake + seeded. Vocabulary from DOMAIN.md
    loans.ts                   Pipeline. loan-0…3 are rich files (DEMO_LOAN_ID = loan-0); closing + rate-lock dates
    documents.ts               Documents → pages of positioned blocks → extracted fields with % regions + confidence
    conditions.ts              Conditions with category/status/source/owner/due, AI "why", full history; CURRENT_USER
    application.ts             Stated 1003 values + compareApplication(loanId) → match / mismatch / missing
    traces.ts                  Per-document AI step traces; traceFor(doc) falls back to classify + extract
    summaries.ts               Streamed loan summary segments + cited sources (loan-0)
    proposals.ts               AI-proposed 1003 edits for the diff table (loan-0)
    automations.ts             What the AI did on its own (tool chips)
    uploads.ts                 Upload queue seed (task rows)
    copilot.ts                 Scripted copilot per item: suggestions, intents (regex → reply, optional regenerated ArtifactVersion)
    inbox.ts                   Inbox cast (7 loans, separate from loans.ts), items per folder with detail unions, overnight log, trust bars
  components/ui/               Kit (edit freely)
    button badge chip card field input textarea select radio checkbox
    dropdown-menu popover tooltip icon-button table
    dialog (Dialog + Sheet, native <dialog>)  tabs (roving tabindex)  toast (provider + useToast)
    skeleton  empty-state  kbd  progress (Spinner, Progress, AiWorking with shimmer + elapsed)
    segmented (SegmentedControl, gliding pill)  command (CommandPalette, ⌘K)
  components/ai/
    confidence.ts              CONFIDENCE thresholds (only place) + confidenceLevel()
    ConfidenceIndicator.tsx    icon + text; full | compact
    AiSuggestion.tsx           AI value with accept / modify / reject / why; cell | field | card; useAiSuggestion()
    AiConditionCard.tsx        Condition with trigger, rule, evidence, status actions, waive/dismiss/reject dialogs
    ActivityLog.tsx            Audit trail, AI vs human actors
    AiTrace.tsx                Step-by-step "what the AI did", collapsible, optional live reveal
    AiSummary.tsx              Streamed summary with citation chips + source cards
    ReviewQueue.tsx            One-at-a-time review, lowest confidence first, A/E/R/J/K
    DiffTable.tsx              Proposed edits sweep through rows; accept/reject per row or all
    TaskRows.tsx               Upload/processing rows + useSimulatedTasks() demo driver
    ToolChips.tsx              Compact chips for automatic AI actions
  components/evidence/
    DocumentPage.tsx           Renders a fake page (container-query type, so zoom = width)
    DocumentViewer.tsx         Page + highlights + field list; pages, zoom, versions; loading/failed/low-quality; focusField()
    reviews.ts                 useFieldReviews(): shared accept/modify/reject state per field
    SelectionActions.tsx       Select text on a page → Create condition / Ask AI / Flag
  components/data-table/       Generic TanStack v9 table (+ onRowClick)
  features/
    kit/                       StyleGuide.tsx, ToolkitSections.tsx, PatternSections.tsx (every component, every state), layout.tsx
    inbox/
      store.tsx                InboxProvider + useInbox(): items, sections (lowRisk/judgment/alsoYou/waiting/fyi), ticks, my-conditions deltas; every action snapshots for toast Undo
      route.ts                 inboxHref(item?)
      BriefPage.tsx            The page: review queue (low risk + needs judgment), also needs you, FYI; right column panels; every open slides in the review drawer
      ReviewDrawer.tsx         Wide drawer (≤1360px): queue | item (max 660) | copilot. Snapshot queue, pause-then-advance, J/K/A/R/E/C
      Copilot.tsx              Chat for the current item: thinking, replies with sources, version cards, suggestion chips, composer
      steering.tsx             SteeringProvider + useSteering(item): per-item thread, versions, active version
      ItemDetail.tsx           Item header (tag, loan, chips, my-conditions projection, version switcher) + bodies: income, question, plan, alert, mention, quick, waiting, fyi
      QueueRows.tsx            QueueRow (low: checkbox · judgment: dot + Review/Answer), CompactRow, ConfidenceBar
      SidePanels.tsx           OvernightPanel (with per-entry Undo), WaitingPanel, TrustCard
      parts.tsx                KindTag, UrgencyChip, LoanProgress, AgentAvatar, Eyebrow
    pipeline/                  PipelinePage, PipelineTable, columns (loan # links to #/loan/{id})
    loan/
      LoanDetailShell.tsx      Layout with slots: header / documents / documentsCompact / viewer / panel
      LoanHeader.tsx           Identity + Deadline (closing, rate lock urgency)
      DocumentList.tsx         Grouped by type, filters, status, version, to-review count; DocumentPicker
      LoanPanel.tsx            Tabs: Conditions / Data (1003 vs docs) / Activity
      LoanDetail.tsx           Example composition wiring all of the above. Copy this to start a screen
```

## Inbox (D3 agent briefing)

Notifications for a processor (Dana, corner = Processing), built as Direction 3 from the Claude Design canvas (https://claude.ai/artifact/E54o3yk6Fv3S3wLPrCK9pF, artboards D3a and D3b). A D6 folder-inbox version came first; Ted rejected it because folders hide things behind clicks.

- **Everything is in the open on one page.** No folder navigation. Left: the **Review queue** batched by risk, **Also needs you** (not from the agent), and **FYI** (collapsed). Right (sticky): **What I did overnight**, **Waiting on others**, and **Trust settings**.
- **Risk batches come from confidence + the trust dial:**
  - *Low risk*: at or above the category's bar and batchable. Rows are ticked by default, and **Approve all** approves the ticked ones.
  - *Needs your judgment*: below the bar, or an "always review" category. **Start review** (or Enter) opens the drawer.
- **The review drawer (`#/inbox?item=`)** opens over the brief, so there's no page change. A full review page was tried and rejected because the page-to-page jump felt wrong. The drawer is wide (up to 1360px) with three columns: the queue (every open section, snapshotted so decided items stay with a check), the item (capped at 660px), and the copilot (in a nested Sheet below 1240px; the queue becomes a select below 1100px). A decision pauses on the result, then advances to the next open item. Keys: J/K, A, R, E, C or / for the copilot, Esc to close.
- **Copilot steering:** ask why, or steer ("what if the rate is 6.25%?", "keep the payment under $3,200", "get DTI under 41%", "use the lower bonus year", "base salary only"). Steering regenerates the item as a new version: a switcher in the item header, changed cells struck old → new with a sweep, ops and steps marked Changed or Removed, and a warning banner when the agent disagrees. Approve uses the active version and records it in the outcome. Replies are scripted in `data/copilot.ts` (no model call), and new versions are built from the original. To add a scenario, add an intent there. `&demo=<text>` on `#/inbox?item=` sends a message on load, for screenshots.
- **Micro-interactions (after beautifului.dev), all off under reduced motion:**
  - Copilot thinking checks off steps one by one, with a shimmer on the current step.
  - While a regenerate is pending, the item shows "Regenerating…" with an indeterminate bar, and the affected table, ops or steps dim under a passing light (`.regenerating`).
  - Changed values roll in (`Roll`, `animate-roll-in`) with a cell sweep; changed ops stagger in; the version card pops in; the version pill glides.
  - Chat bubbles grow from their tail (`animate-bubble-in`); used suggestion chips get a check.
  - Batch approve shows "Approving N…", then a check pops in, then the rows slide out (`animate-row-exit`) and the rest FLIP up.
  - The decided check in the queue pops in (`animate-check-pop`); the "N of M left" count rolls; the Done banner pops in.
- **Income item:** operations can be unticked to skip them, Edit values (E) edits the qualifying income inline, and there's a note to the agent.
- **Urgency is a property** (chips on every row), not a section. **My corner:** "My conditions 14 of 22 → 15 if you approve" with a projected bar segment.
- **Live:** every action updates counts, the nav badge, and loan progress, with toast Undo. The overnight panel's Undo expands to per-loan entries that reopen conditions.
- **Not built:** the bell popover and trust settings (these show info toasts).

## Exercise toolkit

Generic pieces for "AI working on a loan file". Recombine; don't treat `LoanDetail` as the answer.

| Need | Use |
|------|-----|
| AI-extracted value anywhere | `<AiSuggestion density="cell" \| "field" \| "card">`. Local state: `{...useAiSuggestion({ value })}`. Shared state: `useFieldReviews().handlersFor(field)` |
| Show confidence | `<ConfidenceIndicator value={0.82} />` (compact in tables). Change thresholds only in `confidence.ts` |
| "Why did the AI do this?" | Condition `why` block in `AiConditionCard`, or pass `onShowEvidence` to `AiSuggestion` |
| Jump to evidence | `viewerRef.current.focusField(fieldId)` or `activeFieldId` prop on `DocumentViewer` |
| A new screen | Copy `features/loan/LoanDetail.tsx`, keep `LoanDetailShell`, swap the slots |
| Queue / list of work | `DataTable` + a `columns.tsx` (see `features/pipeline/`); `onRowClick` for mouse, a link in the first cell for keyboard |
| Confirm a consequential action | `Dialog` with a required `Field` (see `ReasonDialog` in `AiConditionCard`) |
| Side detail without leaving | `Sheet` |
| Feedback after an action | `useToast().toast({ tone, title, action: { label: 'Undo', onClick } })` |
| AI in progress | `AiWorking`, `Progress tone="ai"`, `Skeleton`, `AiSuggestion state="loading"` |
| Audit trail | `ActivityLog` with `activityForLoan(conditions)` or your own `HistoryEntry[]` |
| Deadline urgency | `Deadline` from `LoanHeader.tsx` |
| Show the AI's work | `AiTrace` with `traceFor(doc)` (or your own steps); `live` to reveal step by step |
| AI-written prose with sources | `AiSummary` (segments + `{ cite: n }`) |
| Lots of suggestions to clear fast | `ReviewQueue` in a `Sheet` with `reviewOrder()` + `useFieldReviews()` |
| AI proposes edits to structured data | `DiffTable` rows `{ current, proposed, reason, evidence }` |
| Work in progress / uploads | `TaskRows` + `useSimulatedTasks()` |
| "The AI already did these" | `ToolChips` |
| Act on part of a document | `onSelectionAction` on `DocumentViewer` (or wrap anything in `SelectionActions`) |
| Jump anywhere | ⌘K `CommandPalette`; deep links `#/loan/{id}?doc=` / `?condition=` |
| A sliding indicator | `useGlide()` (see `tabs.tsx`, `segmented.tsx`, `DocumentList`) |
| A list that reorders | `useFlip(ref, [keys])` + `data-flip-key` on children |

**Seed data worth knowing (loan-0, Avery Brennan, purchase):** $48,500 Oct 14 deposit (AI LOX condition), stale Oct 13 paystub, W-2 name "Avery M. Brenan", blurry Sep statement (0.42 balance confidence), Oct statement v1 → v2, unsigned handwritten LOX (rejected, re-requested), undisclosed Lakeshore auto loan (1003 $640/mo vs credit $1,015/mo), appraisal still processing, rate lock expiring in 2 days. loan-1 (refinance): $12,000 deposit with no LOX (refinance exception), failed tax-return upload. loan-2: gift letter + matching wire. loan-3: $60,000 transfer, AI condition **waived**.

**Decisions:** the "dismiss as not applicable" action sets status `waived` with action text "Dismissed as not applicable" (no separate status, to keep the 7 statuses from the brief). Rejecting a received item records "Rejected" and then "Re-requested" and returns the condition to `requested`. The current user is a processor (`CURRENT_USER`). Times are relative to `FIXED_NOW`, not the real clock.

## Motion

Patterns are inspired by [beautifului.dev](https://www.beautifului.dev/) (loading state, thinking, streaming text, approval card, diff table, task rows, tool chips, search, selection actions, sidebar glide). Its motion values aren't public, so the craft follows the repo skill [`.cursor/skills/motion/SKILL.md`](../.cursor/skills/motion/SKILL.md).

- **Beats** live in `MOTION` (`src/lib/motion.ts`), and the CSS keyframes in `index.css` match them: ease `cubic-bezier(0.23, 1, 0.32, 1)`, chrome 120–220ms, exits 140ms, stagger 50ms, stream 28ms/word, sweep 270ms/row.
- **Never animate text on load.** Streaming only answers an action (Regenerate, a copilot message). `AiSummary` takes `stream` for the rare case that needs it on load.
- **Menus, popovers, and tooltips** use `.popover-motion` / `.tooltip-motion`: they grow from the trigger (Radix origin) and leave faster than they arrive. Tooltips after the first in a group open instantly with no animation.
- **Inbox beats** live in `MOTION` too: `settle`, `approveWork`, `approveHold`, `thinkLead`, `thinkStep`, `rowExit`. No literal timings in components.
- **Copy follows `ted-voice`:** no em or en dashes in UI or seed copy, sentence case, Oxford comma, and short plain replies.
- **Opacity and transform only.** Enter from scale ≥ 0.97, ease-out only, exits faster than enters.
- **Keyboard paths never wait.** Arrow keys in lists and filtering in ⌘K are instant; glides snap on keyboard moves.
- **Reduced motion = final frame.** `useReveal` returns everything immediately. The global CSS rule kills animations and transitions. `.shimmer-text` and `.cell-sweep` have static fallbacks. `useFlip` no-ops.
- **AI status goes through `aria-live`.** Streams set `aria-busy` and announce once when done, and timers are `aria-hidden`.

## Conventions

- Icon-only buttons use `IconButton` (its required `label` becomes the `aria-label` and the tooltip).
- Row checkboxes use `onClick={row.getToggleSelectedHandler()}` so shift-click range selection works.
- Form controls: give `Field` the control's `id` as `htmlFor`. Controls with hint or error text set `aria-describedby="{id}-hint"`, and controls in an error state set `aria-invalid`.
- One `default` (near-black) button per view. Use `secondary` for the rest. Cards in lists never use `default`.
- AI marking is indigo (`text-ai`, `bg-ai-soft`, `border-ai-border`) and always paired with the sparkle icon or the word "AI". Status and confidence are never color alone.
- Anything that animates must be fine with the global reduced-motion rule (it kills all animation and transition). Programmatic scrolling checks `prefers-reduced-motion` for `behavior`.
- Status changes the user didn't directly cause (AI results, toasts) go through `aria-live`.
