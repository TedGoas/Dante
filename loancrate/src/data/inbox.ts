/*
 * Notifications inbox seed (Direction 6, "Combined inbox"). Self-contained:
 * its own cast of loans, separate from loans.ts. Copy follows the wireframes
 * on the Claude Design canvas. "Now" is Tuesday, Dec 1 2026, 8:30 AM; the
 * user is Dana, a processor whose corner is the Processing stage.
 */

export const INBOX_USER = { first: 'Dana', initials: 'DR', role: 'Processor', corner: 'Processing' }
export const BRIEF_AT = 'Tuesday, Dec 1, 7:00 AM'
export const AWAY_SINCE = 'yesterday 5:00 PM'

export type InboxLoan = {
  id: string
  borrower: string
  short: string
  number: string
  program: string
  stage: string
  closing: string
  /** My-stage conditions: cleared before overnight, overnight gain, total. */
  myDone: number
  myTotal: number
  overnight: number
  lo: string
}

export const inboxLoans: InboxLoan[] = [
  { id: 'okafor', borrower: 'Adaeze Okafor', short: 'Okafor', number: 'LN-1156', program: 'Conventional purchase', stage: 'Processing', closing: 'Dec 5', myDone: 19, myTotal: 24, overnight: 2, lo: 'Tess Moreno' },
  { id: 'castillo', borrower: 'Rafael Castillo', short: 'Castillo', number: 'LN-1172', program: 'VA purchase', stage: 'Processing', closing: 'Dec 3', myDone: 23, myTotal: 25, overnight: 2, lo: 'Tess Moreno' },
  { id: 'nguyen', borrower: 'Linh Nguyen', short: 'Nguyen', number: 'LN-1187', program: 'Conventional purchase', stage: 'Processing', closing: 'Dec 12', myDone: 14, myTotal: 22, overnight: 3, lo: 'Marcus Lee' },
  { id: 'haddad', borrower: 'Sami Haddad', short: 'Haddad', number: 'LN-1198', program: 'Jumbo purchase', stage: 'Processing', closing: 'Dec 15', myDone: 11, myTotal: 20, overnight: 2, lo: 'Marcus Lee' },
  { id: 'patel', borrower: 'Priya Patel', short: 'Patel', number: 'LN-1203', program: 'Conventional purchase', stage: 'Processing', closing: 'Dec 18', myDone: 9, myTotal: 16, overnight: 0, lo: 'Marcus Lee' },
  { id: 'brennan', borrower: 'Kevin Brennan', short: 'Brennan', number: 'LN-1221', program: 'Condo purchase', stage: 'Processing', closing: 'Dec 20', myDone: 6, myTotal: 18, overnight: 0, lo: 'Tess Moreno' },
  { id: 'whitfield', borrower: 'Jo Whitfield', short: 'Whitfield', number: 'LN-1240', program: 'FHA purchase', stage: 'Processing', closing: 'Jan 8', myDone: 2, myTotal: 14, overnight: 0, lo: 'Tess Moreno' },
]

export const getInboxLoan = (id: string) => inboxLoans.find((l) => l.id === id)

export type Folder = 'closer' | 'fine' | 'waiting' | 'fyi' | 'away' | 'done'

export const folderMeta: Record<Folder, { label: string; subtitle: string }> = {
  closer: { label: 'Needs a closer look', subtitle: 'Below your confidence bar, “always ask” categories, or not from the agent' },
  fine: { label: 'Probably fine', subtitle: 'Agent is confident. One look, one click.' },
  waiting: { label: 'Waiting on others', subtitle: 'The agent is chasing these. You only step in if they stall.' },
  fyi: { label: 'FYI', subtitle: 'Nothing to do. Good to know.' },
  away: { label: 'While you were away', subtitle: `Since ${AWAY_SINCE} · everything the agent did on its own` },
  done: { label: 'Done', subtitle: 'Handled today. Undo from the toast or reopen here.' },
}

export type Tier = 'today' | 'week' | 'later' | 'none'
export const tierLabel: Record<Tier, string> = { today: 'Due today', week: 'This week', later: 'Later', none: 'No deadline' }
export type Urgency = { label: string; tier: Tier; tone: 'now' | 'soon' | 'later' }

export type ItemKind =
  | 'ai-action'
  | 'ai-question'
  | 'ai-plan'
  | 'rate-lock'
  | 'sla'
  | 'tolerance'
  | 'mention'
  | 'borrower'
  | 'employer'
  | 'title'
  | 'blocked'
  | 'fyi'

export type Fact = { label: string; value: string; strong?: boolean }
export type EvidenceDoc = { label: string; value: string }

export type Detail =
  | {
      type: 'income'
      why: string
      analysis: string
      table: Fact[]
      evidence: EvidenceDoc[]
      operations: string[]
      preparedBy: string
    }
  | { type: 'question'; prompt: string; facts: Fact[]; options: { id: string; label: string; detail: string }[]; lean?: string; preparedBy: string }
  | { type: 'plan'; intro: string; steps: { id: string; label: string; detail?: string }[]; preparedBy: string }
  | { type: 'alert'; body: string; facts: Fact[]; actions: { id: string; label: string; primary?: boolean; outcome: string; goTo?: string }[] }
  | { type: 'mention'; author: string; authorRole: string; quote: string; context: string; draft: string }
  | { type: 'quick'; agentWill: string; evidence: EvidenceDoc[] }
  | {
      type: 'waiting'
      party: string
      why: string
      outreach: { channel: 'email' | 'text' | 'call'; label: string; at: string; status: string }[]
      chain: { label: string; owner: string; status: 'waiting' | 'blocked' | 'next' }[]
      suggestion?: { text: string; confidence: number; itemId: string }
    }
  | { type: 'fyi'; body: string }

export type InboxItem = {
  id: string
  folder: Folder
  kind: ItemKind
  loanId: string
  title: string
  summary: string
  at: string
  urgency?: Urgency
  /** Agent items only, 0–1. */
  confidence?: number
  routedBy?: { category: string; bar: number }
  /** My-stage conditions this clears when approved. */
  clears?: number
  detail: Detail
  /** Waiting on others: short status for one-line rows. */
  status?: string
  /** Set when it lands in Done. */
  outcome?: string
}

export const kindMeta: Record<ItemKind, { label: string; agent: boolean }> = {
  'ai-action': { label: 'AI · Action', agent: true },
  'ai-question': { label: 'AI · Question', agent: true },
  'ai-plan': { label: 'AI · Plan', agent: true },
  'rate-lock': { label: 'Rate lock', agent: false },
  sla: { label: 'SLA', agent: false },
  tolerance: { label: 'Tolerance', agent: false },
  mention: { label: 'Mention', agent: false },
  borrower: { label: 'Borrower', agent: false },
  employer: { label: 'Employer', agent: false },
  title: { label: 'Title co.', agent: false },
  blocked: { label: 'Blocked', agent: false },
  fyi: { label: 'FYI', agent: false },
}

export const seedItems: InboxItem[] = [
  // ── Needs a closer look ────────────────────────────────────────────────
  {
    id: 'ratelock-okafor',
    folder: 'closer',
    kind: 'rate-lock',
    loanId: 'okafor',
    title: 'Rate lock expires Dec 4, closing is Dec 5',
    summary: '3-day extension at 0.125 pts ($437). Needs LO sign-off.',
    at: '8:02 AM',
    urgency: { label: 'Lock exp. 3d', tier: 'today', tone: 'now' },
    detail: {
      type: 'alert',
      body: 'The lock runs out one day before closing. A 3-day extension covers closing with a day of slack. Extensions over 0.1 pts need the loan officer’s sign-off.',
      facts: [
        { label: 'Lock expires', value: 'Thu, Dec 4' },
        { label: 'Closing', value: 'Fri, Dec 5' },
        { label: 'Extension', value: '3 days · 0.125 pts' },
        { label: 'Cost', value: '$437.00', strong: true },
        { label: 'Loan officer', value: 'Tess Moreno' },
      ],
      actions: [
        { id: 'signoff', label: 'Request LO sign-off', primary: true, outcome: 'Sent to Tess Moreno for sign-off' },
        { id: 'move', label: 'Ask closer to move up closing', outcome: 'Asked closing to move to Dec 4' },
      ],
    },
  },
  {
    id: 'income-nguyen',
    folder: 'closer',
    kind: 'ai-action',
    loanId: 'nguyen',
    title: 'Update qualifying income to $142,500',
    summary: 'Base $118,000 + 2-yr bonus avg $24,500 · DTI 43.8% → 42.1%',
    at: '7:48 AM',
    urgency: { label: 'UW submit 5 PM', tier: 'today', tone: 'now' },
    confidence: 0.92,
    routedBy: { category: 'Income & assets', bar: 1 },
    clears: 1,
    detail: {
      type: 'income',
      why: 'Income changes always need a human decision under your trust settings (Income & assets → Always review).',
      analysis:
        'The application states $136,800. Verified documents support $142,500: base salary of $118,000 (WVOE, matches YTD paystub) plus a 2-year average bonus of $24,500. Bonus is stable to increasing ($22,000 → $27,000), so averaging is appropriate.',
      table: [
        { label: 'Base salary · WVOE, paystub YTD annualized', value: '$118,000' },
        { label: 'Bonus 2024 · WVOE', value: '$22,000' },
        { label: 'Bonus 2025 · WVOE', value: '$27,000' },
        { label: 'Bonus, 2-year average', value: '$24,500' },
        { label: 'Qualifying income · $11,875/mo · +$5,700 vs. current', value: '$142,500', strong: true },
      ],
      evidence: [
        { label: 'Paystub 11/15/26', value: 'YTD $108,166' },
        { label: 'WVOE · The Work Number', value: 'Base $118,000' },
        { label: 'W-2 2025', value: '$141,600' },
        { label: 'W-2 2024', value: '$133,900' },
        { label: '1003', value: 'Stated $136,800' },
      ],
      operations: [
        'Set B1 base income → $9,833.33/mo (was $11,400.00 stated total)',
        'Add B1 bonus income → $2,041.67/mo',
        'Recalculate DTI → 42.1% (from 43.8%)',
        'Clear condition PTD-04 “Verify borrower income”',
        'Attach income worksheet to the UW file',
      ],
      preparedBy: 'Income agent · 7:48 AM · read 5 docs',
    },
  },
  {
    id: 'sla-patel',
    folder: 'closer',
    kind: 'sla',
    loanId: 'patel',
    title: 'UW submission SLA: 6 hours left',
    summary: '2 processing conditions still open (employment, HOI dec page)',
    at: '7:30 AM',
    urgency: { label: 'SLA 6h', tier: 'today', tone: 'now' },
    detail: {
      type: 'alert',
      body: 'Underwriting submission is due at 2:30 PM. Two of your conditions are still open. Employment is waiting on your answer to the agent’s question; the HOI dec page is with the borrower.',
      facts: [
        { label: 'Submission due', value: 'Today, 2:30 PM', strong: true },
        { label: 'Employment history', value: 'Waiting on you' },
        { label: 'HOI declarations page', value: 'Borrower opened email 8:05 AM' },
      ],
      actions: [
        { id: 'question', label: 'Answer the employment question', primary: true, outcome: '', goTo: 'question-patel' },
        { id: 'extend', label: 'Ask UW for a 1-day extension', outcome: 'Asked underwriting for a 1-day extension' },
      ],
    },
  },
  {
    id: 'tolerance-castillo',
    folder: 'closer',
    kind: 'tolerance',
    loanId: 'castillo',
    title: '10% tolerance exceeded by $62.40',
    summary: 'Title fees up vs. LE. Cure must be on the CD before Dec 3 closing.',
    at: 'Yesterday',
    urgency: { label: 'Closes Dec 3', tier: 'today', tone: 'now' },
    detail: {
      type: 'alert',
      body: 'Title fees in the 10% tolerance bucket came in above the Loan Estimate. The lender owes a $62.40 cure, and it has to be on the Closing Disclosure. The agent asked Liberty Title for updated fees in case they drop.',
      facts: [
        { label: '10% bucket on LE', value: '$1,840.00' },
        { label: 'Allowed (+10%)', value: '$2,024.00' },
        { label: 'Current fees', value: '$2,086.40' },
        { label: 'Cure owed', value: '$62.40', strong: true },
      ],
      actions: [
        { id: 'cure', label: 'Add $62.40 cure to the CD', primary: true, outcome: 'Cure of $62.40 added to the CD' },
        { id: 'wait', label: 'Wait for the title fee update', outcome: '', goTo: 'title-castillo' },
      ],
    },
  },
  {
    id: 'question-patel',
    folder: 'closer',
    kind: 'ai-question',
    loanId: 'patel',
    title: 'Treat Acme → Brightline as a job change or two concurrent jobs?',
    summary: 'VOE dates overlap 11 days (Mar 3 to 14, 2025)',
    at: '7:31 AM',
    urgency: { label: 'Blocks SLA', tier: 'week', tone: 'soon' },
    confidence: 0.61,
    routedBy: { category: 'Income & assets', bar: 1 },
    clears: 1,
    detail: {
      type: 'question',
      prompt: 'Two VOEs overlap by 11 days. How should employment history be read?',
      facts: [
        { label: 'Acme Logistics · VOE', value: 'Jun 2019 to Mar 14, 2025' },
        { label: 'Brightline Health · VOE', value: 'Mar 3, 2025 to now' },
        { label: 'Overlap', value: '11 days', strong: true },
        { label: 'Gap in 24 months', value: 'None' },
      ],
      options: [
        { id: 'change', label: 'Job change', detail: 'Use Brightline income only. Overlap was notice period. Clears “Verify employment history”.' },
        { id: 'concurrent', label: 'Two concurrent jobs', detail: 'Count both for 11 days. Needs a second-job LOX from the borrower.' },
      ],
      lean: 'The agent leans job change: Acme’s final paystub is a payout, not regular hours.',
      preparedBy: 'Income agent · 7:31 AM · read 4 docs',
    },
  },
  {
    id: 'plan-haddad',
    folder: 'closer',
    kind: 'ai-plan',
    loanId: 'haddad',
    title: 'Clear 8 pre-underwriting conditions',
    summary: 'Email borrower for 5 docs · order pest inspection · mark 1 blocked',
    at: '6:40 AM',
    urgency: { label: 'Closes Dec 15', tier: 'week', tone: 'soon' },
    confidence: 0.88,
    routedBy: { category: 'Conditions', bar: 0.97 },
    clears: 1,
    detail: {
      type: 'plan',
      intro: 'Eight of your conditions can move today. One clears from a document already on file; the rest need outreach or an order.',
      steps: [
        { id: 'clear', label: 'Clear “Fully executed purchase contract”', detail: 'Signed addendum on file since last night' },
        { id: 'email', label: 'Email borrower for 5 documents', detail: 'Oct and Nov statements, 2025 1099-INT, gift letter, and LOX for the Nov 8 deposit' },
        { id: 'pest', label: 'Order pest inspection', detail: 'Bay Area Pest · ETA Dec 3' },
        { id: 'block', label: 'Mark “HOA certification” blocked', detail: 'Single-family, no HOA. Ask UW to waive.' },
      ],
      preparedBy: 'Conditions agent · 6:40 AM',
    },
  },
  {
    id: 'mention-patel',
    folder: 'closer',
    kind: 'mention',
    loanId: 'patel',
    title: 'Marcus Lee: “@Dana can we still close by 12/18? Borrower is asking.”',
    summary: 'Comment on loan · reply expected',
    at: 'Yesterday',
    detail: {
      type: 'mention',
      author: 'Marcus Lee',
      authorRole: 'Loan officer',
      quote: '@Dana can we still close by 12/18? Borrower is asking.',
      context: 'Patel is 9 of 16 on your conditions. UW submission is due today; standard UW turn time is 3 days.',
      draft: 'Yes, if we submit to UW today. I’m waiting on the HOI dec page and one employment answer. I’ll confirm by 3 PM.',
    },
  },

  // ── Probably fine ──────────────────────────────────────────────────────
  {
    id: 'bank-okafor',
    folder: 'fine',
    kind: 'ai-action',
    loanId: 'okafor',
    title: 'Reject bank statement: pages 3 and 4 missing',
    summary: 'Chase ••4410 Oct statement shows “Page 2 of 4”. Agent re-requests by text.',
    at: '6:55 AM',
    urgency: { label: 'Closes Dec 5', tier: 'week', tone: 'soon' },
    confidence: 0.97,
    routedBy: { category: 'Document review', bar: 0.9 },
    detail: {
      type: 'quick',
      agentWill: 'Mark the upload incomplete, text Adaeze for pages 3 and 4, and remind her in 24 hours.',
      evidence: [
        { label: 'Chase ••4410 · Oct statement', value: 'Footer: “Page 2 of 4”' },
        { label: 'Pages received', value: '1 and 2' },
      ],
    },
  },
  {
    id: 'itp-whitfield',
    folder: 'fine',
    kind: 'ai-action',
    loanId: 'whitfield',
    title: 'Send intent-to-proceed reminder to borrower',
    summary: 'LE issued Nov 24, no ITP yet. LE expires Dec 4.',
    at: '6:30 AM',
    urgency: { label: 'LE exp. Dec 4', tier: 'week', tone: 'soon' },
    confidence: 0.96,
    routedBy: { category: 'Borrower outreach', bar: 0.85 },
    detail: {
      type: 'quick',
      agentWill: 'Email Jo an intent-to-proceed reminder before the LE expires Dec 4.',
      evidence: [
        { label: 'Loan Estimate', value: 'Issued Nov 24' },
        { label: 'Intent to proceed', value: 'Not received' },
      ],
    },
  },
  {
    id: 'listing-brennan',
    folder: 'fine',
    kind: 'ai-action',
    loanId: 'brennan',
    title: 'Ask listing agent for HOA contact',
    summary: 'Borrower silent 3 days (2 emails, 1 text). HOA questionnaire is blocked.',
    at: '6:20 AM',
    urgency: { label: 'Closes Dec 20', tier: 'later', tone: 'later' },
    confidence: 0.95,
    routedBy: { category: 'Borrower outreach', bar: 0.85 },
    detail: {
      type: 'quick',
      agentWill: 'Email listing agent R. Diaz (Coldwell) for the HOA name, manager and phone.',
      evidence: [
        { label: 'Borrower outreach', value: '2 emails, 1 text · none opened' },
        { label: 'Purchase contract', value: 'Listing agent R. Diaz' },
      ],
    },
  },

  // ── Waiting on others ──────────────────────────────────────────────────
  {
    id: 'hoa-brennan',
    status: 'Not opened · call 3 PM',
    folder: 'waiting',
    kind: 'borrower',
    loanId: 'brennan',
    title: 'HOA name, manager & phone',
    summary: '2 emails and 1 text, none opened · Call at 3 PM',
    at: 'Nov 27',
    urgency: { label: 'Closes Dec 20', tier: 'later', tone: 'later' },
    detail: {
      type: 'waiting',
      party: 'Borrower · Kevin Brennan',
      why: 'Needed to order the HOA questionnaire for this condo. The borrower hasn’t opened anything in 4 days.',
      outreach: [
        { channel: 'email', label: 'Email', at: 'Nov 27, 9:10 AM', status: 'Not opened' },
        { channel: 'text', label: 'Text', at: 'Nov 29, 10:00 AM', status: 'Delivered' },
        { channel: 'email', label: 'Email reminder', at: 'Nov 30, 9:00 AM', status: 'Not opened' },
        { channel: 'call', label: 'Phone call', at: 'Today, 3:00 PM', status: 'Scheduled' },
      ],
      chain: [
        { label: 'HOA contact', owner: 'Borrower', status: 'waiting' },
        { label: 'HOA questionnaire', owner: 'HOA', status: 'blocked' },
        { label: 'Condo project approval', owner: 'UW', status: 'next' },
      ],
      suggestion: { text: 'Ask the listing agent for the HOA contact instead. It’s already in your Low risk queue.', confidence: 0.95, itemId: 'listing-brennan' },
    },
  },
  {
    id: 'hoi-patel',
    status: 'Email opened 8:05 AM',
    folder: 'waiting',
    kind: 'borrower',
    loanId: 'patel',
    title: 'Homeowners insurance declarations page',
    summary: 'Email opened 8:05 AM · Reminder 1 PM',
    at: 'Yesterday',
    urgency: { label: 'Blocks SLA 6h', tier: 'today', tone: 'now' },
    detail: {
      type: 'waiting',
      party: 'Borrower · Priya Patel',
      why: 'The last open document for today’s UW submission.',
      outreach: [
        { channel: 'email', label: 'Email', at: 'Yesterday, 4:10 PM', status: 'Opened 8:05 AM' },
        { channel: 'text', label: 'Text reminder', at: 'Today, 1:00 PM', status: 'Scheduled' },
      ],
      chain: [
        { label: 'HOI dec page', owner: 'Borrower', status: 'waiting' },
        { label: 'UW submission', owner: 'You', status: 'next' },
      ],
    },
  },
  {
    id: 'questionnaire-brennan',
    status: 'Blocked by HOA contact',
    folder: 'waiting',
    kind: 'blocked',
    loanId: 'brennan',
    title: 'HOA questionnaire',
    summary: 'Can’t send until borrower provides HOA contact',
    at: 'Nov 27',
    urgency: { label: 'Closes Dec 20', tier: 'later', tone: 'later' },
    detail: {
      type: 'waiting',
      party: 'HOA · unknown',
      why: 'The agent will send the questionnaire as soon as it has a contact.',
      outreach: [],
      chain: [
        { label: 'HOA contact', owner: 'Borrower', status: 'waiting' },
        { label: 'HOA questionnaire', owner: 'HOA', status: 'blocked' },
        { label: 'Condo project approval', owner: 'UW', status: 'next' },
      ],
      suggestion: { text: 'Ask the listing agent for the HOA contact instead. It’s already in your Low risk queue.', confidence: 0.95, itemId: 'listing-brennan' },
    },
  },
  {
    id: 'vvoe-nguyen',
    status: 'Voicemail · retry 2 PM',
    folder: 'waiting',
    kind: 'employer',
    loanId: 'nguyen',
    title: 'Verbal VOE: Meridian Health HR',
    summary: 'Call 1: voicemail 8:15 AM · Retry 2 PM',
    at: '8:15 AM',
    urgency: { label: 'UW submit 5 PM', tier: 'today', tone: 'now' },
    detail: {
      type: 'waiting',
      party: 'Employer · Meridian Health HR',
      why: 'Verbal verification of employment is required within 10 business days of closing.',
      outreach: [
        { channel: 'call', label: 'Phone call', at: 'Today, 8:15 AM', status: 'Voicemail' },
        { channel: 'call', label: 'Phone call', at: 'Today, 2:00 PM', status: 'Scheduled' },
      ],
      chain: [
        { label: 'Verbal VOE', owner: 'Employer', status: 'waiting' },
        { label: 'UW submission', owner: 'You', status: 'next' },
      ],
    },
  },
  {
    id: 'title-castillo',
    status: 'No reply yet',
    folder: 'waiting',
    kind: 'title',
    loanId: 'castillo',
    title: 'Updated title fees for tolerance cure',
    summary: 'Requested from Liberty Title 7:40 AM · No reply yet',
    at: '7:40 AM',
    urgency: { label: 'Closes Dec 3', tier: 'today', tone: 'now' },
    detail: {
      type: 'waiting',
      party: 'Title company · Liberty Title',
      why: 'If fees drop $62.40 or more, no cure is needed.',
      outreach: [{ channel: 'email', label: 'Email', at: 'Today, 7:40 AM', status: 'No reply yet' }],
      chain: [
        { label: 'Updated title fees', owner: 'Title co.', status: 'waiting' },
        { label: 'Closing Disclosure', owner: 'You', status: 'next' },
      ],
    },
  },

  // ── FYI ────────────────────────────────────────────────────────────────
  { id: 'fyi-appraisal', folder: 'fyi', kind: 'fyi', loanId: 'haddad', title: 'Appraisal in at $1.265M (above contract)', summary: 'Contract price $1.24M. No LTV change.', at: '7:12 AM', detail: { type: 'fyi', body: 'Value came in $25,000 above contract. LTV stays on the contract price.' } },
  { id: 'fyi-ctc', folder: 'fyi', kind: 'fyi', loanId: 'castillo', title: 'Moved to Clear to close', summary: 'Underwriting signed off at 6:02 PM', at: 'Yesterday', detail: { type: 'fyi', body: 'Underwriting cleared the last PTD condition. The tolerance cure is the only open item before the CD.' } },
  { id: 'fyi-assigned', folder: 'fyi', kind: 'fyi', loanId: 'whitfield', title: 'You were assigned this loan', summary: 'Reassigned from J. Ortiz', at: 'Yesterday', detail: { type: 'fyi', body: 'J. Ortiz is out until Dec 14. Their open tasks moved to you.' } },
  { id: 'fyi-uploads', folder: 'fyi', kind: 'fyi', loanId: 'brennan', title: 'Borrower uploaded 6 documents', summary: '4 classified, 2 in progress', at: '5:48 AM', detail: { type: 'fyi', body: 'The agent is reading the last 2. Nothing needs you yet.' } },
  { id: 'fyi-credit', folder: 'fyi', kind: 'fyi', loanId: 'patel', title: 'Credit refresh: no change', summary: 'Mid score 742, no new inquiries', at: '5:30 AM', detail: { type: 'fyi', body: 'Soft refresh before UW submission. Nothing new.' } },
]

/** What the agent did on its own overnight. Undo reopens the conditions. */
export type AwayEntry = { id: string; group: 'cleared' | 'sent' | 'reviewed' | 'called'; loanId: string; text: string; count: number; undoable?: boolean; /** Few words for one-line summaries. */ short?: string }

export const awayGroups: Record<AwayEntry['group'], string> = {
  cleared: 'Cleared {n} conditions',
  sent: 'Sent {n} requests',
  reviewed: 'Reviewed {n} documents',
  called: 'Made {n} call',
}

export const awayLog: AwayEntry[] = [
  { id: 'a1', group: 'cleared', loanId: 'nguyen', text: 'W-2 2024, W-2 2025, paystub 11/15', count: 3, undoable: true },
  { id: 'a2', group: 'cleared', loanId: 'castillo', text: 'VA certificate of eligibility, pest clearance', count: 2, undoable: true },
  { id: 'a3', group: 'cleared', loanId: 'okafor', text: 'Gift letter, donor bank statement', count: 2, undoable: true },
  { id: 'a4', group: 'cleared', loanId: 'haddad', text: 'Purchase contract addendum, EMD receipt', count: 2, undoable: true },
  { id: 'a5', group: 'sent', loanId: 'brennan', text: 'HOA contact: email and text to borrower', short: 'HOA contact', count: 1 },
  { id: 'a6', group: 'sent', loanId: 'patel', text: 'HOI dec page: email to borrower', short: 'HOI dec page', count: 1 },
  { id: 'a7', group: 'sent', loanId: 'castillo', text: 'Title fee update: email to Liberty Title', short: 'title fees', count: 1 },
  { id: 'a8', group: 'sent', loanId: 'haddad', text: '5 docs: email to borrower (part of a plan that needs your OK)', short: '5 docs', count: 1 },
  { id: 'a9', group: 'reviewed', loanId: 'brennan', text: '6 new uploads: 4 classified, 2 in progress', count: 6 },
  { id: 'a10', group: 'reviewed', loanId: 'okafor', text: 'Oct Chase statement: incomplete (now in Low risk)', count: 17 },
  { id: 'a11', group: 'called', loanId: 'nguyen', text: 'Meridian Health HR: voicemail, trying again at 2 PM', count: 1 },
]

export const trustBars = [
  { category: 'Document review', bar: '90%' },
  { category: 'Borrower outreach', bar: '85%' },
  { category: 'Conditions', bar: '97%' },
  { category: 'Income & assets', bar: 'Always review' },
  { category: 'Compliance', bar: 'Always review' },
]
