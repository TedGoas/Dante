import * as React from 'react'

import { useToast } from '@/components/ui/toast'
import { awayLog, getInboxLoan, inboxLoans, kindMeta, seedItems, type Folder, type InboxItem } from '@/data/inbox'

/*
 * Inbox state for the D6 prototype. Lives above the router so decisions
 * survive switching views. Every mutating action snapshots the state first,
 * so the toast's Undo restores exactly what was there.
 */

type State = {
  items: InboxItem[]
  /** Change to each loan's my-stage cleared count since the seed. */
  delta: Record<string, number>
  /** Overnight auto-actions the user undid. */
  undoneAway: string[]
  /** Low-risk rows the user unticked (all are ticked by default). */
  unticked: string[]
}

type Action =
  | { type: 'resolve'; ids: string[]; outcome: string }
  | { type: 'move'; id: string; folder: Folder }
  | { type: 'reopen'; id: string }
  | { type: 'undo-away'; id: string }
  | { type: 'restore'; state: State }
  | { type: 'tick'; ids: string[]; on: boolean }

type Stored = InboxItem & { from?: Folder }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'resolve': {
      const delta = { ...state.delta }
      const items = state.items.map((item) => {
        if (!action.ids.includes(item.id) || item.folder === 'done') return item
        if (item.clears) delta[item.loanId] = (delta[item.loanId] ?? 0) + item.clears
        return { ...item, from: item.folder, folder: 'done' as const, outcome: action.outcome } as Stored
      })
      return { ...state, items, delta }
    }
    case 'move':
      return { ...state, items: state.items.map((i) => (i.id === action.id ? { ...i, folder: action.folder } : i)) }
    case 'reopen': {
      const delta = { ...state.delta }
      const items = state.items.map((item) => {
        const s = item as Stored
        if (s.id !== action.id || s.folder !== 'done') return item
        if (s.clears) delta[s.loanId] = (delta[s.loanId] ?? 0) - s.clears
        return { ...s, folder: s.from ?? 'closer', outcome: undefined }
      })
      return { ...state, items, delta }
    }
    case 'undo-away': {
      const entry = awayLog.find((e) => e.id === action.id)
      if (!entry || state.undoneAway.includes(entry.id)) return state
      return {
        ...state,
        undoneAway: [...state.undoneAway, entry.id],
        delta: entry.group === 'cleared' ? { ...state.delta, [entry.loanId]: (state.delta[entry.loanId] ?? 0) - entry.count } : state.delta,
      }
    }
    case 'restore':
      return action.state
    case 'tick': {
      const set = new Set(state.unticked)
      for (const id of action.ids) action.on ? set.delete(id) : set.add(id)
      return { ...state, unticked: [...set] }
    }
  }
}

const initial: State = { items: seedItems, delta: {}, undoneAway: [], unticked: [] }

function useInboxState() {
  const [state, dispatch] = React.useReducer(reducer, initial)
  const { toast } = useToast()
  const stateRef = React.useRef(state)
  stateRef.current = state

  /** Apply an action with an Undo toast. */
  const act = React.useCallback(
    (action: Action, message: { title: string; body?: string }) => {
      const snapshot = stateRef.current
      dispatch(action)
      toast({
        tone: 'success',
        title: message.title,
        body: message.body,
        action: { label: 'Undo', onClick: () => dispatch({ type: 'restore', state: snapshot }) },
      })
    },
    [toast]
  )

  const api = React.useMemo(() => {
    const items = state.items
    const live = (f: Folder) => items.filter((i) => i.folder === f)
    const away = awayLog.filter((e) => !state.undoneAway.includes(e.id))
    const counts: Record<Folder, number> = {
      closer: live('closer').length,
      fine: live('fine').length,
      waiting: live('waiting').length,
      fyi: live('fyi').length,
      away: away.filter((e) => e.group !== 'reviewed').reduce((n, e) => n + e.count, 0),
      done: live('done').length,
    }
    const myDone = (loanId: string) => (getInboxLoan(loanId)?.myDone ?? 0) + (state.delta[loanId] ?? 0)
    /** Items that need the user on this loan (closer + probably fine). */
    const openFor = (loanId: string) => items.filter((i) => i.loanId === loanId && (i.folder === 'closer' || i.folder === 'fine')).length
    const cleared = away.filter((e) => e.group === 'cleared')
    return {
      state,
      counts,
      myDone,
      openFor,
      get: (id?: string | null) => (id ? items.find((i) => i.id === id) : undefined),
      awayStats: {
        cleared: cleared.reduce((n, e) => n + e.count, 0),
        clearedLoans: new Set(cleared.map((e) => e.loanId)).size,
        sent: away.filter((e) => e.group === 'sent').length,
        reviewed: away.filter((e) => e.group === 'reviewed').reduce((n, e) => n + e.count, 0),
        calls: away.filter((e) => e.group === 'called').length,
      },
      overnightFor: (loanId: string) => {
        const loan = getInboxLoan(loanId)
        if (!loan) return 0
        const undone = awayLog.filter((e) => e.loanId === loanId && e.group === 'cleared' && state.undoneAway.includes(e.id)).reduce((n, e) => n + e.count, 0)
        return Math.max(0, loan.overnight - undone)
      },
      resolve: (ids: string[], outcome: string, title: string) =>
        act({ type: 'resolve', ids, outcome }, { title, body: ids.length > 1 ? `${ids.length} items moved to Done.` : 'Moved to Done.' }),
      move: (id: string, folder: Folder, title: string) => act({ type: 'move', id, folder }, { title }),
      reopen: (id: string) => act({ type: 'reopen', id }, { title: 'Reopened' }),
      undoAway: (id: string) => {
        const entry = awayLog.find((e) => e.id === id)
        act({ type: 'undo-away', id }, { title: 'Agent action undone', body: entry ? `${entry.text} reopened.` : undefined })
      },
      sections: {
        lowRisk: live('fine'),
        judgment: live('closer').filter((i) => kindMeta[i.kind].agent),
        alsoYou: live('closer').filter((i) => !kindMeta[i.kind].agent),
        waiting: live('waiting'),
        fyi: live('fyi'),
      },
      ticked: (id: string) => !state.unticked.includes(id),
      tick: (ids: string[], on: boolean) => dispatch({ type: 'tick', ids, on }),
    }
  }, [state, act])

  return api
}

export type InboxApi = ReturnType<typeof useInboxState>

const InboxContext = React.createContext<InboxApi | null>(null)

export function InboxProvider({ children }: { children: React.ReactNode }) {
  const api = useInboxState()
  return <InboxContext.Provider value={api}>{children}</InboxContext.Provider>
}

export function useInbox(): InboxApi {
  const ctx = React.useContext(InboxContext)
  if (!ctx) throw new Error('useInbox must be used inside <InboxProvider>')
  return ctx
}

export { inboxLoans }
