import {
  AtSignIcon,
  BriefcaseIcon,
  ClockIcon,
  InfoIcon,
  LandmarkIcon,
  LinkIcon,
  LockIcon,
  ScaleIcon,
  SparklesIcon,
  TimerIcon,
  UserIcon,
} from 'lucide-react'
import * as React from 'react'

import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { kindMeta, type ItemKind, type Urgency } from '@/data/inbox'
import { cn } from '@/lib/utils'

/* Small shared pieces for the inbox: tags, urgency, progress. */

const kindStyle: Record<ItemKind, { icon: React.ElementType; variant: BadgeVariant }> = {
  'ai-action': { icon: SparklesIcon, variant: 'indigo' },
  'ai-question': { icon: SparklesIcon, variant: 'indigo' },
  'ai-plan': { icon: SparklesIcon, variant: 'indigo' },
  'rate-lock': { icon: LockIcon, variant: 'neutral' },
  sla: { icon: TimerIcon, variant: 'neutral' },
  tolerance: { icon: ScaleIcon, variant: 'neutral' },
  mention: { icon: AtSignIcon, variant: 'blue' },
  borrower: { icon: UserIcon, variant: 'outline' },
  employer: { icon: BriefcaseIcon, variant: 'outline' },
  title: { icon: LandmarkIcon, variant: 'outline' },
  blocked: { icon: LinkIcon, variant: 'outline' },
  fyi: { icon: InfoIcon, variant: 'outline' },
}

export function KindTag({ kind, className }: { kind: ItemKind; className?: string }) {
  const { icon: Icon, variant } = kindStyle[kind]
  return (
    <Badge variant={variant} className={cn('px-1.5 text-[11px]', className)}>
      <Icon aria-hidden />
      {kindMeta[kind].label}
    </Badge>
  )
}

const urgencyVariant: Record<Urgency['tone'], BadgeVariant> = { now: 'danger', soon: 'warning', later: 'neutral' }

/** Clock icon + words, so urgency never relies on color alone. */
export function UrgencyChip({ urgency, className }: { urgency: Urgency; className?: string }) {
  return (
    <Badge variant={urgencyVariant[urgency.tone]} className={cn('px-1.5 text-[11px]', className)}>
      <ClockIcon aria-hidden />
      {urgency.label}
    </Badge>
  )
}

export function AgentAvatar({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full bg-ai-soft text-ai ring-1 ring-ai-border', size === 'md' ? 'size-9' : 'size-6')}>
      <SparklesIcon className={size === 'md' ? 'size-4' : 'size-3'} />
    </span>
  )
}

/**
 * My-stage condition progress. Segments: cleared before (dark), cleared
 * overnight by the agent (indigo), and a ghost for what approving would add.
 * Widths animate when counts change. The text label carries the meaning.
 */
export function LoanProgress({
  done,
  total,
  overnight = 0,
  projected = 0,
  label,
  className,
}: {
  done: number
  total: number
  overnight?: number
  projected?: number
  label: string
  className?: string
}) {
  const pct = (n: number) => `${Math.max(0, Math.min(100, (n / Math.max(total, 1)) * 100))}%`
  const before = Math.max(0, done - overnight)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} of ${total}`}
      className={cn('relative flex h-1.5 w-full overflow-hidden rounded-full bg-gray-100', className)}
    >
      <span className="h-full bg-gray-800 transition-[width] duration-300 ease-quint" style={{ width: pct(before) }} />
      <span className="h-full bg-indigo-500 transition-[width] duration-300 ease-quint" style={{ width: pct(Math.min(overnight, done)) }} />
      <span
        className="h-full bg-[repeating-linear-gradient(135deg,var(--color-indigo-300)_0_3px,transparent_3px_6px)] transition-[width] duration-300 ease-quint"
        style={{ width: pct(projected) }}
      />
    </div>
  )
}

/** Uppercase section label used across rail, list, and detail. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn('text-[11px] font-medium tracking-wide text-gray-500 uppercase', className)}>{children}</span>
}

/**
 * A value that rolls up into place when it changes (number ticker feel).
 * The first render is static, so nothing animates on load. Under reduced
 * motion the global rule removes the animation.
 */
export function Roll({ value, className }: { value: React.ReactNode; className?: string }) {
  const key = typeof value === 'string' || typeof value === 'number' ? String(value) : undefined
  const initial = React.useRef(key)
  const changed = React.useRef(false)
  if (key !== initial.current) changed.current = true
  return (
    <span key={key} className={cn('inline-block', changed.current && 'animate-roll-in', className)}>
      {value}
    </span>
  )
}
