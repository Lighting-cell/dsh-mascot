/** Mascot chat orchestration over the ordinary client session service. */
import type { ConversationNode, ISessions, SessionFace, SessionId } from '@deepseek-ai/dsh-client-runtime/client'
import {
  isMascotSearchSessionId, isMascotSessionId, MASCOT_NAME, MASCOT_SEARCH_SESSION_PREFIX,
  MASCOT_SEARCH_SESSION_TITLE, MASCOT_SESSION_PREFIX, MASCOT_SESSION_TITLE,
} from '../contract.ts'

/** Session operations required by the companion surface in current DSH Web runtimes. */
export interface MascotSessions extends ISessions {
  create(opts?: { sessionId?: SessionId }): Promise<SessionId>
  openWindow(id: SessionId): Promise<void>
}

/** Result returned to the mascot surface after one model turn settles. */
export interface MascotChatReply {
  sessionId: string
  text: string
}

/** Callbacks injected into the root mascot overlay. */
export interface MascotChatInjected {
  cancelMascotReply(sessionId: string): Promise<void>
  sendMascotMessage(
    sessionId: string | null,
    text: string,
    webSearch: boolean,
    signal: AbortSignal,
  ): Promise<MascotChatReply>
}

interface ReplyObserver {
  cancel(reason: Error): void
  promise: Promise<string>
}

function nodeText(node: Extract<ConversationNode, { kind: 'assistant' }>): string {
  return node.blocks
    .filter(block => block.kind === 'text')
    .map(block => block.text)
    .join('')
    .trim()
}

function hasToolCall(node: Extract<ConversationNode, { kind: 'assistant' }>): boolean {
  return node.blocks.some(block => block.kind === 'tool-call')
}

function latestSeq(session: SessionFace): number {
  return session.getSnapshot().nodes.reduce((maximum, node) => Math.max(maximum, node.seq), -1)
}

function observeReply(session: SessionFace, afterSeq: number, signal: AbortSignal): ReplyObserver {
  let settled = false
  /* v8 ignore next -- cleanup cannot run before subscribe() returns under the observable contract. */
  let unsubscribe = (): void => {}
  let rejectReply!: (reason: Error) => void

  const cleanup = (): void => {
    unsubscribe()
    signal.removeEventListener('abort', abort)
  }
  const abort = (): void => {
    /* v8 ignore next -- the once-listener is removed when observation settles. */
    if (settled) return
    settled = true
    cleanup()
    rejectReply(new Error(`${MASCOT_NAME}的回答已停止`))
  }

  const promise = new Promise<string>((resolve, reject) => {
    rejectReply = reject
    const inspect = (): void => {
      /* v8 ignore next -- settled observation unsubscribes before another notification can enter. */
      if (settled) return
      const fresh = session.getSnapshot().nodes.filter(node => node.seq > afterSeq)
      const failure = fresh.find((node): node is Extract<ConversationNode, { kind: 'turn-error' }> => node.kind === 'turn-error')
      if (failure !== undefined) {
        settled = true
        cleanup()
        reject(new Error(failure.message))
        return
      }
      const answer = fresh.findLast((node): node is Extract<ConversationNode, { kind: 'assistant' }> =>
        node.kind === 'assistant' && !hasToolCall(node))
      if (answer === undefined) return
      settled = true
      cleanup()
      const text = nodeText(answer)
      if (text === '') reject(new Error('模型没有返回可显示的文本'))
      else resolve(text)
    }
    unsubscribe = session.subscribe(inspect)
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) abort()
    else inspect()
  })

  return {
    promise,
    cancel: (reason) => {
      if (settled) return
      settled = true
      cleanup()
      rejectReply(reason)
    },
  }
}

function requireSession(sessions: ISessions, id: SessionId): SessionFace {
  const session = sessions.binding(id)?.session
  if (session === undefined) throw new Error(`${MASCOT_NAME}的会话“${id}”不可用`)
  return session
}

async function resolveSession(
  sessions: MascotSessions,
  storedId: string | null,
  webSearch: boolean,
): Promise<{ id: SessionId; session: SessionFace }> {
  if (storedId !== null
    && isMascotSessionId(storedId)
    && isMascotSearchSessionId(storedId) === webSearch) {
    const id = storedId as SessionId
    const session = sessions.binding(id)?.session
    if (session !== undefined) {
      await sessions.openWindow(id)
      return { id, session }
    }
  }

  const prefix = webSearch ? MASCOT_SEARCH_SESSION_PREFIX : MASCOT_SESSION_PREFIX
  const title = webSearch ? MASCOT_SEARCH_SESSION_TITLE : MASCOT_SESSION_TITLE
  const id = `${prefix}${crypto.randomUUID()}` as SessionId
  const created = await sessions.create({ sessionId: id })
  const session = requireSession(sessions, created)
  await sessions.openWindow(created)
  const renamed = await session.rename(title)
  if (!renamed.ok) throw new Error(renamed.error.message)
  return { id: created, session }
}

/**
 * Build the session-backed callbacks injected into the mascot overlay.
 * @param sessions - ordinary client sessions service.
 * @returns stable chat callbacks for one slot registration.
 */
export function createMascotChatInjected(sessions: MascotSessions): MascotChatInjected {
  return {
    sendMascotMessage: async (storedId, text, webSearch, signal) => {
      const { id, session } = await resolveSession(sessions, storedId, webSearch)
      const observer = observeReply(session, latestSeq(session), signal)
      try {
        const result = await session.prompt([{ type: 'text', text }], 'queue')
        if (!result.ok) throw new Error(result.error.message)
        return { sessionId: id, text: await observer.promise }
      } catch (error) {
        observer.cancel(error instanceof Error ? error : new Error(String(error)))
        await observer.promise.catch(() => {})
        throw error
      }
    },
    cancelMascotReply: async (rawId) => {
      if (!isMascotSessionId(rawId)) return
      const session = sessions.binding(rawId as SessionId)?.session
      if (session === undefined) return
      const result = await session.cancel()
      if (!result.ok) throw new Error(result.error.message)
    },
  }
}
