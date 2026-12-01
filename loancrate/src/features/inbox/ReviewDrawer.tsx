import { ChevronLeftIcon, ChevronRightIcon, CircleCheckIcon, MessageSquareTextIcon } from 'lucide-react'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Kbd } from '@/components/ui/kbd'
import { Progress } from '@/components/ui/progress'
import { Select } from '@/components/ui/select'
import { getInboxLoan, type Folder } from '@/data/inbox'
import { MOTION, prefersReducedMotion } from '@/lib/motion'
import { useMediaQuery } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'
import { Copilot } from './Copilot'
import { DetailKeysContext, DrawerNavContext, ItemDetail, type DetailHandlers } from './ItemDetail'
import { inboxHref } from './route'
import { Roll } from './parts'
import { CopilotPresentContext } from './steering'
import { useInbox } from './store'

/*
 * Review drawer: queue | item | copilot in one wide drawer over the brief,
 * so there's no page change. Everything that needs the user is in the
 * queue column, grouped by section and snapshotted when the drawer opens so
 * decided items stay in place with a check. After a decision it pauses on
 * the result, then moves to the next open item.
 *
 *   ≥1240px  queue | item | copilot
 *   ≥1100px  queue | item  (copilot in a nested Sheet, C to open)
 *   smaller  item only (queue as a select)
 *
 * Keys: J/K move, A approve, R reject, E edit, C or / ask the copilot, Esc close.
 */

export type ReviewSession = { id: string; session: number; demo?: string }

export function ReviewDrawer({ review, onClose, onOpen }: { review: ReviewSession | null; onClose: () => void; onOpen: (id: string) => void }) {
  return (
    <Sheet open={!!review} onClose={onClose} title="Review queue" width="w-[min(1360px,calc(100vw-1.5rem))]" className="max-w-none! [&>div:nth-child(2)]:p-0">
      {review && <ReviewWorkspace key={review.session} itemParam={review.id} demo={review.demo} onClose={onClose} onOpen={onOpen} />}
    </Sheet>
  )
}

type Group = { title: string; ids: string[] }

function ReviewWorkspace({ itemParam, demo, onClose, onOpen }: { itemParam: string; demo?: string; onClose: () => void; onOpen: (id: string) => void }) {
  const inbox = useInbox()
  const wide = useMediaQuery('(min-width: 1240px)')
  const medium = useMediaQuery('(min-width: 1100px)')
  const keys = React.useRef<DetailHandlers>({})
  const itemRef = React.useRef<HTMLElement>(null)
  const copilotRef = React.useRef<HTMLTextAreaElement>(null)
  const [copilotOpen, setCopilotOpen] = React.useState(false)

  // Snapshot the queue on arrival.
  const [groups] = React.useState<Group[]>(() => {
    const s = inbox.sections
    const list: Group[] = [
      { title: 'Needs your judgment', ids: s.judgment.map((i) => i.id) },
      { title: 'Low risk', ids: s.lowRisk.map((i) => i.id) },
      { title: 'Also needs you', ids: s.alsoYou.map((i) => i.id) },
      { title: 'Waiting on others', ids: s.waiting.map((i) => i.id) },
    ]
    if (itemParam && !list.some((g) => g.ids.includes(itemParam)) && inbox.get(itemParam)) list.unshift({ title: 'Opened', ids: [itemParam] })
    return list.filter((g) => g.ids.length > 0)
  })
  const ids = React.useMemo(() => groups.flatMap((g) => g.ids), [groups])
  const [origin] = React.useState<Record<string, Folder>>(() => Object.fromEntries(ids.map((id) => [id, inbox.get(id)?.folder ?? 'closer'])))
  // Decided = resolved into Done. Moving an item between sections (e.g. to
  // Needs judgment) keeps it open in the queue.
  const decided = (id: string) => origin[id] !== 'done' && inbox.get(id)?.folder === 'done'

  const [currentId, setCurrentId] = React.useState<string | undefined>(() => (itemParam && ids.includes(itemParam) ? itemParam : ids.find((id) => !decided(id))))
  const index = currentId ? ids.indexOf(currentId) : -1
  const current = currentId ? inbox.get(currentId) : undefined
  const go = (i: number) => {
    const id = ids[Math.max(0, Math.min(ids.length - 1, i))]
    if (id) setCurrentId(id)
  }
  const nextOpen = (from: number) => {
    for (let n = 1; n <= ids.length; n++) {
      const j = (from + n) % ids.length
      if (!decided(ids[j])) return j
    }
    return -1
  }
  const remaining = ids.filter((id) => !decided(id)).length

  // URL, scroll and focus follow the current item.
  React.useEffect(() => {
    window.history.replaceState(null, '', inboxHref(currentId))
    itemRef.current?.scrollTo({ top: 0 })
    itemRef.current?.focus({ preventScroll: true })
  }, [currentId])

  // After a decision, pause on the result, then advance.
  const currentDecided = currentId ? decided(currentId) : false
  React.useEffect(() => {
    if (!currentDecided) return
    const t = window.setTimeout(
      () => {
        const j = nextOpen(index)
        setCurrentId(j < 0 ? undefined : ids[j])
      },
      prefersReducedMotion() ? 0 : MOTION.settle
    )
    return () => window.clearTimeout(t)
  }, [currentDecided, index])

  const askCopilot = () => {
    if (wide) copilotRef.current?.focus()
    else setCopilotOpen(true)
  }

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      if (document.querySelectorAll('dialog[open]').length > 1) return
      if ((e.target as HTMLElement).closest('input, textarea, select, [role="menu"]')) return
      const key = e.key.toLowerCase()
      if (key === 'j') go(index + 1)
      else if (key === 'k') go(index - 1)
      else if (key === 'a') keys.current.approve?.()
      else if (key === 'r') keys.current.reject?.()
      else if (key === 'e') keys.current.edit?.()
      else if (key === 'c' || key === '/') askCopilot()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onSelect = (id: string | null) => {
    if (!id) return
    if (ids.includes(id)) setCurrentId(id)
    else onOpen(id)
  }

  const queue = (
    <nav aria-label="Review queue" className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-border px-3 py-3">
        <p className="px-1.5 text-xs text-gray-500 tabular-nums" aria-live="polite">
          <Roll value={`${remaining} of ${ids.length} left`} />
        </p>
        <Progress value={((ids.length - remaining) / Math.max(ids.length, 1)) * 100} label="Review progress" className="mt-2 h-1" />
      </div>
      {groups.map((g) => (
        <section key={g.title} aria-label={g.title} className="px-2 pt-3">
          <h2 className="px-2 pb-1.5 text-[11px] font-medium tracking-wide text-gray-500 uppercase">{g.title}</h2>
          <ol className="flex flex-col gap-0.5">
            {g.ids.map((id) => {
              const item = inbox.get(id)
              if (!item) return null
              const isDone = decided(id)
              const active = id === currentId
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setCurrentId(id)}
                    aria-current={active ? 'step' : undefined}
                    className={cn('flex w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-2 text-left hover:bg-gray-100', active && 'bg-white shadow-card ring-1 ring-border hover:bg-white')}
                  >
                    {isDone ? (
                      <CircleCheckIcon aria-label="Decided" className="mt-0.5 size-4 shrink-0 animate-check-pop text-emerald-600" />
                    ) : (
                      <span aria-hidden className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', item.confidence !== undefined ? 'bg-indigo-500' : 'bg-gray-400')} />
                    )}
                    <span className="min-w-0">
                      <span className={cn('block truncate text-[13px] font-medium', isDone ? 'text-gray-400 line-through' : 'text-gray-900')}>{item.title}</span>
                      <span className="block text-xs text-gray-500">
                        {getInboxLoan(item.loanId)?.short}
                        {item.confidence !== undefined && ` · ${Math.round(item.confidence * 100)}%`}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </nav>
  )

  const toolbar = (
    <div className="flex items-center gap-1 border-b border-border bg-white px-6 py-2.5">
      {!medium && (
        <div className="mr-2 flex min-w-0 flex-1 items-center gap-2">
          <label htmlFor="review-item" className="sr-only">
            Item
          </label>
          <Select id="review-item" value={currentId ?? ''} onChange={(e) => setCurrentId(e.target.value)} className="min-w-0 flex-1">
            {ids.map((id, i) => (
              <option key={id} value={id}>
                {i + 1}. {inbox.get(id)?.title}
                {decided(id) ? ' (done)' : ''}
              </option>
            ))}
          </Select>
        </div>
      )}
      {medium && (
        <p className="mr-auto text-xs text-gray-500 tabular-nums">
          {index + 1} of {ids.length}
        </p>
      )}
      <Button size="sm" variant="ghost" disabled={index <= 0} onClick={() => go(index - 1)}>
        <ChevronLeftIcon />
        Prev <Kbd aria-hidden>K</Kbd>
      </Button>
      <Button size="sm" variant="ghost" disabled={index >= ids.length - 1} onClick={() => go(index + 1)}>
        Next <Kbd aria-hidden>J</Kbd>
        <ChevronRightIcon />
      </Button>
      {!wide && current && (
        <Button size="sm" variant="secondary" className="ml-2" onClick={() => setCopilotOpen(true)}>
          <MessageSquareTextIcon />
          Ask copilot <Kbd aria-hidden>C</Kbd>
        </Button>
      )}
    </div>
  )

  return (
    <CopilotPresentContext.Provider value={true}>
      <div className="flex h-full bg-gray-50/60">
        {medium && <aside className="w-[232px] shrink-0 border-r border-border bg-gray-50">{queue}</aside>}
        <div className="flex min-w-0 flex-1 flex-col">
          {toolbar}
          <main ref={itemRef} tabIndex={-1} aria-label={current ? `Reviewing: ${current.title}` : 'Review complete'} className="min-h-0 flex-1 overflow-y-auto bg-white px-7 py-6 outline-none">
            {current ? (
              <DetailKeysContext.Provider value={keys}>
                <DrawerNavContext.Provider value={{ skip: index < ids.length - 1 ? () => go(index + 1) : undefined }}>
                  <div className="mx-auto max-w-[660px]">
                    <ItemDetail item={current} onSelect={onSelect} />
                  </div>
                </DrawerNavContext.Provider>
              </DetailKeysContext.Provider>
            ) : (
              <EmptyState
                title="Review complete"
                body={
                  <Button variant="secondary" size="sm" className="mt-2" onClick={onClose}>
                    Back to the brief
                  </Button>
                }
                className="py-24"
              />
            )}
          </main>
        </div>
        {wide && current && (
          <aside className="flex w-[372px] shrink-0 flex-col border-l border-border bg-white">
            <Copilot key={current.id} ref={copilotRef} item={current} className="h-full" autoSend={current.id === itemParam ? demo : undefined} />
          </aside>
        )}
      </div>
      {!wide && current && (
        <Sheet open={copilotOpen} onClose={() => setCopilotOpen(false)} title="Copilot" width="w-[400px]" className="[&>div:nth-child(2)]:p-0">
          <Copilot key={current.id} item={current} className="h-full" />
        </Sheet>
      )}
    </CopilotPresentContext.Provider>
  )
}
