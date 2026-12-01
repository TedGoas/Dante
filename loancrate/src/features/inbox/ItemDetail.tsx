import {
  ArrowRightIcon,
  CheckIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  FileTextIcon,
  Loader2Icon,
  MailIcon,
  MessageSquareTextIcon,
  PhoneIcon,
  RotateCcwIcon,
  SparklesIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'

import { ConfidenceIndicator } from '@/components/ai/ConfidenceIndicator'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Kbd } from '@/components/ui/kbd'
import { SegmentedControl } from '@/components/ui/segmented'
import { AiWorking, Progress } from '@/components/ui/progress'
import { Radio } from '@/components/ui/radio'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import { getInboxLoan, kindMeta, type Detail, type Fact, type InboxItem } from '@/data/inbox'
import { MOTION, prefersReducedMotion, useReveal } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Eyebrow, KindTag, LoanProgress, Roll, UrgencyChip } from './parts'
import { ConfidenceBar } from './QueueRows'
import { CopilotPresentContext, useSteering } from './steering'
import { useInbox } from './store'

/*
 * Right pane for one item: loan strip, then a body per detail type. Each body
 * registers its approve / reject handlers so the page's A and R shortcuts do
 * the same thing as the buttons.
 */

export type DetailHandlers = { approve?: () => void; reject?: () => void; edit?: () => void }
export const DetailKeysContext = React.createContext<React.MutableRefObject<DetailHandlers> | null>(null)
/** Provided by the review drawer: Skip (J) appears in every action row. */
export const DrawerNavContext = React.createContext<{ skip?: () => void }>({})

function useDetailKeys(handlers: DetailHandlers) {
  const ref = React.useContext(DetailKeysContext)
  React.useEffect(() => {
    if (!ref) return
    ref.current = handlers
    return () => {
      ref.current = {}
    }
  })
}

export function ItemDetail({ item, onSelect }: { item: InboxItem; onSelect: (id: string | null) => void }) {
  const [projecting, setProjecting] = React.useState(true)
  const loan = getInboxLoan(item.loanId)
  const steering = useSteering(item)
  return (
    <div key={item.id} className="flex animate-fade-in flex-col gap-5">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <KindTag kind={item.kind} />
          <span>
            <span className="font-medium text-gray-900">{loan?.borrower}</span> · {loan?.number}
          </span>
          <span>
            · {loan?.program} · {loan?.stage}
          </span>
        </div>
        <h2 className="text-2xl">
          <Roll value={steering.version?.title ?? item.title} />
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {item.urgency && item.folder !== 'done' && <UrgencyChip urgency={item.urgency} />}
          {loan && item.urgency?.label !== `Closes ${loan.closing}` && <Badge variant="outline">Closes {loan.closing}</Badge>}
          {item.confidence !== undefined && item.detail.type !== 'income' && <ConfidenceBar value={item.confidence} />}
          <MyConditions item={item} projected={projecting && item.folder !== 'done' ? item.clears ?? 0 : 0} />
        </div>
        {item.folder === 'done' && item.outcome && <DoneBanner item={item} />}
        {item.folder !== 'done' && steering.versions.length > 1 && <VersionBar item={item} />}
        {steering.regenerating && (
          <div role="status" className="flex animate-fade-in flex-col gap-1.5 rounded-xl border border-ai-border bg-ai-soft/40 px-3.5 py-2.5">
            <AiWorking elapsed>Rebuilding from your request…</AiWorking>
            <Progress tone="ai" label="Regenerating" className="h-1" />
          </div>
        )}
      </header>
      {item.folder !== 'done' && <Body item={item} onSelect={onSelect} onProjecting={setProjecting} />}
    </div>
  )
}

/** Switch between the agent's original and versions regenerated from the copilot. */
function VersionBar({ item }: { item: InboxItem }) {
  const steering = useSteering(item)
  const v = steering.version
  return (
    <div className="flex animate-fade-in flex-col gap-2">
      <SegmentedControl
        label="Version"
        value={String(steering.active)}
        onChange={(value) => steering.setActive(Number(value))}
        options={steering.versions.map((ver, i) => ({ value: String(i), label: `v${i + 1} · ${ver.label}` }))}
        className="self-start"
      />
      {v && steering.active > 0 && (
        <div key={steering.active} className={cn('flex animate-pop-in items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[13px]', v.warning ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-ai-border bg-ai-soft/50 text-gray-800')}>
          {v.warning ? <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700" /> : <SparklesIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-ai" />}
          <p className="flex-1">
            <b className="font-medium">{v.warning ?? 'Rebuilt from your request'}</b>
            {v.request && <span className="block text-gray-600">“{v.request}”{v.note ? ` · ${v.note}` : ''}</span>}
          </p>
          <Button size="xs" variant="ghost" onClick={() => steering.setActive(0)}>
            Back to original
          </Button>
        </div>
      )}
    </div>
  )
}

function DoneBanner({ item }: { item: InboxItem }) {
  const inbox = useInbox()
  return (
    <div className="flex animate-pop-in items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800" role="status">
      <CircleCheckIcon aria-hidden className="size-4 shrink-0 animate-check-pop" />
      <span className="flex-1">{item.outcome}</span>
      <Button size="xs" variant="outline" onClick={() => inbox.reopen(item.id)}>
        <RotateCcwIcon />
        Reopen
      </Button>
    </div>
  )
}

/** "My conditions 14 of 22 → 15 if you approve", with the projected bar. */
function MyConditions({ item, projected }: { item: InboxItem; projected: number }) {
  const inbox = useInbox()
  const loan = getInboxLoan(item.loanId)
  if (!loan) return null
  const done = inbox.myDone(loan.id)
  return (
    <span className="ml-auto flex items-center gap-2 text-xs text-gray-500">
      <span aria-live="polite" className="tabular-nums">
        My conditions <b className="font-medium text-gray-900"><Roll value={`${done} of ${loan.myTotal}`} /></b>
        {projected > 0 && <span className="text-ai"> → {done + projected} if you approve</span>}
      </span>
      <LoanProgress done={done} total={loan.myTotal} overnight={inbox.overnightFor(loan.id)} projected={projected} label={`${loan.short}: my conditions`} className="w-24" />
    </span>
  )
}

function Body({ item, onSelect, onProjecting }: { item: InboxItem; onSelect: (id: string | null) => void; onProjecting: (on: boolean) => void }) {
  const d = item.detail
  // Remount steerable bodies when the active version changes, so ticks and edits reset.
  const steeringKey = `v${useSteering(item).active}`
  switch (d.type) {
    case 'income':
      return <IncomeBody key={steeringKey} item={item} d={d} onProjecting={onProjecting} />
    case 'question':
      return <QuestionBody item={item} d={d} />
    case 'plan':
      return <PlanBody key={steeringKey} item={item} d={d} />
    case 'alert':
      return <AlertBody item={item} d={d} onSelect={onSelect} />
    case 'mention':
      return <MentionBody item={item} d={d} />
    case 'quick':
      return <QuickBody item={item} d={d} />
    case 'waiting':
      return <WaitingBody item={item} d={d} onSelect={onSelect} />
    case 'fyi':
      return <FyiBody item={item} d={d} />
  }
}

type Of<T extends Detail['type']> = Extract<Detail, { type: T }>

/* ── Shared building blocks ─────────────────────────────────────────────── */

function FactTable({ facts, caption }: { facts: Fact[]; caption?: string }) {
  return (
    <table className="w-full text-[13px]">
      {caption && <caption className="sr-only">{caption}</caption>}
      <tbody>
        {facts.map((f) => (
          <tr key={f.label} className={cn('border-b border-gray-100 last:border-0', f.strong && 'border-t border-t-gray-300')}>
            <th scope="row" className={cn('py-2 pr-4 text-left font-normal', f.strong ? 'font-medium text-gray-900' : 'text-gray-600')}>
              {f.label}
            </th>
            <td className={cn('py-2 text-right tabular-nums', f.strong ? 'font-semibold text-gray-900' : 'text-gray-900')}>{f.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Block({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-2', className)}>
      <Eyebrow>{title}</Eyebrow>
      {children}
    </section>
  )
}

function ActionBar({ children, note }: { children: React.ReactNode; note?: React.ReactNode }) {
  const { skip } = React.useContext(DrawerNavContext)
  return (
    <div className="flex flex-col gap-3 border-t border-gray-100 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {skip && (
          <Button variant="ghost" onClick={skip}>
            Skip <Kbd aria-hidden>J</Kbd>
          </Button>
        )}
      </div>
      {note}
    </div>
  )
}

/** Free-text note to the agent, under the action row. */
function AgentNote({ preparedBy }: { preparedBy?: string }) {
  const copilot = React.useContext(CopilotPresentContext)
  const { toast } = useToast()
  const [note, setNote] = React.useState('')
  const id = React.useId()
  if (copilot) return preparedBy ? <p className="text-xs text-gray-500">Prepared by {preparedBy}</p> : null
  return (
    <form
      className="flex flex-wrap items-center gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!note.trim()) return
        toast({ tone: 'info', title: 'Note sent to the agent', body: note.trim() })
        setNote('')
      }}
    >
      <label htmlFor={id} className="sr-only">
        Ask the agent or leave a note
      </label>
      <Input id={id} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ask the agent or leave a note, like “drop the 2024 bonus”" className="h-8 min-w-60 flex-1 text-[13px]" />
      {preparedBy && <span className="text-xs text-gray-500">Prepared by {preparedBy}</span>}
    </form>
  )
}

function KeyHint({ k }: { k: string }) {
  return (
    <Kbd aria-hidden className="ml-1 border-white/20 bg-white/10 text-white shadow-none">
      {k}
    </Kbd>
  )
}

function useReject(item: InboxItem) {
  const [open, setOpen] = React.useState(false)
  const inbox = useInbox()
  const dialog = open ? (
    <RejectDialog
      title={item.title}
      onClose={() => setOpen(false)}
      onSubmit={(reason) => {
        setOpen(false)
        inbox.resolve([item.id], `Rejected: ${reason}`, `Rejected: ${item.title}`)
      }}
    />
  ) : null
  return { openReject: () => setOpen(true), rejectDialog: dialog }
}

function RejectDialog({ title, onClose, onSubmit }: { title: string; onClose: () => void; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = React.useState('')
  const [error, setError] = React.useState<string>()
  const formId = React.useId()
  const fieldId = React.useId()
  return (
    <Dialog
      open
      onClose={onClose}
      title="Reject the agent’s suggestion"
      description={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="destructive">
            Reject
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault()
          if (!reason.trim()) return setError('Add a reason so the agent can learn from it.')
          onSubmit(reason.trim())
        }}
        className="flex flex-col gap-1.5"
      >
        <label htmlFor={fieldId} className="text-sm font-medium text-gray-900">
          Reason
        </label>
        <Textarea
          id={fieldId}
          autoFocus
          value={reason}
          aria-invalid={!!error}
          aria-describedby={error ? `${fieldId}-err` : undefined}
          onChange={(e) => {
            setReason(e.target.value)
            setError(undefined)
          }}
          placeholder="Like: the employer letter says the bonus isn’t guaranteed"
        />
        {error && (
          <p id={`${fieldId}-err`} className="text-xs text-red-600">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  )
}

/* ── Agent action with evidence (D6a) ───────────────────────────────────── */

function IncomeBody({ item, d, onProjecting }: { item: InboxItem; d: Of<'income'>; onProjecting: (on: boolean) => void }) {
  const inbox = useInbox()
  const { toast } = useToast()
  const { openReject, rejectDialog } = useReject(item)
  const steering = useSteering(item)
  const version = steering.version
  const base = steering.base
  const table = version?.table ?? d.table
  const operations = version?.operations ?? d.operations
  const baseOps = base?.operations ?? d.operations
  const removedOps = baseOps.filter((o) => !operations.includes(o))
  const versioned = steering.active > 0

  const [ops, setOps] = React.useState<number[]>(() => operations.map((_, i) => i))
  const [editing, setEditing] = React.useState(false)
  const qualifying = table.find((f) => f.label.startsWith('Qualifying')) ?? table[table.length - 1]
  const [value, setValue] = React.useState(qualifying.value)
  const editRef = React.useRef<HTMLInputElement>(null)
  const [running, setRunning] = React.useState(false)
  const chosen = operations.filter((_, i) => ops.includes(i))
  const { count, done } = useReveal(chosen.length, { stepMs: 420, running })
  const modified = value.trim() !== qualifying.value
  const versionName = versioned && version ? `v${steering.active + 1} (${version.label})` : ''

  React.useEffect(() => {
    if (running && done) {
      const t = window.setTimeout(
        () =>
          inbox.resolve(
            [item.id],
            [versionName && `Approved ${versionName}`, modified && `qualifying income ${value.trim()}`, `agent ran ${chosen.length} operations`].filter(Boolean).join(' · ') ||
              `Approved · agent ran ${chosen.length} operations`,
            `Approved${versionName ? ` ${versionName}` : ''}: ${version?.title ?? item.title}`
          ),
        prefersReducedMotion() ? 0 : MOTION.approveHold
      )
      return () => window.clearTimeout(t)
    }
  }, [running, done])

  const approve = () => {
    if (running || chosen.length === 0) return
    onProjecting(false)
    setEditing(false)
    setRunning(true)
  }
  const edit = () => {
    setEditing(true)
    requestAnimationFrame(() => editRef.current?.select())
  }
  useDetailKeys(running ? {} : { approve, reject: openReject, edit })

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-ai-border bg-ai-soft/50 px-4 py-3">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-1.5 w-24 overflow-hidden rounded-full bg-white ring-1 ring-ai-border">
            <span className="block h-full bg-indigo-500" style={{ width: `${Math.round((item.confidence ?? 0) * 100)}%` }} />
          </span>
          <span className="text-[13px] font-medium text-ai tabular-nums">{Math.round((item.confidence ?? 0) * 100)}% confidence</span>
        </span>
        <p className="min-w-60 flex-1 text-[13px] text-gray-800">
          <b className="font-medium">Why it’s waiting for you:</b> {d.why}
        </p>
        <button type="button" className="cursor-pointer text-xs text-ai underline underline-offset-2" onClick={() => toast({ tone: 'info', title: 'Trust settings', body: 'Not built in this prototype.' })}>
          Adjust trust
        </button>
      </div>

      {!versioned && (
        <Block title="Agent analysis">
          <p className="text-sm leading-6 text-gray-800">{d.analysis}</p>
        </Block>
      )}

      <table className={cn('w-full text-[13px]', steering.regenerating && 'regenerating')}>
        <caption className="sr-only">Qualifying income calculation</caption>
        <tbody>
          {table.map((f, rowIndex) => {
            const [label] = f.label.split(' · ')
            const source = f.label.slice(label.length + 3)
            const isQualifying = f === qualifying
            const was = base?.table?.find((b) => b.label === f.label)?.value
            const changed = versioned && was !== undefined && was !== f.value
            return (
              <tr key={f.label} className={cn('border-b border-gray-100', f.strong && 'border-t border-t-gray-300')}>
                <th scope="row" className="py-2 pr-4 text-left font-normal">
                  <span className={cn(f.strong ? 'font-medium text-gray-900' : 'text-gray-800')}>{label}</span>
                  {source && <span className="text-xs text-gray-500"> · {source}</span>}
                </th>
                <td
                  className={cn('py-2 pl-2 text-right tabular-nums', f.strong ? 'font-semibold text-gray-900' : 'text-gray-900', changed && 'cell-sweep')}
                  style={changed ? ({ '--delay': `${rowIndex * 60}ms` } as React.CSSProperties) : undefined}
                >
                  {isQualifying && editing ? (
                    <Input ref={editRef} aria-label="Qualifying income" value={value} onChange={(e) => setValue(e.target.value)} className="ml-auto h-8 w-44 text-right" />
                  ) : (
                    <span>
                      {(changed || (isQualifying && modified)) && (
                        <span className="mr-2 text-xs font-normal text-gray-400 line-through">
                          <span className="sr-only">was </span>
                          {isQualifying && modified ? f.value : was}
                        </span>
                      )}
                      {isQualifying && modified ? value : <Roll value={f.value} />}
                      {changed && <span className="sr-only"> (changed)</span>}
                    </span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <Block title={`Evidence · ${d.evidence.length} documents`}>
        <ul className="flex flex-wrap gap-1.5">
          {d.evidence.map((e) => (
            <li key={e.label}>
              <button
                type="button"
                onClick={() => toast({ tone: 'info', title: e.label, body: 'Opens the document at the source value.' })}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs text-gray-700 hover:border-gray-300"
              >
                <FileTextIcon aria-hidden className="size-3.5 text-gray-400" />
                {e.label}
                <b className="font-medium text-gray-900">{e.value}</b>
              </button>
            </li>
          ))}
        </ul>
      </Block>

      <Block title={running ? `Running ${chosen.length} operations` : `If you approve, the agent will run ${chosen.length} operations`}>
        <ol className={cn('flex flex-col rounded-xl border border-border bg-white', steering.regenerating && 'regenerating')}>
          {operations.map((op, i) => {
            const on = ops.includes(i)
            const runIndex = chosen.indexOf(op)
            const state = !running ? 'idle' : !on ? 'skipped' : runIndex < count ? 'done' : runIndex === count ? 'running' : 'queued'
            const id = `${item.id}-op-${i}`
            const isNew = versioned && !baseOps.includes(op)
            return (
              <li
                key={op}
                style={isNew ? ({ '--i': i } as React.CSSProperties) : undefined}
                className={cn('flex items-center gap-3 border-b border-gray-100 px-3.5 py-2.5 text-[13px] last:border-0', isNew && 'stagger-in bg-ai-soft/40')}
              >
                <span className="grid size-4 shrink-0 place-items-center">
                  {state === 'idle' || state === 'skipped' ? (
                    <Checkbox id={id} checked={on} disabled={running} onCheckedChange={(v) => setOps((list) => (v === true ? [...list, i].sort() : list.filter((x) => x !== i)))} />
                  ) : state === 'done' ? (
                    <CircleCheckIcon aria-label="Done" className="size-4 text-emerald-600" />
                  ) : state === 'running' ? (
                    <Loader2Icon aria-label="Running" className="size-4 animate-spin text-ai" />
                  ) : (
                    <CircleDashedIcon aria-label="Queued" className="size-4 text-gray-300" />
                  )}
                </span>
                <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-gray-100 text-[11px] font-medium text-gray-600">
                  {i + 1}
                </span>
                <label htmlFor={id} className={cn('flex-1', on ? 'text-gray-800' : 'text-gray-400 line-through', state === 'queued' && 'text-gray-400')}>
                  {op}
                </label>
                {isNew && <Badge variant="indigo">Changed</Badge>}
              </li>
            )
          })}
          {versioned &&
            removedOps.map((op) => (
              <li key={`removed-${op}`} className="flex items-center gap-3 border-b border-gray-100 px-3.5 py-2.5 text-[13px] last:border-0">
                <span className="size-4 shrink-0" />
                <span className="size-5 shrink-0" />
                <span className="flex-1 text-gray-400 line-through">{op}</span>
                <Badge variant="outline">Removed</Badge>
              </li>
            ))}
        </ol>
      </Block>

      <ActionBar note={<AgentNote preparedBy={d.preparedBy} />}>
        {running ? (
          <AiWorking elapsed>{done ? 'Done. Moving on…' : `Running ${Math.min(count + 1, chosen.length)} of ${chosen.length}…`}</AiWorking>
        ) : (
          <>
            <Button onClick={approve} disabled={chosen.length === 0}>
              <CheckIcon />
              Approve{versioned ? ` v${steering.active + 1}` : ''} & run {chosen.length}
              <KeyHint k="A" />
            </Button>
            <Button variant="secondary" onClick={openReject}>
              <XIcon />
              Reject <Kbd aria-hidden>R</Kbd>
            </Button>
            <Button variant="secondary" onClick={editing ? () => setEditing(false) : edit}>
              {editing ? 'Done editing' : 'Edit values'} <Kbd aria-hidden>E</Kbd>
            </Button>
          </>
        )}
      </ActionBar>
      {rejectDialog}
    </>
  )
}

/* ── Agent question ─────────────────────────────────────────────────────── */

function QuestionBody({ item, d }: { item: InboxItem; d: Of<'question'> }) {
  const inbox = useInbox()
  const { openReject, rejectDialog } = useReject(item)
  const [choice, setChoice] = React.useState<string>()
  const [error, setError] = React.useState(false)
  const name = React.useId()
  const groupRef = React.useRef<HTMLFieldSetElement>(null)

  const approve = () => {
    const option = d.options.find((o) => o.id === choice)
    if (!option) {
      setError(true)
      groupRef.current?.querySelector<HTMLInputElement>('input')?.focus()
      return
    }
    inbox.resolve([item.id], `Answered: ${option.label}`, `Answered: ${option.label}`)
  }
  useDetailKeys({ approve, reject: openReject })

  return (
    <>
      <p className="max-w-2xl text-sm leading-6 text-gray-800">{d.prompt}</p>
      <div className="rounded-xl border border-border bg-white px-3.5 py-1">
        <FactTable facts={d.facts} caption="Employment dates" />
      </div>
      <fieldset ref={groupRef} className="flex flex-col gap-2" aria-describedby={error ? `${name}-err` : undefined}>
        <legend className="mb-2 text-sm font-medium text-gray-900">Your call</legend>
        {d.options.map((o) => (
          <label
            key={o.id}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-xl border bg-white px-3.5 py-3 transition-colors hover:border-gray-300',
              choice === o.id ? 'border-gray-900 ring-1 ring-gray-900' : 'border-border'
            )}
          >
            <Radio
              name={name}
              value={o.id}
              checked={choice === o.id}
              onChange={() => {
                setChoice(o.id)
                setError(false)
              }}
              className="mt-0.5"
            />
            <span>
              <span className="block text-sm font-medium text-gray-900">{o.label}</span>
              <span className="block text-[13px] text-gray-600">{o.detail}</span>
            </span>
          </label>
        ))}
        {error && (
          <p id={`${name}-err`} className="text-xs text-red-600">
            Pick one to answer.
          </p>
        )}
      </fieldset>
      {d.lean && (
        <p className="flex items-start gap-2 text-[13px] text-gray-600">
          <SparklesIcon aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ai" />
          {d.lean} You decide.
        </p>
      )}
      <ActionBar note={<AgentNote preparedBy={d.preparedBy} />}>
        <Button onClick={approve}>
          <CheckIcon />
          Answer
          <KeyHint k="A" />
        </Button>
        <Button variant="secondary" onClick={openReject}>
          Needs more info
        </Button>
      </ActionBar>
      {rejectDialog}
    </>
  )
}

/* ── Agent plan ─────────────────────────────────────────────────────────── */

function PlanBody({ item, d }: { item: InboxItem; d: Of<'plan'> }) {
  const inbox = useInbox()
  const { openReject, rejectDialog } = useReject(item)
  const steering = useSteering(item)
  const versioned = steering.active > 0
  const steps = steering.version?.steps ?? d.steps
  const baseSteps = steering.base?.steps ?? d.steps
  const removed = baseSteps.filter((b) => !steps.some((s) => s.id === b.id))
  const [on, setOn] = React.useState<string[]>(steps.map((s) => s.id))
  const versionName = versioned && steering.version ? ` v${steering.active + 1} (${steering.version.label})` : ''
  const approve = () => {
    if (on.length === 0) return
    inbox.resolve([item.id], `Approved${versionName} · ${on.length} of ${steps.length} steps`, `Plan approved${versionName}: ${on.length} steps`)
  }
  useDetailKeys({ approve, reject: openReject })
  return (
    <>
      <p className="max-w-2xl text-sm leading-6 text-gray-800">{d.intro}</p>
      <Block title="Plan">
        <ul className={cn('rounded-xl border border-border bg-white', steering.regenerating && 'regenerating')}>
          {steps.map((s) => {
            const id = `${item.id}-${s.id}`
            const was = baseSteps.find((b) => b.id === s.id)
            const changed = versioned && (!was || was.label !== s.label || was.detail !== s.detail)
            return (
              <li key={s.id} className={cn('flex items-start gap-3 border-b border-gray-100 px-3.5 py-3 last:border-0', changed && 'animate-fade-up bg-ai-soft/40')}>
                <Checkbox
                  id={id}
                  checked={on.includes(s.id)}
                  onCheckedChange={(v) => setOn((list) => (v === true ? [...list, s.id] : list.filter((x) => x !== s.id)))}
                  className="mt-0.5"
                />
                <label htmlFor={id} className="flex-1 cursor-pointer">
                  <span className="block text-sm text-gray-900">{s.label}</span>
                  {s.detail && <span className="block text-[13px] text-gray-500">{s.detail}</span>}
                  {changed && was && <span className="block text-xs text-gray-400 line-through">Was: {was.label}</span>}
                </label>
                {changed && <Badge variant="indigo">{was ? 'Changed' : 'New'}</Badge>}
              </li>
            )
          })}
          {versioned &&
            removed.map((s) => (
              <li key={`removed-${s.id}`} className="flex items-start gap-3 border-b border-gray-100 px-3.5 py-3 last:border-0">
                <span className="size-4 shrink-0" />
                <span className="flex-1 text-sm text-gray-400 line-through">{s.label}</span>
                <Badge variant="outline">Removed</Badge>
              </li>
            ))}
        </ul>
      </Block>
      <ActionBar note={<AgentNote preparedBy={d.preparedBy} />}>
        <Button onClick={approve} disabled={on.length === 0}>
          <CheckIcon />
          Approve{versioned ? ` v${steering.active + 1}` : ''} {on.length === steps.length ? 'plan' : `${on.length} steps`}
          <KeyHint k="A" />
        </Button>
        <Button variant="secondary" onClick={openReject}>
          Reject <Kbd aria-hidden>R</Kbd>
        </Button>
      </ActionBar>
      {rejectDialog}
    </>
  )
}

/* ── System alerts: rate lock, SLA, tolerance ───────────────────────────── */

function AlertBody({ item, d, onSelect }: { item: InboxItem; d: Of<'alert'>; onSelect: (id: string | null) => void }) {
  const inbox = useInbox()
  const run = (a: Of<'alert'>['actions'][number]) => {
    if (a.goTo) return onSelect(a.goTo)
    inbox.resolve([item.id], a.outcome, a.outcome)
  }
  const primary = d.actions.find((a) => a.primary)
  useDetailKeys({ approve: primary ? () => run(primary) : undefined })
  return (
    <>
      <p className="max-w-2xl text-sm leading-6 text-gray-800">{d.body}</p>
      <div className="max-w-xl rounded-xl border border-border bg-white px-3.5 py-1">
        <FactTable facts={d.facts} />
      </div>
      <ActionBar>
        {d.actions.map((a) => (
          <Button key={a.id} variant={a.primary ? 'default' : 'secondary'} onClick={() => run(a)}>
            {a.label}
            {a.goTo && <ArrowRightIcon />}
            {a.primary && <KeyHint k="A" />}
          </Button>
        ))}
      </ActionBar>
    </>
  )
}

/* ── Mention ────────────────────────────────────────────────────────────── */

function MentionBody({ item, d }: { item: InboxItem; d: Of<'mention'> }) {
  const inbox = useInbox()
  const [reply, setReply] = React.useState(d.draft)
  const fieldId = React.useId()
  const send = () => {
    if (!reply.trim()) return
    inbox.resolve([item.id], `Replied to ${d.author}`, `Reply sent to ${d.author}`)
  }
  useDetailKeys({ approve: send })
  return (
    <>
      <figure className="rounded-xl border border-border bg-white p-4">
        <blockquote className="text-[15px] text-gray-900">“{d.quote}”</blockquote>
        <figcaption className="mt-2 text-xs text-gray-500">
          {d.author} · {d.authorRole} · {item.at}
        </figcaption>
      </figure>
      <p className="text-[13px] text-gray-600">{d.context}</p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId} className="flex items-center gap-2 text-sm font-medium text-gray-900">
          Reply
          <Badge variant="indigo">
            <SparklesIcon aria-hidden />
            Agent draft
          </Badge>
        </label>
        <Textarea id={fieldId} value={reply} onChange={(e) => setReply(e.target.value)} />
      </div>
      <ActionBar>
        <Button onClick={send} disabled={!reply.trim()}>
          Send reply
          <KeyHint k="A" />
        </Button>
      </ActionBar>
    </>
  )
}

/* ── Low risk, single ──────────────────────────────────────────────── */

function QuickBody({ item, d }: { item: InboxItem; d: Of<'quick'> }) {
  const inbox = useInbox()
  const { openReject, rejectDialog } = useReject(item)
  const approve = () => inbox.resolve([item.id], `Approved · ${d.agentWill}`, `Approved: ${item.title}`)
  useDetailKeys({ approve, reject: openReject })
  return (
    <>
      <p className="text-sm text-gray-800">
        <span className="text-gray-500">Agent will:</span> {d.agentWill}
      </p>
      <div className="max-w-xl rounded-xl border border-border bg-white px-3.5 py-1">
        <FactTable facts={d.evidence.map((e) => ({ label: e.label, value: e.value }))} caption="Evidence" />
      </div>
      {item.routedBy && (
        <p className="text-xs text-gray-500">
          Routed to Low risk by {item.routedBy.category} · your bar {Math.round(item.routedBy.bar * 100)}%
        </p>
      )}
      <ActionBar>
        <Button onClick={approve}>
          <CheckIcon />
          Approve
          <KeyHint k="A" />
        </Button>
        <Button variant="secondary" onClick={openReject}>
          Reject <Kbd aria-hidden>R</Kbd>
        </Button>
        {item.folder === 'fine' && (
          <Button variant="ghost" onClick={() => inbox.move(item.id, 'closer', 'Moved to Needs your judgment')}>
            Needs my judgment
          </Button>
        )}
      </ActionBar>
      {rejectDialog}
    </>
  )
}

/* ── Waiting on others (D6c) ────────────────────────────────────────────── */

const channelIcon = { email: MailIcon, text: MessageSquareTextIcon, call: PhoneIcon }

function WaitingBody({ item, d, onSelect }: { item: InboxItem; d: Of<'waiting'>; onSelect: (id: string | null) => void }) {
  const inbox = useInbox()
  const linked = d.suggestion ? inbox.get(d.suggestion.itemId) : undefined
  const suggestionDone = linked?.folder === 'done'
  const approveSuggestion = () => {
    if (!linked || suggestionDone) return
    inbox.resolve([linked.id], `Approved from Waiting on others · ${linked.title}`, `Approved: ${linked.title}`)
  }
  useDetailKeys({ approve: d.suggestion && !suggestionDone ? approveSuggestion : undefined })

  const chain = d.chain.map((c, i) => (i === 0 && suggestionDone && c.owner === 'Borrower' ? { ...c, owner: 'Listing agent', status: 'waiting' as const } : c))

  return (
    <>
      <p className="text-[13px] text-gray-500">{d.party}</p>
      <p className="max-w-2xl text-sm leading-6 text-gray-800">{d.why}</p>

      {d.outreach.length > 0 && (
        <Block title="Outreach so far">
          <ol className="relative flex flex-col gap-3 pl-1">
            {d.outreach.map((o, i) => {
              const Icon = channelIcon[o.channel]
              const scheduled = o.status === 'Scheduled'
              return (
                <li key={i} className="relative flex items-start gap-3">
                  {i < d.outreach.length - 1 && <span aria-hidden className="absolute top-7 left-3.5 h-[calc(100%-12px)] w-px bg-gray-200" />}
                  <span className={cn('grid size-7 shrink-0 place-items-center rounded-full border', scheduled ? 'border-dashed border-gray-300 bg-white text-gray-500' : 'border-border bg-gray-50 text-gray-700')}>
                    <Icon aria-hidden className="size-3.5" />
                  </span>
                  <span className="flex flex-1 flex-wrap items-baseline gap-x-2 pt-1 text-[13px]">
                    <span className="font-medium text-gray-900">{o.label}</span>
                    <span className="text-gray-500">{o.at}</span>
                    <span className="ml-auto text-xs text-gray-500">{scheduled ? 'Agent will do this' : o.status}</span>
                  </span>
                </li>
              )
            })}
          </ol>
        </Block>
      )}

      <Block title="What this is blocking">
        <ol className="flex flex-wrap items-center gap-2" aria-label="Dependency chain">
          {chain.map((c, i) => (
            <li key={c.label} className="flex items-center gap-2">
              <span
                className={cn(
                  'flex flex-col rounded-xl border px-3 py-2',
                  c.status === 'waiting' ? 'border-amber-300 bg-amber-50' : c.status === 'blocked' ? 'border-dashed border-gray-300 bg-white' : 'border-border bg-gray-50'
                )}
              >
                <span className="text-[13px] font-medium text-gray-900">{c.label}</span>
                <span className="text-xs text-gray-500">
                  {c.owner} · {c.status === 'waiting' ? 'Waiting' : c.status === 'blocked' ? 'Blocked' : 'Next'}
                </span>
              </span>
              {i < chain.length - 1 && <ArrowRightIcon aria-hidden className="size-4 text-gray-400" />}
            </li>
          ))}
        </ol>
      </Block>

      {d.suggestion && (
        <div className={cn('flex flex-col gap-2 rounded-xl border p-4', suggestionDone ? 'border-emerald-200 bg-emerald-50' : 'border-ai-border bg-ai-soft/50')}>
          <div className="flex items-center gap-2">
            {suggestionDone ? <CircleCheckIcon aria-hidden className="size-4 text-emerald-700" /> : <SparklesIcon aria-hidden className="size-4 text-ai" />}
            <span className={cn('text-[13px] font-medium', suggestionDone ? 'text-emerald-800' : 'text-ai')}>{suggestionDone ? 'Suggestion approved' : 'Agent suggests'}</span>
            {!suggestionDone && <ConfidenceIndicator value={d.suggestion.confidence} className="ml-auto" />}
          </div>
          <p className="text-sm text-gray-800">
            {suggestionDone ? 'The agent emailed the listing agent for the HOA contact. This chain moves when they reply.' : d.suggestion.text}
          </p>
          {!suggestionDone && (
            <div className="flex gap-2">
              <Button size="sm" onClick={approveSuggestion}>
                <CheckIcon />
                Approve suggestion
                <KeyHint k="A" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onSelect(d.suggestion!.itemId)}>
                Open it
                <ArrowRightIcon />
              </Button>
            </div>
          )}
        </div>
      )}

      <ActionBar>
        <Button variant="secondary" onClick={() => inbox.resolve([item.id], 'You’re handling it', 'Taken over from the agent')}>
          I’ll handle it
        </Button>
        <Button variant="ghost" onClick={() => inbox.resolve([item.id], 'Stopped chasing', 'Agent stopped chasing')}>
          <XIcon />
          Stop chasing
        </Button>
      </ActionBar>
    </>
  )
}

/* ── FYI ────────────────────────────────────────────────────────────────── */

function FyiBody({ item, d }: { item: InboxItem; d: Of<'fyi'> }) {
  const inbox = useInbox()
  const done = () => inbox.resolve([item.id], 'Read', 'Marked as read')
  useDetailKeys({ approve: done })
  return (
    <>
      <p className="max-w-2xl text-sm leading-6 text-gray-800">{d.body}</p>
      <ActionBar>
        <Button variant="secondary" onClick={done}>
          <CheckIcon />
          Mark read
        </Button>
      </ActionBar>
    </>
  )
}

export { kindMeta }
