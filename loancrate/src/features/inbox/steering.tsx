import * as React from 'react'

import { fallbackReply, scriptFor, type ArtifactVersion } from '@/data/copilot'
import type { InboxItem } from '@/data/inbox'
import { MOTION, prefersReducedMotion } from '@/lib/motion'

/*
 * Per-item copilot state: the chat thread and the versions it produced.
 * Lives above the router (next to InboxProvider), so threads survive moving
 * between items and back to the brief.
 */

export type Message =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'agent'; text: string; cites?: string[]; version?: number }
  | { id: number; role: 'thinking'; steps: string[]; stepMs: number; regenerating: boolean }

type Thread = { versions: ArtifactVersion[]; active: number; messages: Message[] }

type Ctx = {
  threads: Record<string, Thread>
  send: (item: InboxItem, text: string) => void
  setActive: (itemId: string, index: number) => void
}

const SteeringContext = React.createContext<Ctx | null>(null)

let nextId = 1

export function SteeringProvider({ children }: { children: React.ReactNode }) {
  const [threads, setThreads] = React.useState<Record<string, Thread>>({})

  const ensure = (all: Record<string, Thread>, item: InboxItem): Thread => {
    const script = scriptFor(item)
    return all[item.id] ?? { versions: script.base ? [script.base] : [], active: 0, messages: [] }
  }

  const send = React.useCallback((item: InboxItem, raw: string) => {
    const text = raw.trim()
    if (!text) return
    const script = scriptFor(item)
    const intent = script.intents.find((i) => i.match.test(text))
    const thinkingId = nextId++
    const steps = intent?.thinking ?? ['Reading your request']
    const stepMs = prefersReducedMotion() ? 0 : MOTION.thinkStep
    setThreads((all) => {
      const t = ensure(all, item)
      return {
        ...all,
        [item.id]: {
          ...t,
          messages: [...t.messages, { id: nextId++, role: 'user', text }, { id: thinkingId, role: 'thinking', steps, stepMs, regenerating: !!intent?.version }],
        },
      }
    })
    const delay = prefersReducedMotion() ? 0 : MOTION.thinkLead + steps.length * stepMs
    window.setTimeout(() => {
      setThreads((all) => {
        const t = ensure(all, item)
        const messages = t.messages.filter((m) => m.id !== thinkingId)
        if (!intent) return { ...all, [item.id]: { ...t, messages: [...messages, { id: nextId++, role: 'agent', text: fallbackReply }] } }
        if (!intent.version) {
          return { ...all, [item.id]: { ...t, messages: [...messages, { id: nextId++, role: 'agent', text: intent.reply, cites: intent.cites }] } }
        }
        const versions = [...t.versions, { ...intent.version, request: text }]
        const index = versions.length - 1
        return {
          ...all,
          [item.id]: { versions, active: index, messages: [...messages, { id: nextId++, role: 'agent', text: intent.reply, cites: intent.cites, version: index }] },
        }
      })
    }, delay)
  }, [])

  const setActive = React.useCallback((itemId: string, index: number) => {
    setThreads((all) => (all[itemId] ? { ...all, [itemId]: { ...all[itemId], active: index } } : all))
  }, [])

  const value = React.useMemo(() => ({ threads, send, setActive }), [threads, send, setActive])
  return <SteeringContext.Provider value={value}>{children}</SteeringContext.Provider>
}

/** Steering for one item. `version` is the active version, or undefined if the item isn't steerable. */
export function useSteering(item: InboxItem) {
  const ctx = React.useContext(SteeringContext)
  const script = scriptFor(item)
  const thread = ctx?.threads[item.id]
  const versions = thread?.versions ?? (script.base ? [script.base] : [])
  const active = thread?.active ?? 0
  return {
    available: !!ctx,
    script,
    versions,
    active,
    version: versions[active] as ArtifactVersion | undefined,
    base: versions[0] as ArtifactVersion | undefined,
    messages: thread?.messages ?? [],
    /** The agent is working on a reply that will regenerate this item. */
    regenerating: (thread?.messages ?? []).some((m) => m.role === 'thinking' && m.regenerating),
    /** Suggestions already sent, so chips can show they've been used. */
    asked: new Set((thread?.messages ?? []).flatMap((m) => (m.role === 'user' ? [m.text] : []))),
    send: (text: string) => ctx?.send(item, text),
    setActive: (index: number) => ctx?.setActive(item.id, index),
  }
}

/** True on the review page, where the copilot replaces the inline agent note. */
export const CopilotPresentContext = React.createContext(false)
