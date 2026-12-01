import type { Fact, InboxItem } from './inbox'

/*
 * Scripted copilot for the review page. No model call: each message is
 * matched against an item's intents in order. An intent either answers a
 * question or regenerates the item as a new version. Versions are built
 * from the original, so every regeneration is one clear step from what the
 * agent first prepared.
 *
 * To add a scenario: add an intent with a `match` regex, `thinking` steps,
 * a `reply`, and (to regenerate) a `version` built with the helpers below.
 */

export type PlanStep = { id: string; label: string; detail?: string }

export type ArtifactVersion = {
  /** Short name for the version switcher, e.g. "Rate 6.25%". */
  label: string
  /** The user's words that produced it. */
  request?: string
  /** Regenerated item title, if it changes. */
  title?: string
  table?: Fact[]
  operations?: string[]
  steps?: PlanStep[]
  note?: string
  /** The agent disagrees with this version. */
  warning?: string
}

export type Intent = {
  match: RegExp
  thinking: string[]
  reply: string
  /** Evidence the reply leans on, shown as chips. */
  cites?: string[]
  version?: ArtifactVersion
}

export type CopilotScript = {
  agent: string
  greeting: string
  suggestions: string[]
  base?: ArtifactVersion
  intents: Intent[]
}

/* ── Income: Linh Nguyen, LN-1187 ──────────────────────────────────────────
 * Monthly obligations today: housing $3,327 (P&I $2,707 at 6.875% on
 * $412,000 + $620 taxes and insurance) + other debts $1,673 = $5,000.
 */

type IncomeInputs = {
  bonusAvg: string
  qualifying: string
  monthly: string
  housing?: string
  otherDebts?: string
  dti: string
}

function incomeTable(i: IncomeInputs): Fact[] {
  return [
    { label: 'Base salary · WVOE, paystub YTD annualized', value: '$118,000' },
    { label: 'Bonus 2024 · WVOE', value: '$22,000' },
    { label: 'Bonus 2025 · WVOE', value: '$27,000' },
    { label: 'Bonus used', value: i.bonusAvg },
    { label: 'Qualifying income · per month', value: `${i.qualifying} · ${i.monthly}`, strong: true },
    { label: 'Housing payment · PITI', value: i.housing ?? '$3,327 at 6.875%' },
    { label: 'Other monthly debts · credit report', value: i.otherDebts ?? '$1,673' },
    { label: 'Debt-to-income', value: i.dti, strong: true },
  ]
}

const OPS = {
  base: 'Set B1 base income → $9,833.33/mo (was $11,400.00 stated total)',
  bonus: 'Add B1 bonus income → $2,041.67/mo',
  dti: 'Recalculate DTI → 42.1% (from 43.8%)',
  clear: 'Clear condition PTD-04 “Verify borrower income”',
  attach: 'Attach income worksheet to the UW file',
}

const incomeBase: ArtifactVersion = {
  label: 'Original',
  table: incomeTable({ bonusAvg: '$24,500 · 2-year average', qualifying: '$142,500', monthly: '$11,875', dti: '42.1%' }),
  operations: [OPS.base, OPS.bonus, OPS.dti, OPS.clear, OPS.attach],
}

const income: CopilotScript = {
  agent: 'Income agent',
  greeting: 'I built this from 5 documents. Ask me why, or steer it. I can change which income counts, hit a DTI, reprice at a rate, or cap the payment, and I’ll make a new version.',
  suggestions: ['What if the rate is 6.25%?', 'Keep the payment under $3,200', 'Get DTI under 41%', 'Use the lower bonus year', 'Base salary only', 'Why average the bonus?'],
  base: incomeBase,
  intents: [
    {
      match: /\brate\b|6\.25|reprice|buy ?down/i,
      thinking: ['Pricing $412,000 at 6.25%', 'Recalculating PITI', 'Recalculating DTI'],
      reply:
        'At 6.25%, principal and interest drops $170 to $2,537. DTI goes to 40.7%. Getting that rate costs about 1.75 points ($7,210), so Marcus needs to reprice. I added that step.',
      version: {
        label: 'Rate 6.25%',
        table: incomeTable({ bonusAvg: '$24,500 · 2-year average', qualifying: '$142,500', monthly: '$11,875', housing: '$3,157 at 6.25%', dti: '40.7%' }),
        operations: [OPS.base, OPS.bonus, 'Recalculate DTI → 40.7% (from 43.8%)', 'Request LO re-price at 6.25% (≈1.75 pts, $7,210)', OPS.clear, OPS.attach],
        note: 'Needs LO pricing. The borrower pays about $7,210 in points.',
      },
    },
    {
      match: /payment|\$\s?3,?\d{3}|piti|cap/i,
      thinking: ['Solving for the loan amount', 'Checking funds to close', 'Recalculating DTI'],
      reply:
        'For a $3,200 payment at 6.875%, the loan drops to $392,700. That’s $19,300 more down, and DTI lands at 41.0%. Assets on file show $76,890, so it looks doable. I added a condition to verify the funds.',
      cites: ['Oct statement · $76,890.05'],
      version: {
        label: 'Payment $3,200',
        table: incomeTable({ bonusAvg: '$24,500 · 2-year average', qualifying: '$142,500', monthly: '$11,875', housing: '$3,200 on $392,700', dti: '41.0%' }),
        operations: [OPS.base, OPS.bonus, 'Recalculate DTI → 41.0% (from 43.8%)', 'Ask LO to restructure loan amount to $392,700', 'Add condition: verify additional $19,300 funds to close', OPS.clear, OPS.attach],
        note: 'The loan amount changes, so the LE needs to be redisclosed.',
      },
    },
    {
      match: /dti|debt.to.income|under 4\d|below 4\d/i,
      thinking: ['Checking income the documents support', 'Looking for debts to pay off', 'Recalculating DTI'],
      reply:
        'The documents won’t support more than $142,500, so I looked at debts instead. Paying off the $8,900 auto loan drops DTI to 38.9%. I added a PTC condition for the payoff.',
      cites: ['Credit report · auto $375/mo'],
      version: {
        label: 'DTI 38.9%',
        table: incomeTable({ bonusAvg: '$24,500 · 2-year average', qualifying: '$142,500', monthly: '$11,875', otherDebts: '$1,298 after auto payoff', dti: '38.9%' }),
        operations: [OPS.base, OPS.bonus, 'Recalculate DTI → 38.9% (from 43.8%)', 'Add PTC condition: pay off auto loan ($8,900) at or before closing', OPS.clear, OPS.attach],
        note: 'The $8,900 payoff comes out of reserves.',
      },
    },
    {
      match: /lower|conservative|2024 bonus|one year|single year/i,
      thinking: ['Re-reading WVOE bonus history', 'Recalculating qualifying income'],
      reply: 'Using only the lower year ($22,000) gets you $140,000 and a DTI of 42.9%. It’s more cautious than averaging, and still well inside guidelines.',
      version: {
        label: 'Lower bonus year',
        title: 'Update qualifying income to $140,000',
        table: incomeTable({ bonusAvg: '$22,000 · lower year only', qualifying: '$140,000', monthly: '$11,667', dti: '42.9%' }),
        operations: [OPS.base, 'Add B1 bonus income → $1,833.33/mo', 'Recalculate DTI → 42.9% (from 43.8%)', OPS.clear, OPS.attach],
      },
    },
    {
      match: /base (salary )?only|drop (the )?bonus|exclude (the )?bonus|without (the )?bonus|no bonus/i,
      thinking: ['Removing bonus income', 'Recalculating DTI'],
      reply:
        'Base only is $118,000, which puts DTI at 50.8%. That’s over the 50% max, so underwriting would decline it. I don’t recommend it, but here it is to compare.',
      version: {
        label: 'Base only',
        title: 'Update qualifying income to $118,000',
        table: incomeTable({ bonusAvg: 'Excluded', qualifying: '$118,000', monthly: '$9,833', dti: '50.8%' }),
        operations: [OPS.base, 'Recalculate DTI → 50.8% (from 43.8%)', OPS.clear, OPS.attach],
        warning: 'DTI of 50.8% is over the 50% max. Underwriting would decline this version.',
      },
    },
    {
      match: /why|averag/i,
      thinking: ['Reading the bonus history'],
      reply:
        'The bonus has a 2-year history and it’s going up ($22,000, then $27,000), so averaging is standard. If it were going down, I’d use the lower, more recent year.',
      cites: ['WVOE · The Work Number'],
    },
    {
      match: /source|where|base salary|wvoe|paystub/i,
      thinking: ['Finding the source'],
      reply: 'The $118,000 base comes from the WVOE (The Work Number). The 11/15 paystub’s YTD of $108,166 works out to the same yearly number.',
      cites: ['WVOE · Base $118,000', 'Paystub 11/15/26 · YTD $108,166'],
    },
  ],
}

/* ── Plan: Sami Haddad, LN-1198 ─────────────────────────────────────────── */

const planSteps: PlanStep[] = [
  { id: 'clear', label: 'Clear “Fully executed purchase contract”', detail: 'Signed addendum on file since last night' },
  { id: 'email', label: 'Email borrower for 5 documents', detail: 'Oct and Nov statements, 2025 1099-INT, gift letter, and LOX for the Nov 8 deposit' },
  { id: 'pest', label: 'Order pest inspection', detail: 'Bay Area Pest · ETA Dec 3' },
  { id: 'block', label: 'Mark “HOA certification” blocked', detail: 'Single-family, no HOA. Ask UW to waive.' },
]

const plan: CopilotScript = {
  agent: 'Conditions agent',
  greeting: 'This plan moves 8 of your conditions. Ask about any step, or tell me how you’d do it and I’ll rework it.',
  suggestions: ['Call the borrower instead', 'Skip the pest inspection', 'Why mark HOA blocked?'],
  base: { label: 'Original', steps: planSteps },
  intents: [
    {
      match: /call|phone/i,
      thinking: ['Checking borrower contact preferences', 'Reworking outreach'],
      reply: 'Sami answers calls before 11 AM, so I’ll call at 10 and follow up with an email checklist and upload links. Same 5 documents.',
      version: {
        label: 'Call first',
        steps: planSteps.map((s) => (s.id === 'email' ? { ...s, label: 'Call borrower, then email a checklist for 5 documents', detail: 'Call today 10:00 AM; email follows with upload links' } : s)),
      },
    },
    {
      match: /pest/i,
      thinking: ['Reading the purchase contract', 'Checking investor requirements'],
      reply: 'The contract has no pest contingency and the investor doesn’t need one here, so it’s safe to drop. That leaves 7 conditions.',
      cites: ['Purchase contract · §12'],
      version: { label: 'No pest', steps: planSteps.filter((s) => s.id !== 'pest') },
    },
    {
      match: /hoa|block/i,
      thinking: ['Checking property type'],
      reply: 'It’s a single-family home with no HOA. The condition got added by default. Marking it blocked asks UW to waive it, so nobody chases a document that doesn’t exist.',
      cites: ['Appraisal · Single-family, no HOA'],
    },
  ],
}

/* ── Question: Priya Patel, LN-1203 ─────────────────────────────────────── */

const question: CopilotScript = {
  agent: 'Income agent',
  greeting: 'I’m only 61% sure on this one, so it’s yours. Ask what I’d pick, or what’s driving it.',
  suggestions: ['What would you pick?', 'What do guidelines say about overlap?', 'What happens to the SLA?'],
  intents: [
    {
      match: /pick|recommend|you think|would you/i,
      thinking: ['Re-reading both VOEs'],
      reply: 'Job change. Acme’s Mar 14 paystub is a PTO payout, not regular hours, so there was no real second income. It’s also the simpler file, with no second-job LOX.',
      cites: ['Acme paystub 3/14/25 · PTO payout'],
    },
    {
      match: /guideline|overlap|rule/i,
      thinking: ['Checking employment history rules'],
      reply: 'A short overlap when someone switches employers usually counts as a job change. Counting two jobs needs a history of working both at once, and this file doesn’t show that.',
    },
    {
      match: /sla|deadline|time/i,
      thinking: ['Checking the submission clock'],
      reply: 'Answering clears “Verify employment history.” Then only the HOI dec page stands between you and the 2:30 PM submission.',
    },
  ],
}

export const copilotScripts: Record<string, CopilotScript> = {
  'income-nguyen': income,
  'plan-haddad': plan,
  'question-patel': question,
}

/** Any item without its own script gets a general one. */
export function scriptFor(item: InboxItem): CopilotScript {
  return (
    copilotScripts[item.id] ?? {
      agent: 'Pipeline agent',
      greeting: 'Ask me anything about this item.',
      suggestions: ['Summarize this', 'What happens if I wait?'],
      intents: [
        { match: /summar|what is|explain/i, thinking: ['Reading the item'], reply: `${item.title}. ${item.summary}` },
        {
          match: /wait|later|deadline/i,
          thinking: ['Checking deadlines'],
          reply: item.urgency ? `The clock on this is “${item.urgency.label}”. Waiting past that puts the loan at risk.` : 'Nothing breaks if this waits a day.',
        },
      ],
    }
  )
}

export const fallbackReply = 'I can only do a few things in this prototype. Try a suggestion below.'
