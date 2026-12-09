import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { getInboxLoan, type InboxItem } from '@/data/inbox'
import { cn } from '@/lib/utils'
import { KindTag, UrgencyChip } from './parts'

/*
 * Rows for the briefing page (Direction 3). Everything is visible on one
 * page, so rows stay compact: tag, loan, deadline, title, confidence.
 * The title is the primary click target and opens the review drawer.
 */

/** Short bar + "92% conf". The number is always printed, so it never relies on the bar. */
export function ConfidenceBar({ value, className }: { value: number; className?: string }) {
  const pct = Math.round(value * 100)
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2 text-xs font-medium whitespace-nowrap text-ai tabular-nums', className)}>
      <span aria-hidden className="h-1 w-10 overflow-hidden rounded-full bg-ai-soft">
        <span className="block h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
      </span>
      {pct}% conf
    </span>
  )
}

function LoanRef({ item }: { item: InboxItem }) {
  const loan = getInboxLoan(item.loanId)
  return (
    <span className="truncate text-xs text-gray-500">
      <span className="font-medium text-gray-800">{loan?.short}</span> · {loan?.number}
    </span>
  )
}

/**
 * Review queue row. `low` rows carry a checkbox (ticked = included in
 * Approve all); `judgment` rows carry a dot and a Review / Answer button.
 */
export function QueueRow({
  item,
  variant,
  ticked,
  onTick,
  onOpen,
  leaving = false,
}: {
  item: InboxItem
  variant: 'low' | 'judgment'
  ticked?: boolean
  onTick?: (on: boolean) => void
  onOpen: () => void
  /** Set by the list while the row plays its exit. */
  leaving?: boolean
}) {
  const verb = item.kind === 'ai-question' ? 'Answer' : 'Review'
  return (
    <li data-flip-key={item.id} inert={leaving} className={cn('flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 last:border-0', leaving && 'animate-row-exit')}>
      {variant === 'low' ? (
        <Checkbox checked={ticked} onCheckedChange={(v) => onTick?.(v === true)} aria-label={`Include in Approve all: ${item.title}`} />
      ) : (
        <span aria-hidden className="mx-[5px] size-1.5 shrink-0 rounded-full bg-indigo-500" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <KindTag kind={item.kind} />
          <LoanRef item={item} />
          {item.urgency && <UrgencyChip urgency={item.urgency} className="shrink-0" />}
        </div>
        <button type="button" onClick={onOpen} className="mt-0.5 block max-w-full cursor-pointer truncate text-left text-[13px] font-medium text-gray-900 hover:underline">
          {item.title}
        </button>
      </div>
      {item.confidence !== undefined && <ConfidenceBar value={item.confidence} />}
      {variant === 'judgment' && (
        <Button size="xs" variant="outline" onClick={onOpen} aria-label={`${verb}: ${item.title}`}>
          {verb}
        </Button>
      )}
    </li>
  )
}

/** One-line row: Also needs you, Waiting on others, FYI. */
export function CompactRow({
  item,
  right,
  action,
  onOpen,
  showUrgency = true,
  leaving = false,
}: {
  item: InboxItem
  right?: React.ReactNode
  action?: React.ReactNode
  onOpen?: () => void
  showUrgency?: boolean
  leaving?: boolean
}) {
  const loan = getInboxLoan(item.loanId)
  const title = (
    <>
      <span className="shrink-0 font-medium text-gray-800">{loan?.short}</span>
      <span className="text-gray-400">·</span>
      <span className="min-w-0 truncate text-gray-900">{item.title}</span>
    </>
  )
  return (
    <li data-flip-key={item.id} inert={leaving} className={cn('flex items-center gap-2.5 border-b border-gray-100 px-4 py-2 text-[13px] last:border-0', leaving && 'animate-row-exit')}>
      <KindTag kind={item.kind} className="shrink-0" />
      {onOpen ? (
        <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 cursor-pointer items-baseline gap-1.5 text-left hover:[&>span:last-child]:underline">
          {title}
        </button>
      ) : (
        <span className="flex min-w-0 flex-1 items-baseline gap-1.5">{title}</span>
      )}
      {showUrgency && item.urgency && <UrgencyChip urgency={item.urgency} className="shrink-0" />}
      {right && <span className="shrink-0 text-xs text-gray-500">{right}</span>}
      {action}
    </li>
  )
}
