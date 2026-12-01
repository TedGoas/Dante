import { CheckIcon, ChevronDownIcon, FileTextIcon, MailIcon, PhoneIcon, Undo2Icon } from 'lucide-react'
import * as React from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { awayLog, getInboxLoan, trustBars, type AwayEntry, type InboxItem } from '@/data/inbox'
import { cn } from '@/lib/utils'
import { Eyebrow, KindTag } from './parts'
import { useInbox } from './store'

/* Right column of the briefing: overnight log, waiting on others, trust. */

function Panel({ id, title, children, className }: { id: string; title: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} tabIndex={-1} className={cn('scroll-mt-20 rounded-2xl border border-border bg-white outline-none', className)}>
      <h2 id={`${id}-title`} className="px-4 pt-4 pb-2">
        <Eyebrow>{title}</Eyebrow>
      </h2>
      {children}
    </section>
  )
}

const groupMeta: Record<AwayEntry['group'], { icon: React.ElementType; title: (n: number) => string }> = {
  cleared: { icon: CheckIcon, title: (n) => `Cleared ${n} conditions` },
  sent: { icon: MailIcon, title: (n) => `Sent ${n} requests` },
  reviewed: { icon: FileTextIcon, title: (n) => `Reviewed ${n} documents` },
  called: { icon: PhoneIcon, title: () => 'Called Meridian Health HR' },
}

export function OvernightPanel() {
  const inbox = useInbox()
  const [expanded, setExpanded] = React.useState(false)
  const live = (g: AwayEntry['group']) => awayLog.filter((e) => e.group === g && !inbox.state.undoneAway.includes(e.id))
  const short = (e: AwayEntry) => getInboxLoan(e.loanId)?.short

  const summary: Record<AwayEntry['group'], { n: number; detail: string }> = {
    cleared: { n: live('cleared').reduce((s, e) => s + e.count, 0), detail: live('cleared').map((e) => `${short(e)} ${e.count}`).join(' · ') || 'All undone' },
    sent: { n: live('sent').length, detail: live('sent').map((e) => `${short(e)}, ${e.short ?? e.text}`).join(' · ') },
    reviewed: { n: live('reviewed').reduce((s, e) => s + e.count, 0), detail: '6 new uploads from Brennan, 2 still in progress' },
    called: { n: live('called').length, detail: 'Verbal VOE for Nguyen. Voicemail, trying again at 2 PM.' },
  }
  const cleared = awayLog.filter((e) => e.group === 'cleared')

  return (
    <Panel id="overnight" title="What I did overnight">
      <ul className="px-4 pb-2">
        {(Object.keys(groupMeta) as AwayEntry['group'][]).map((g) => {
          const { icon: Icon, title } = groupMeta[g]
          return (
            <li key={g} className="border-b border-gray-100 py-3 last:border-0">
              <div className="flex items-start gap-2.5">
                <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-ai" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-gray-900">{title(summary[g].n)}</p>
                  <p className="text-xs text-gray-500">{summary[g].detail}</p>
                </div>
                {g === 'cleared' && (
                  <Button size="xs" variant="ghost" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
                    <Undo2Icon />
                    Undo
                    <ChevronDownIcon className={cn('transition-transform', expanded && 'rotate-180')} />
                  </Button>
                )}
              </div>
              {g === 'cleared' && expanded && (
                <ul className="mt-2 ml-6.5 flex animate-fade-in flex-col gap-1">
                  {cleared.map((e) => {
                    const undone = inbox.state.undoneAway.includes(e.id)
                    return (
                      <li key={e.id} className="flex items-center gap-2 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs">
                        <span className={cn('min-w-0 flex-1', undone ? 'text-gray-400 line-through' : 'text-gray-700')}>
                          <b className="font-medium">{short(e)}</b> · {e.text}
                        </span>
                        {undone ? (
                          <span className="text-gray-500">Reopened</span>
                        ) : (
                          <Button size="xs" variant="outline" onClick={() => inbox.undoAway(e.id)} aria-label={`Undo ${e.text} on ${short(e)}`}>
                            Undo
                          </Button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export function WaitingPanel({ items, onOpen }: { items: InboxItem[]; onOpen: (id: string) => void }) {
  return (
    <Panel id="waiting" title={`Waiting on others · ${items.length}`}>
      {items.length === 0 ? (
        <p className="px-4 pb-4 text-[13px] text-gray-500">Nothing outstanding.</p>
      ) : (
        <ul className="pb-1 [&>li]:px-4">
          {items.map((item) => {
            const loan = getInboxLoan(item.loanId)
            return (
              <li key={item.id} className="border-b border-gray-100 last:border-0">
                <button type="button" onClick={() => onOpen(item.id)} className="flex w-full cursor-pointer flex-col gap-1 py-2.5 text-left group">
                  <span className="flex items-center gap-2">
                    <KindTag kind={item.kind} />
                    <span className="text-xs font-medium text-gray-800">{loan?.short}</span>
                    <span className="ml-auto text-xs text-gray-500">{item.status}</span>
                  </span>
                  <span className="truncate text-[13px] text-gray-900 group-hover:underline">{item.title}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

export function TrustCard() {
  const { toast } = useToast()
  const bars = trustBars.filter((t) => t.bar.endsWith('%'))
  return (
    <section aria-labelledby="trust-title" className="rounded-2xl border border-ai-border bg-ai-soft/60 p-4">
      <div className="flex items-center gap-2">
        <h2 id="trust-title">
          <Eyebrow>Trust settings</Eyebrow>
        </h2>
        <Badge variant="indigo" className="ml-auto">
          Balanced
        </Badge>
      </div>
      <p className="mt-2 text-[13px] text-gray-800">
        “Approve all” only includes items at or above your bar: {bars.map((t) => `${t.category} ${t.bar}`).join(' · ')}. Income and compliance always come to you.
      </p>
      <div className="mt-3 flex items-center text-[13px] text-gray-800">
        <span>Auto-applied overnight: 3 (Undo 24h)</span>
        <button type="button" onClick={() => toast({ tone: 'info', title: 'Trust settings', body: 'Not built in this prototype.' })} className="ml-auto cursor-pointer text-ai underline underline-offset-2">
          Adjust
        </button>
      </div>
    </section>
  )
}
