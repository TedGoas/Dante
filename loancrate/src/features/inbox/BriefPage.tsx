import { CheckIcon, ChevronRightIcon, CornerDownLeftIcon, Loader2Icon, SparklesIcon } from 'lucide-react'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { inboxLoans, type InboxItem } from '@/data/inbox'
import { MOTION, prefersReducedMotion, useFlip } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { CompactRow, QueueRow } from './QueueRows'
import { inboxHref } from './route'
import { ReviewDrawer, type ReviewSession } from './ReviewDrawer'
import { OvernightPanel, TrustCard, WaitingPanel } from './SidePanels'
import { useInbox } from './store'

/*
 * Inbox as an agent briefing (Direction 3). One page, nothing behind
 * folders: the brief, the review queue batched by risk, other things that
 * need me, FYI, and on the right what the agent did and what it's chasing.
 * Opening any item slides in the review drawer for that section.
 */

export function BriefPage({ itemParam, demo }: { itemParam?: string; demo?: string }) {
  const inbox = useInbox()
  const { lowRisk, judgment, alsoYou, waiting, fyi } = inbox.sections
  const sessions = React.useRef(1)
  const [review, setReview] = React.useState<ReviewSession | null>(() => (itemParam && inbox.get(itemParam) ? { id: itemParam, session: 1, demo } : null))
  const open = (id: string) => setReview({ id, session: ++sessions.current })
  const close = () => {
    setReview(null)
    window.history.replaceState(null, '', inboxHref())
  }
  const startReview = () => {
    const first = judgment[0] ?? lowRisk[0] ?? alsoYou[0]
    if (first) open(first.id)
  }

  // Enter starts the review when focus isn't on a control.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || document.querySelector('dialog[open]')) return
      if ((e.target as HTMLElement).closest('input, textarea, button, a, select, summary, [role="menu"]')) return
      e.preventDefault()
      startReview()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const ticked = lowRisk.filter((i) => inbox.ticked(i.id))
  const needYou = lowRisk.length + judgment.length

  return (
    <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-8 px-6 py-8 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex min-w-0 flex-col gap-6">
        <h1 className="sr-only">Inbox</h1>

        <section id="queue" aria-labelledby="queue-title" tabIndex={-1} className="scroll-mt-20 overflow-hidden rounded-2xl border border-border bg-white outline-none">
          <header className="flex items-center gap-2 px-4 py-3.5">
            <h2 id="queue-title" className="text-base">
              Review queue
            </h2>
            <span className="inline-flex h-5 items-center gap-0.5 rounded-full bg-ai-soft px-1.5 text-[11px] font-medium text-ai tabular-nums">
              <SparklesIcon aria-hidden className="size-2.5" />
              {needYou}
              <span className="sr-only"> from the agent</span>
            </span>
            <span className="ml-auto text-xs text-gray-500">Batched by risk</span>
          </header>

          <QueueSection
            label={`Low risk · ${lowRisk.length}`}
            note="95% sure or more, in categories you allow"
            empty="Nothing low-risk waiting."
            action={
              lowRisk.length > 0 && (
                <ApproveButton
                  count={ticked.length}
                  label={ticked.length === lowRisk.length ? `Approve all ${lowRisk.length}` : `Approve ${ticked.length}`}
                  onApprove={() => inbox.resolve(ticked.map((i) => i.id), 'Approved in batch', `Approved ${ticked.length} ${ticked.length === 1 ? 'item' : 'items'}`)}
                />
              )
            }
            items={lowRisk}
            render={(item) => <QueueRow key={item.id} item={item} variant="low" ticked={inbox.ticked(item.id)} onTick={(on) => inbox.tick([item.id], on)} onOpen={() => open(item.id)} />}
          />
          <QueueSection
            label={`Needs your judgment · ${judgment.length}`}
            note="below threshold or “always ask” category"
            empty="No agent decisions waiting."
            action={
              judgment.length > 0 && (
                <Button size="sm" variant="secondary" onClick={startReview}>
                  Start review
                  <Kbd aria-hidden>
                    <CornerDownLeftIcon className="size-3" />
                  </Kbd>
                </Button>
              )
            }
            items={judgment}
            render={(item) => <QueueRow key={item.id} item={item} variant="judgment" onOpen={() => open(item.id)} />}
          />
        </section>

        <section id="also" aria-labelledby="also-title" className="overflow-hidden rounded-2xl border border-border bg-white">
          <header className="flex items-center gap-2 px-4 py-3.5">
            <h2 id="also-title" className="text-base">
              Also needs you
            </h2>
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gray-900 px-1.5 text-[11px] font-medium text-white tabular-nums">{alsoYou.length}</span>
            <span className="text-xs text-gray-500">not from the agent</span>
          </header>
          <FlipList items={alsoYou} empty="Nothing else needs you." className="border-t border-gray-100">
            {(item) => (
              <CompactRow
                key={item.id}
                item={item}
                onOpen={() => open(item.id)}
                action={
                  <Button size="xs" variant="outline" onClick={() => open(item.id)} aria-label={`Open: ${item.title}`}>
                    Open
                  </Button>
                }
              />
            )}
          </FlipList>
        </section>

        <details className="group overflow-hidden rounded-2xl border border-border bg-white">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-[13px] [&::-webkit-details-marker]:hidden">
            <span className="shrink-0 text-xs font-medium tracking-wide text-gray-500 uppercase">FYI · {fyi.length}</span>
            <span className="min-w-0 flex-1 truncate text-gray-700 group-open:invisible">
              {fyi.map((i) => `${i.title.replace(/^You were /, 'you were ')} (${inboxLoans.find((l) => l.id === i.loanId)?.short})`).join(' · ') || 'All read'}
            </span>
            <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-gray-400 transition-transform group-open:rotate-90" />
          </summary>
          <FlipList items={fyi} empty="All read." className="border-t border-gray-100">
            {(item) => (
              <CompactRow
                key={item.id}
                item={item}
                right={item.summary}
                action={
                  <Button size="xs" variant="ghost" onClick={() => inbox.resolve([item.id], 'Read', 'Marked as read')}>
                    Mark read
                  </Button>
                }
              />
            )}
          </FlipList>
        </details>
      </div>

      <ReviewDrawer review={review} onClose={close} onOpen={open} />

      <aside aria-label="Agent activity" className="flex flex-col gap-4 xl:sticky xl:top-[73px] xl:self-start">
        <OvernightPanel />
        <WaitingPanel items={waiting} onOpen={open} />
        <TrustCard />
      </aside>
    </div>
  )
}

function QueueSection({
  label,
  note,
  action,
  items,
  empty,
  render,
}: {
  label: string
  note: string
  action?: React.ReactNode
  items: InboxItem[]
  empty: string
  render: (item: InboxItem) => React.ReactNode
}) {
  return (
    <div className="border-t border-border">
      <div className="flex items-center gap-2 bg-gray-50 px-4 py-2">
        <h3 className="text-[11px] font-medium tracking-wide text-gray-600 uppercase">{label}</h3>
        <span className="truncate text-xs text-gray-500">{note}</span>
        <span className="ml-auto">{action}</span>
      </div>
      <FlipList items={items} empty={empty}>
        {render}
      </FlipList>
    </div>
  )
}

/** List whose rows slide into place when items leave. */
/**
 * Batch approve with a short "working" beat: spinner, then a check pops in,
 * then the rows leave. Under reduced motion it acts immediately.
 */
function ApproveButton({ count, label, onApprove }: { count: number; label: string; onApprove: () => void }) {
  const [phase, setPhase] = React.useState<'idle' | 'working' | 'done'>('idle')
  React.useEffect(() => {
    if (phase === 'working') {
      const t = window.setTimeout(() => setPhase('done'), MOTION.approveWork)
      return () => window.clearTimeout(t)
    }
    if (phase === 'done') {
      const t = window.setTimeout(() => {
        onApprove()
        setPhase('idle')
      }, MOTION.approveHold)
      return () => window.clearTimeout(t)
    }
  }, [phase])
  return (
    <Button
      size="sm"
      disabled={count === 0 || phase !== 'idle'}
      aria-live="polite"
      onClick={() => {
        if (prefersReducedMotion()) onApprove()
        else setPhase('working')
      }}
      className="min-w-32 disabled:opacity-100"
    >
      {phase === 'working' ? (
        <>
          <Loader2Icon className="animate-spin" aria-hidden />
          Approving {count}…
        </>
      ) : phase === 'done' ? (
        <>
          <CheckIcon className="animate-check-pop text-emerald-300" aria-hidden />
          Approved
        </>
      ) : (
        <>
          <CheckIcon aria-hidden />
          {label}
        </>
      )}
    </Button>
  )
}

/** List whose rows fade out to the side when they leave, then the rest slide up (FLIP). */
function FlipList({ items, empty, children, className }: { items: InboxItem[]; empty: string; children: (item: InboxItem) => React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLUListElement>(null)
  const [leaving, setLeaving] = React.useState<{ item: InboxItem; index: number }[]>([])
  const prev = React.useRef(items)
  React.useLayoutEffect(() => {
    const gone = prev.current.flatMap((p, index) => (items.some((i) => i.id === p.id) ? [] : [{ item: p, index }]))
    prev.current = items
    if (gone.length === 0 || prefersReducedMotion()) return
    setLeaving((list) => [...list, ...gone])
    const t = window.setTimeout(() => setLeaving((list) => list.filter((l) => !gone.some((g) => g.item.id === l.item.id))), MOTION.rowExit)
    return () => window.clearTimeout(t)
  }, [items])
  // Leaving rows stay where they were until their exit finishes.
  const rendered = [...items]
  for (const l of [...leaving].sort((a, b) => a.index - b.index)) rendered.splice(Math.min(l.index, rendered.length), 0, l.item)
  const isLeaving = (item: InboxItem) => leaving.some((l) => l.item.id === item.id)
  useFlip(ref, [items.map((i) => i.id).join(), leaving.length])
  if (rendered.length === 0) return <p className={cn('animate-fade-in px-4 py-3 text-[13px] text-gray-500', className)}>{empty}</p>
  return (
    <ul ref={ref} className={className}>
      {rendered.map((item) => {
        const node = children(item)
        if (!isLeaving(item) || !React.isValidElement<{ leaving?: boolean }>(node)) return node
        return React.cloneElement(node, { leaving: true })
      })}
    </ul>
  )
}
