/** Persisted preferences and timer transitions for the root mascot entry. */
import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-runtime/client'

type MascotSide = 'left' | 'right'
/** One persisted message rendered in the compact mascot dialog. */
export interface MascotChatMessage {
  id: string
  role: 'assistant' | 'user'
  text: string
}
/** User-selectable wall-clock timer purpose. */
export type MascotTimerKind = 'break' | 'focus'
type MascotTimerStatus = 'finished' | 'idle' | 'paused' | 'running'

interface MascotTimerState {
  endsAt: number | null
  kind: MascotTimerKind
  remainingSeconds: number
  status: MascotTimerStatus
}

interface MascotState {
  chat: {
    messages: MascotChatMessage[]
    sessionId: string | null
    webSearch: boolean
  }
  compact: boolean
  quiet: boolean
  side: MascotSide
  timer: MascotTimerState
}

type MascotActions = {
  appendChatMessage: (draft: MascotState, message: MascotChatMessage) => void
  clearChat: (draft: MascotState) => void
  finishTimer: (draft: MascotState) => void
  pauseTimer: (draft: MascotState, now: number) => void
  resetTimer: (draft: MascotState) => void
  resumeTimer: (draft: MascotState, now: number) => void
  startTimer: (draft: MascotState, kind: MascotTimerKind, now: number, seconds: number) => void
  setChatSession: (draft: MascotState, sessionId: string) => void
  setWebSearch: (draft: MascotState, enabled: boolean) => void
  toggleCompact: (draft: MascotState) => void
  toggleQuiet: (draft: MascotState) => void
  toggleSide: (draft: MascotState) => void
}

const idleTimer = (): MascotTimerState => ({
  endsAt: null,
  kind: 'focus',
  remainingSeconds: 0,
  status: 'idle',
})

/**
 * Declare the persisted mascot preferences and wall-clock timer state.
 * @returns a root-scoped store handle.
 */
export function createMascotStore(): EngineStoreHandle<MascotState, MascotActions> {
  return defineStore({
    init: (): MascotState => ({
      chat: { messages: [], sessionId: null, webSearch: false },
      compact: false,
      quiet: false,
      side: 'right',
      timer: idleTimer(),
    }),
    persist: 'dsh.ui.mascot.v3',
    actions: {
      appendChatMessage: (draft, message) => {
        draft.chat.messages.push(message)
        if (draft.chat.messages.length > 40) draft.chat.messages.splice(0, draft.chat.messages.length - 40)
      },
      clearChat: (draft) => {
        draft.chat = { messages: [], sessionId: null, webSearch: draft.chat.webSearch }
      },
      finishTimer: (draft) => {
        draft.timer.endsAt = null
        draft.timer.remainingSeconds = 0
        draft.timer.status = 'finished'
      },
      pauseTimer: (draft, now: number) => {
        if (draft.timer.status !== 'running' || draft.timer.endsAt === null) return
        draft.timer.remainingSeconds = Math.max(0, Math.ceil((draft.timer.endsAt - now) / 1000))
        draft.timer.endsAt = null
        draft.timer.status = draft.timer.remainingSeconds === 0 ? 'finished' : 'paused'
      },
      resetTimer: (draft) => { draft.timer = idleTimer() },
      resumeTimer: (draft, now: number) => {
        if (draft.timer.status !== 'paused' || draft.timer.remainingSeconds <= 0) return
        draft.timer.endsAt = now + draft.timer.remainingSeconds * 1000
        draft.timer.status = 'running'
      },
      startTimer: (draft, kind: MascotTimerKind, now: number, seconds: number) => {
        draft.timer = {
          endsAt: now + seconds * 1000,
          kind,
          remainingSeconds: seconds,
          status: 'running',
        }
      },
      setChatSession: (draft, sessionId: string) => { draft.chat.sessionId = sessionId },
      setWebSearch: (draft, enabled: boolean) => {
        if (draft.chat.webSearch === enabled) return
        draft.chat = { messages: [], sessionId: null, webSearch: enabled }
      },
      toggleCompact: (draft) => { draft.compact = !draft.compact },
      toggleQuiet: (draft) => { draft.quiet = !draft.quiet },
      toggleSide: (draft) => { draft.side = draft.side === 'right' ? 'left' : 'right' },
    },
  })
}
