import { ArrowUpIcon, CheckIcon, FileTextIcon, GitCompareArrowsIcon, Loader2Icon, TriangleAlertIcon } from 'lucide-react'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { AiWorking } from '@/components/ui/progress'
import type { InboxItem } from '@/data/inbox'
import { useReveal } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { AgentAvatar } from './parts'
import { useSteering, type Message } from './steering'

/*
 * Copilot for the item under review. Ask why, or steer ("what if the rate is
 * 6.25%?") and the agent regenerates the item as a new version, shown in the
 * item column. Replies appear whole (no word streaming). Enter sends,
 * Shift+Enter adds a line.
 */

export const Copilot = React.forwardRef<HTMLTextAreaElement, { item: InboxItem; className?: string; autoSend?: string }>(function Copilot({ item, className, autoSend }, inputRef) {
  const steering = useSteering(item)
  const [draft, setDraft] = React.useState('')
  const threadRef = React.useRef<HTMLOListElement>(null)
  const busy = steering.messages.some((m) => m.role === 'thinking')

  React.useEffect(() => {
    const el = threadRef.current
    el?.lastElementChild?.scrollIntoView({ block: 'nearest' })
  }, [steering.messages.length])

  const send = (text: string) => {
    if (!text.trim() || busy) return
    steering.send(text)
    setDraft('')
  }

  // Demo hook for screenshots: #/inbox/review?item=…&demo=what%20if%20the%20rate%20is%206.25%25
  const autoSent = React.useRef(false)
  React.useEffect(() => {
    if (!autoSend || autoSent.current || steering.messages.length > 0) return
    autoSent.current = true
    steering.send(autoSend)
  }, [])

  const lastAgent = [...steering.messages].reverse().find((m) => m.role === 'agent')

  return (
    <section aria-label={`Copilot: ${steering.script.agent}`} className={cn('flex min-h-0 flex-col', className)}>
      <header className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        <AgentAvatar size="sm" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[13px] font-medium tracking-normal">{steering.script.agent}</h2>
          <p className="text-xs text-gray-500">Copilot · steer this item</p>
        </div>
      </header>

      <ol ref={threadRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        <li className="flex gap-2">
          <p className="rounded-2xl rounded-tl-md bg-gray-100 px-3 py-2 text-[13px] leading-5 text-gray-800">{steering.script.greeting}</p>
        </li>
        {steering.messages.map((m) => (
          <MessageRow key={m.id} message={m} item={item} />
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">
        {lastAgent && lastAgent.role === 'agent' ? lastAgent.text : ''}
      </p>

      <div className="flex flex-col gap-2 border-t border-border p-3">
        <ul className="flex flex-wrap gap-1.5" aria-label="Suggestions">
          {steering.script.suggestions.map((s) => (
            <li key={s}>
              <Chip
                type="button"
                onClick={() => send(s)}
                disabled={busy}
                className={cn('h-6.5 px-2.5 text-xs transition-[opacity,transform] active:scale-95', steering.asked.has(s) && 'border-transparent bg-gray-50 text-gray-400')}
              >
                {steering.asked.has(s) && <CheckIcon aria-hidden className="animate-check-pop" />}
                {s}
                {steering.asked.has(s) && <span className="sr-only"> (asked)</span>}
              </Chip>
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(draft)
          }}
          className="flex items-end gap-2 rounded-xl border border-border bg-white p-1.5 pl-3 focus-within:border-blue-500 focus-within:ring-3 focus-within:ring-blue-500/15"
        >
          <label htmlFor={`copilot-${item.id}`} className="sr-only">
            Ask or steer the agent
          </label>
          <textarea
            ref={inputRef}
            id={`copilot-${item.id}`}
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send(draft)
              }
            }}
            placeholder="Ask or steer… e.g. “optimize for a 6.25% rate”"
            className="min-h-10 flex-1 resize-none bg-transparent py-1 text-[13px] outline-none placeholder:text-gray-400"
          />
          <Button type="submit" size="icon-sm" aria-label="Send" disabled={!draft.trim() || busy}>
            <ArrowUpIcon />
          </Button>
        </form>
      </div>
    </section>
  )
})

function MessageRow({ message, item }: { message: Message; item: InboxItem }) {
  if (message.role === 'user') {
    return (
      <li className="flex justify-end">
        <p className="max-w-[85%] origin-bottom-right animate-bubble-in rounded-2xl rounded-tr-md bg-gray-900 px-3 py-2 text-[13px] leading-5 text-white">
          <span className="sr-only">You: </span>
          {message.text}
        </p>
      </li>
    )
  }
  if (message.role === 'thinking') {
    return (
      <li className="animate-fade-in">
        <ThinkingSteps steps={message.steps} stepMs={message.stepMs} regenerating={message.regenerating} />
      </li>
    )
  }
  return (
    <li className="flex flex-col gap-2">
      <p className="origin-top-left animate-bubble-in rounded-2xl rounded-tl-md bg-gray-100 px-3 py-2 text-[13px] leading-5 text-gray-800">{message.text}</p>
      {message.cites && (
        <ul className="flex flex-wrap gap-1" aria-label="Sources">
          {message.cites.map((c, i) => (
            <li key={c} style={{ '--i': i + 2 } as React.CSSProperties} className="stagger-in inline-flex items-center gap-1 rounded-md border border-border bg-white px-1.5 py-0.5 text-[11px] text-gray-600">
              <FileTextIcon aria-hidden className="size-3 text-gray-400" />
              {c}
            </li>
          ))}
        </ul>
      )}
      {message.version !== undefined && <VersionCard item={item} index={message.version} />}
    </li>
  )
}

/** The agent's steps, checked off one by one (beautifului "Thinking"). */
function ThinkingSteps({ steps, stepMs, regenerating }: { steps: string[]; stepMs: number; regenerating: boolean }) {
  const { count } = useReveal(steps.length, { stepMs: Math.max(stepMs, 1) })
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl rounded-tl-md border border-ai-border bg-ai-soft/40 px-3 py-2.5">
      <AiWorking elapsed>{regenerating ? 'Regenerating this item' : 'Thinking'}</AiWorking>
      <ol className="flex flex-col gap-1 pl-0.5 text-xs">
        {steps.slice(0, Math.min(count + 1, steps.length)).map((step, i) => (
          <li key={step} className="flex animate-fade-in items-center gap-2">
            {i < count ? (
              <CheckIcon aria-label="Done" className="size-3.5 animate-check-pop text-emerald-600" />
            ) : (
              <Loader2Icon aria-label="Working" className="size-3.5 animate-spin text-ai" />
            )}
            <span className={i < count ? 'text-gray-500' : 'shimmer-text font-medium'}>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function VersionCard({ item, index }: { item: InboxItem; index: number }) {
  const steering = useSteering(item)
  const v = steering.versions[index]
  if (!v) return null
  const shown = steering.active === index
  const changes = countChanges(steering.base, v)
  return (
    <div style={{ animationDelay: '120ms' }} className={cn('flex animate-pop-in items-center gap-2 rounded-xl border px-3 py-2', v.warning ? 'border-amber-300 bg-amber-50' : 'border-ai-border bg-ai-soft/60')}>
      {v.warning ? <TriangleAlertIcon aria-hidden className="size-4 shrink-0 text-amber-700" /> : <GitCompareArrowsIcon aria-hidden className="size-4 shrink-0 text-ai" />}
      <span className="min-w-0 flex-1 text-xs">
        <b className="font-medium text-gray-900">
          v{index + 1} · {v.label}
        </b>
        <span className="block text-gray-600">
          {changes} {changes === 1 ? 'change' : 'changes'}
          {v.warning ? ' · not recommended' : ''}
        </span>
      </span>
      {shown ? (
        <span className="text-xs text-gray-500">Showing</span>
      ) : (
        <Button size="xs" variant="outline" onClick={() => steering.setActive(index)}>
          View
        </Button>
      )}
    </div>
  )
}

/** Changed table rows + added, removed or changed operations/steps vs. the original. */
export function countChanges(base: { table?: { label: string; value: string }[]; operations?: string[]; steps?: { id: string; label: string; detail?: string }[] } | undefined, v: typeof base) {
  if (!base || !v) return 0
  let n = 0
  for (const row of v.table ?? []) if (base.table?.find((b) => b.label === row.label)?.value !== row.value) n++
  const bo = base.operations ?? []
  const vo = v.operations ?? []
  n += vo.filter((o) => !bo.includes(o)).length + bo.filter((o) => !vo.includes(o)).length
  const bs = base.steps ?? []
  const vs = v.steps ?? []
  for (const s of vs) {
    const b = bs.find((x) => x.id === s.id)
    if (!b || b.label !== s.label || b.detail !== s.detail) n++
  }
  n += bs.filter((b) => !vs.some((s) => s.id === b.id)).length
  return n
}
